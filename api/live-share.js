import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const streamsApiUrl = 'https://api.ppv.st/api/streams'
const indexHtmlPath = fileURLToPath(new URL('../dist/index.html', import.meta.url))

function normalizeUri(value = '') {
  let decoded = value
  try {
    decoded = decodeURIComponent(value)
  } catch {
    // Keep the original slug if it contains an incomplete escape sequence.
  }
  return decoded.trim().replace(/^\/+|\/+$/g, '').replace(/^live\//i, '').toLowerCase()
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])
}

function upsertMeta(html, attribute, key, value) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const matcher = new RegExp(`<meta\\s+${attribute}=["']${escapedKey}["'][^>]*>`, 'i')
  const tag = `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(value)}">`
  return matcher.test(html) ? html.replace(matcher, tag) : html.replace('</head>', `  ${tag}\n  </head>`)
}

function setCanonical(html, url) {
  const tag = `<link rel="canonical" href="${escapeHtml(url)}">`
  const matcher = /<link\s+rel=["']canonical["'][^>]*>/i
  return matcher.test(html) ? html.replace(matcher, tag) : html.replace('</head>', `  ${tag}\n  </head>`)
}

function makeShareHtml({ title, description, image, url }) {
  let html = readFileSync(indexHtmlPath, 'utf8')
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
  html = setCanonical(html, url)
  html = upsertMeta(html, 'name', 'description', description)
  html = upsertMeta(html, 'property', 'og:title', title)
  html = upsertMeta(html, 'property', 'og:description', description)
  html = upsertMeta(html, 'property', 'og:image', image)
  html = upsertMeta(html, 'property', 'og:url', url)
  html = upsertMeta(html, 'property', 'og:type', 'website')
  html = upsertMeta(html, 'name', 'twitter:card', 'summary_large_image')
  html = upsertMeta(html, 'name', 'twitter:title', title)
  html = upsertMeta(html, 'name', 'twitter:description', description)
  html = upsertMeta(html, 'name', 'twitter:image', image)
  return html
}

export default async function handler(req, res) {
  const requestedPath = Array.isArray(req.query.path) ? req.query.path.join('/') : (req.query.path || '')
  const normalizedRequestedPath = normalizeUri(requestedPath)
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'vrdflix.dpdns.org'
  const protocol = req.headers['x-forwarded-proto'] || (host.includes('localhost') ? 'http' : 'https')
  const origin = `${protocol}://${host}`

  let title = 'Live Sports on VRDFLIX'
  let description = 'Watch live sports on VRDFLIX.'
  let image = `${origin}/og-banner.jpg`
  let canonicalPath = `/live/${requestedPath.split('/').filter(Boolean).map(encodeURIComponent).join('/')}`

  try {
    const response = await fetch(streamsApiUrl, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error(`Sports feed returned ${response.status}`)
    const data = await response.json()
    const categories = Array.isArray(data?.streams) ? data.streams : []
    let match

    for (const category of categories) {
      const streams = Array.isArray(category?.streams) ? category.streams : []
      match = streams.find(stream => normalizeUri(stream?.uri_name || '') === normalizedRequestedPath)
      if (match) {
        const uriName = match.uri_name?.replace(/^\/+|\/+$/g, '').replace(/^live\//i, '')
        canonicalPath = `/live/${uriName.split('/').filter(Boolean).map(encodeURIComponent).join('/')}`
        title = `${match.name || 'Live match'} | VRDFLIX`
        description = `Watch ${match.name || 'this match'} live on VRDFLIX.`
        const poster = new URL(match.poster || '')
        if (poster.protocol === 'https:') image = poster.toString()
        break
      }
    }
  } catch {
    // Keep the sports page usable with general metadata if the feed is unavailable.
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
  return res.status(200).send(makeShareHtml({ title, description, image, url: `${origin}${canonicalPath}` }))
}
