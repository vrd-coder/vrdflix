import type { TmdbItem } from './tmdb'

export interface AnimeStreamInfo {
  anilistId?: number
  malId?: number
  episodes: number
  nextEpisode?: number
  nextAiringAt?: number
}

interface MegaplayEmbedOptions {
  title: string
  episode: number
  language: 'sub' | 'dub'
  malId?: number
  anilistId?: number
}

interface AnikotoAnime {
  id: number
  title?: string
  alternative?: string
  native?: string
  titles?: string
  mal_id?: string | number
  ani_id?: string | number
}

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function isAnimeSeries(item: TmdbItem | null | undefined) {
  if (!item || item.mediaType !== 'tv') return false

  return (
    item.originalLanguage === 'ja' &&
    item.genres?.includes('Animation')
  )
}

export async function getAnimeStreamInfo(title: string): Promise<AnimeStreamInfo | null> {
  if (!title.trim()) return null

  const query = `
    query ($search: String) {
      Media(search: $search, type: ANIME) {
        id
        idMal
        episodes
        title {
          romaji
          english
          native
        }
        nextAiringEpisode {
          episode
          airingAt
        }
      }
    }
  `

  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      query,
      variables: {
        search: title,
      },
    }),
  })

  if (!res.ok) return null

  const data = await res.json()
  const media = data?.data?.Media
  if (!media) return null

  const requested = normalizeTitle(title)
  const titles = [media.title?.english, media.title?.romaji, media.title?.native]
    .filter(Boolean)
    .map((value: string) => normalizeTitle(value))

  if (!titles.some((value: string) => value.includes(requested) || requested.includes(value))) {
    return null
  }

  return {
    anilistId: media.id,
    malId: media.idMal,
    episodes: Number(media.episodes) || 0,
    nextEpisode: media.nextAiringEpisode?.episode,
    nextAiringAt: media.nextAiringEpisode?.airingAt,
  }
}

export async function getMegaplayEmbedUrl({
  title,
  episode,
  language,
  malId,
  anilistId,
}: MegaplayEmbedOptions): Promise<string> {
  if (import.meta.env.DEV) {
    return getMegaplayEmbedUrlFromAnikoto({
      title,
      episode,
      language,
      malId,
      anilistId,
    })
  }

  const params = new URLSearchParams({
    title,
    episode: String(episode),
    language,
  })

  if (malId) params.set('malId', String(malId))
  if (anilistId) params.set('anilistId', String(anilistId))

  const res =
    await fetch(
      `/api/anikoto?${params.toString()}`
    )
  if (!res.ok) return ''

  const data = await res.json()
  return data?.embedUrl || ''
}

function anikotoTitleMatches(
  anime: AnikotoAnime,
  requestedTitle: string
) {
  const requested =
    normalizeTitle(requestedTitle)

  if (!requested) return false

  const titles = [
    anime.title,
    anime.alternative,
    anime.native,
    ...(anime.titles || '')
      .split(/[,;]/)
      .map(value => value.trim()),
  ]
    .filter(Boolean)
    .map(value => normalizeTitle(String(value)))

  return titles.some(value => {
    return (
      value === requested ||
      value.includes(requested) ||
      requested.includes(value)
    )
  })
}

function anikotoIdMatches(
  anime: AnikotoAnime,
  malId?: number,
  anilistId?: number
) {
  return (
    (malId &&
      String(anime.mal_id) ===
        String(malId)) ||
    (anilistId &&
      String(anime.ani_id) ===
        String(anilistId))
  )
}

async function findAnikotoAnime(
  options: MegaplayEmbedOptions
) {
  const perPage = 100
  const maxPages = 40

  for (let page = 1; page <= maxPages; page += 1) {
    const res =
      await fetch(
        `https://anikotoapi.site/recent-anime?page=${page}&per_page=${perPage}`
      )

    if (!res.ok) break

    const data = await res.json()
    const rows: AnikotoAnime[] =
      Array.isArray(data?.data)
        ? data.data
        : []

    const match =
      rows.find(anime =>
        anikotoIdMatches(
          anime,
          options.malId,
          options.anilistId
        )
      ) ||
      rows.find(anime =>
        anikotoTitleMatches(
          anime,
          options.title
        )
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

async function getMegaplayEmbedUrlFromAnikoto(
  options: MegaplayEmbedOptions
) {
  const anime =
    await findAnikotoAnime(options)

  if (!anime) return ''

  const res =
    await fetch(
      `https://anikotoapi.site/series/${anime.id}`
    )

  if (!res.ok) return ''

  const data = await res.json()
  const episodes =
    data?.data?.episodes || []

  const item =
    episodes.find(
      (ep: any) =>
        Number(ep.number) ===
        options.episode
    )

  return (
    item?.embed_url?.[options.language] ||
    item?.embed_url?.sub ||
    item?.embed_url?.dub ||
    ''
  )
}
