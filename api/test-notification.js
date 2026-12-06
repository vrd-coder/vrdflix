import { createPublicKey, createSign, verify } from 'node:crypto'

const FIRESTORE = 'https://firestore.googleapis.com/v1/projects/vrdflix/databases/(default)/documents'
const FCM = 'https://fcm.googleapis.com/v1/projects/vrdflix/messages:send'
let firebaseSigningKeys = null
let firebaseSigningKeysExpiresAt = 0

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

function headers(token) { return { authorization: `Bearer ${token}`, 'content-type': 'application/json' } }

async function verifyFirebaseIdToken(token) {
  try {
    const [headerPart, claimsPart, signaturePart] = token.split('.')
    if (!headerPart || !claimsPart || !signaturePart) return null
    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'))
    const claims = JSON.parse(Buffer.from(claimsPart, 'base64url').toString('utf8'))
    const now = Math.floor(Date.now() / 1000)
    if (header.alg !== 'RS256'
      || claims.iss !== 'https://securetoken.google.com/vrdflix'
      || claims.aud !== 'vrdflix'
      || typeof claims.sub !== 'string'
      || claims.sub.length === 0
      || claims.sub.length > 128
      || !Number.isFinite(claims.exp)
      || claims.exp <= now
      || (claims.iat && claims.iat > now + 60)) return null

    if (!firebaseSigningKeys || firebaseSigningKeysExpiresAt <= Date.now()) {
      const response = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
      if (!response.ok) return null
      const keys = await response.json()
      firebaseSigningKeys = keys.keys || []
      firebaseSigningKeysExpiresAt = Date.now() + 60 * 60 * 1000
    }
    const jwk = firebaseSigningKeys.find(key => key.kid === header.kid && key.kty === 'RSA')
    if (!jwk) return null
    return verify('RSA-SHA256', Buffer.from(`${headerPart}.${claimsPart}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(signaturePart, 'base64url')) ? claims.sub : null
  } catch {
    return null
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' })
  try {
    const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')
    const idToken = match?.[1]
    const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId : ''
    if (!idToken || !/^[a-f0-9]{64}$/.test(deviceId)) return res.status(400).json({ error: 'Sign in and enable notifications on this device first.' })

    const uid = await verifyFirebaseIdToken(idToken)
    if (!uid) return res.status(401).json({ error: 'Your sign-in expired. Sign in again and retry.' })

    const accessToken = await googleAccessToken()
    const devicePath = `${FIRESTORE}/users/${encodeURIComponent(uid)}/notificationDevices/${encodeURIComponent(deviceId)}`
    const deviceResponse = await fetch(devicePath, { headers: headers(accessToken) })
    const deviceData = await deviceResponse.json()
    const token = deviceData.fields?.token?.stringValue
    if (!deviceResponse.ok || !token) return res.status(404).json({ error: 'This phone is not registered for notifications yet. Tap Enable first.' })

    const sendResponse = await fetch(FCM, {
      method: 'POST', headers: headers(accessToken),
      body: JSON.stringify({ message: {
        token,
        notification: { title: 'VRDFLIX test notification', body: 'Push notifications are working on this device.' },
        webpush: { fcmOptions: { link: process.env.APP_BASE_URL || 'https://vrdflix.vercel.app' }, headers: { TTL: '300' } },
      } }),
    })
    if (!sendResponse.ok) {
      const details = await sendResponse.text()
      if (/registration-token-not-registered|invalid-registration-token/i.test(details)) {
        await fetch(devicePath, { method: 'DELETE', headers: headers(accessToken) })
        return res.status(410).json({ error: 'This phone registration expired. Tap Enable again, then retry.' })
      }
      throw new Error(`FCM delivery failed (${sendResponse.status}).`)
    }
    return res.status(200).json({ success: true })
  } catch (error) {
    console.error('Test notification failed:', error)
    return res.status(500).json({ error: 'Could not send the test notification. Try again shortly.' })
  }
}
