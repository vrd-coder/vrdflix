const BASE_URL = 'https://anikotoapi.site'

const normalizeTitle = value =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const splitTitles = anime =>
  [
    anime.title,
    anime.alternative,
    anime.native,
    ...(String(anime.titles || '')
      .split(/[,;]/)
      .map(title => title.trim()))
  ]
    .filter(Boolean)
    .map(normalizeTitle)

const titleMatches = (anime, requestedTitle) => {
  const requested =
    normalizeTitle(requestedTitle)

  if (!requested) return false

  return splitTitles(anime).some(title => {
    return (
      title === requested ||
      title.includes(requested) ||
      requested.includes(title)
    )
  })
}

const idMatches = (anime, malId, anilistId) => {
  return (
    (malId &&
      String(anime.mal_id) ===
        String(malId)) ||
    (anilistId &&
      String(anime.ani_id) ===
        String(anilistId))
  )
}

async function fetchJson(path) {
  const response =
    await fetch(`${BASE_URL}${path}`)

  if (!response.ok) {
    throw new Error(
      `Anikoto request failed: ${response.status}`
    )
  }

  return response.json()
}

async function findAnime({
  title,
  malId,
  anilistId
}) {
  const perPage = 100
  const maxPages = 40

  for (let page = 1; page <= maxPages; page += 1) {
    const data =
      await fetchJson(
        `/recent-anime?page=${page}&per_page=${perPage}`
      )

    const rows =
      Array.isArray(data?.data)
        ? data.data
        : []

    const match =
      rows.find(anime =>
        idMatches(anime, malId, anilistId)
      ) ||
      rows.find(anime =>
        titleMatches(anime, title)
      )

    if (match) return match

    if (
      data?.pagination?.total_pages &&
      page >= data.pagination.total_pages
    ) {
      break
    }
  }

  return null
}

export default async function handler(
  req,
  res
) {
  const {
    title = '',
    episode = '1',
    language = 'sub',
    malId = '',
    anilistId = ''
  } = req.query

  try {
    const anime =
      await findAnime({
        title,
        malId,
        anilistId
      })

    if (!anime) {
      return res.status(404).json({
        ok: false,
        error:
          'Anime not found'
      })
    }

    const series =
      await fetchJson(
        `/series/${anime.id}`
      )

    const episodes =
      series?.data?.episodes || []

    const requestedEpisode =
      Number(episode) || 1

    const item =
      episodes.find(
        ep =>
          Number(ep.number) ===
          requestedEpisode
      )

    const embedUrl =
      item?.embed_url?.[language] ||
      item?.embed_url?.sub ||
      item?.embed_url?.dub ||
      ''

    if (!embedUrl) {
      return res.status(404).json({
        ok: false,
        error:
          'Episode embed not found',
        anime
      })
    }

    res.status(200).json({
      ok: true,
      anime,
      episode: item,
      embedUrl
    })
  } catch (error) {
    res.status(500).json({
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Anikoto proxy failed'
    })
  }
}
