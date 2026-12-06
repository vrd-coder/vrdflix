import { createSign } from 'node:crypto'

const PROJECT_ID = 'vrdflix'
const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`
const FCM = `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`
const IST = 'Asia/Kolkata'

function encoded(value) { return Buffer.from(value).toString('base64url') }

async function googleAccessToken() {
  const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}')
  if (!account.client_email || !account.private_key) throw new Error('Server push credentials are not configured.')
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${encoded(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${encoded(JSON.stringify({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }))}`
  const signer = createSign('RSA-SHA256')
  signer.update(unsigned)
  const assertion = `${unsigned}.${signer.sign(account.private_key, 'base64url')}`
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  const data = await response.json()
  if (!response.ok || !data.access_token) throw new Error('Could not authorize the notification sender.')
  return data.access_token
}

function firestoreHeaders(token) { return { authorization: `Bearer ${token}`, 'content-type': 'application/json' } }

async function queryDevices(accessToken, preference) {
  const response = await fetch(`${FIRESTORE}:runQuery`, {
    method: 'POST',
    headers: firestoreHeaders(accessToken),
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'notificationDevices', allDescendants: true }],
      where: { fieldFilter: { field: { fieldPath: preference }, op: 'EQUAL', value: { booleanValue: true } } },
      select: { fields: [{ fieldPath: 'token' }, { fieldPath: 'releasesEnabled' }, { fieldPath: 'sportsEnabled' }] },
    } }),
  })
  if (!response.ok) { const details = await response.text(); throw new Error(`Could not read notification registrations (${response.status}): ${details.slice(0, 500)}`) }
  const rows = await response.json()
  return rows.flatMap(row => {
    const fields = row.document?.fields
    if (!fields?.token?.stringValue) return []
    return [{ token: fields.token.stringValue, docName: row.document.name }]
  })
}

async function sendPush(accessToken, target, notification, link) {
  const response = await fetch(FCM, {
    method: 'POST',
    headers: firestoreHeaders(accessToken),
    body: JSON.stringify({ message: {
      token: target.token,
      notification,
      webpush: { fcmOptions: { link }, headers: { TTL: '86400' } },
    } }),
  })
  if (response.status === 404 || response.status === 400) {
    const err = await response.text()
    if (/registration-token-not-registered|invalid-registration-token/i.test(err)) {
      await fetch(`https://firestore.googleapis.com/v1/${target.docName}`, { method: 'DELETE', headers: firestoreHeaders(accessToken) })
      return
    }
  }
  if (!response.ok) throw new Error(`FCM delivery failed (${response.status}).`)
}

async function alreadySent(accessToken, id) {
  const response = await fetch(`${FIRESTORE}/notificationJobs/${encodeURIComponent(id)}`, { headers: firestoreHeaders(accessToken) })
  if (response.status === 404) return false
  if (!response.ok) throw new Error('Could not check notification history.')
  return true
}

async function markSent(accessToken, id, fields) {
  const query = new URLSearchParams({ documentId: id })
  const response = await fetch(`${FIRESTORE}/notificationJobs?${query}`, {
    method: 'POST',
    headers: firestoreHeaders(accessToken),
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, typeof value === 'number' ? { integerValue: String(value) } : { stringValue: String(value) }])) }),
  })
  if (!response.ok && response.status !== 409) throw new Error('Could not record notification history.')
}

function istParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date)
  return Object.fromEntries(parts.map(part => [part.type, part.value]))
}

async function getTmdbReleases(day) {
  const apiKey = process.env.VITE_TMDB_KEY
  if (!apiKey) throw new Error('TMDB key is not configured on the server.')
  const releases = new Map()
  for (const media of ['movie', 'tv']) {
    for (const language of ['en', 'hi']) {
      const dateFilter = media === 'movie'
        ? `primary_release_date.gte=${day}&primary_release_date.lte=${day}&region=IN&with_release_type=2|3|4|5|6`
        : `first_air_date.gte=${day}&first_air_date.lte=${day}`
      const url = `https://api.themoviedb.org/3/discover/${media}?api_key=${encodeURIComponent(apiKey)}&${dateFilter}&with_original_language=${language}&sort_by=popularity.desc&page=1`
      const response = await fetch(url)
      if (!response.ok) throw new Error('TMDB release lookup failed.')
      const data = await response.json()
      for (const item of data.results || []) {
        const id = `${media}_${item.id}_${day}`
        releases.set(id, { id, media, item })
      }
    }
  }
  return [...releases.values()]
}

async function deliverToDevices(accessToken, devices, notification, link) {
  for (let index = 0; index < devices.length; index += 10) {
    await Promise.all(devices.slice(index, index + 10).map(device => sendPush(accessToken, device, notification, link)))
  }
}

async function sendReleaseAlerts(accessToken, dateKey) {
  const releases = await getTmdbReleases(dateKey)
  if (!releases.length) return 0
  const devices = await queryDevices(accessToken, 'releasesEnabled')
  if (!devices.length) return null
  let sent = 0
  for (const release of releases) {
    if (await alreadySent(accessToken, release.id)) continue
    const title = release.item.title || release.item.name || 'New release'
    const mediaName = release.media === 'movie' ? 'Movie' : 'Series'
    const notification = { title: `${mediaName} out today: ${title}`, body: release.item.overview || 'Now available on its release day.', ...(release.item.poster_path ? { image: `https://image.tmdb.org/t/p/w500${release.item.poster_path}` } : {}) }
    const route = release.media === 'movie'
      ? `/watch/movie/${release.item.id}`
      : `/watch/tv/${release.item.id}/1/1`
    await deliverToDevices(accessToken, devices, notification, `${process.env.APP_BASE_URL || 'https://vrdflix.vercel.app'}${route}`)
    await markSent(accessToken, release.id, { kind: 'release', sentAt: Date.now(), title })
    sent++
  }
  return sent
}

async function sendSportsAlerts(accessToken, nowSeconds) {
  const response = await fetch('https://api.ppv.st/api/streams')
  if (!response.ok) throw new Error('Sports event feed is unavailable.')
  const feed = await response.json()
  const devices = await queryDevices(accessToken, 'sportsEnabled')
  let sent = 0
  for (const category of feed.streams || []) {
    for (const stream of category.streams || []) {
      const start = Number(stream.starts_at)
      if (!start || start < nowSeconds + 600 || start >= nowSeconds + 660) continue
      const eventId = `sport_${stream.id}_${start}`
      if (await alreadySent(accessToken, eventId)) continue
      const title = stream.name || 'Sports event'
      const when = new Date(start * 1000).toLocaleTimeString('en-IN', { timeZone: IST, hour: 'numeric', minute: '2-digit' })
      await deliverToDevices(accessToken, devices, { title: `Starting in 10 minutes: ${title}`, body: `${category.category || 'Sports'} · ${when} IST`, ...(stream.poster ? { image: stream.poster } : {}) }, `${process.env.APP_BASE_URL || 'https://vrdflix.vercel.app'}${stream.uri_name ? `/live/${String(stream.uri_name).replace(/^\/+/, '')}` : '/sports'}`)
      await markSent(accessToken, eventId, { kind: 'sports', sentAt: Date.now(), title })
      sent++
    }
  }
  return sent
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' })
  const secret = process.env.CRON_SECRET
  const secretAuthorized = Boolean(secret && req.headers.authorization === `Bearer ${secret}`)
  const requestUrl = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`)
  const sportsOnly = requestUrl.searchParams.get('sportsOnly') === 'true'
  const sportsSecret = process.env.SPORTS_CRON_SECRET
  const schedulerAuthorized = Boolean(sportsOnly && sportsSecret && req.headers.authorization === `Bearer ${sportsSecret}`)
  if (!secretAuthorized && !schedulerAuthorized) return res.status(401).json({ error: 'Unauthorized.' })
  try {
    const accessToken = await googleAccessToken()
    const now = new Date()
    const parts = istParts(now)
    const dateKey = `${parts.year}-${parts.month}-${parts.day}`
    const minuteToday = Number(parts.hour) * 60 + Number(parts.minute)
    let releasesSent = 0
    if (!sportsOnly && minuteToday >= 9 * 60) {
      const releaseJobId = `releases_${dateKey}`
      if (!(await alreadySent(accessToken, releaseJobId))) {
        releasesSent = await sendReleaseAlerts(accessToken, dateKey)
        if (releasesSent !== null) await markSent(accessToken, releaseJobId, { kind: 'release-day', sentAt: Date.now(), date: dateKey })
        else releasesSent = 0
      }
    }
    const sportsSent = await sendSportsAlerts(accessToken, Math.floor(now.getTime() / 1000))
    return res.status(200).json({ success: true, releasesSent, sportsSent })
  } catch (error) {
    console.error('Notification cron failed:', error)
    return res.status(500).json({ error: 'Notification job failed.' })
  }
}
