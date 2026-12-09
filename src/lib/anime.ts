import type { TmdbItem } from './tmdb'

export interface AnimeStreamInfo {
  anilistId?: number
  malId?: number
  episodes: number
  title?: string
  nextEpisode?: number
  nextAiringAt?: number
}

export interface AnimeSeasonInfo extends AnimeStreamInfo {
  season: number
  showSeasonSelector?: boolean
}

export interface AnimeDetailsInfo {
  title?: string
  poster?: string
  backdrop?: string
  overview?: string
  year?: number
  meta?: string
  nextAiringAt?: number
  castPeople?: {
    id: number
    name: string
    character: string
    photo: string
  }[]
  seasons: AnimeSeasonInfo[]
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

const LONG_RUNNING_ANIME_EPISODE_THRESHOLD = 100
const SEASONAL_ANIME_EPISODE_THRESHOLD = 32
const SINGLE_LIST_FRANCHISE_TITLES = [
  'black clover',
  'bleach',
  'boruto',
  'detective conan',
  'dragon ball',
  'fairy tail',
  'gintama',
  'jujutsu kaisen',
  'my hero academia',
  'naruto',
  'one piece',
  'pokemon',
]

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function animeTitleMatches(media: any, title: string) {
  const requested = normalizeTitle(title)
  if (!requested) return false

  const titles = [
    media.title?.english,
    media.title?.romaji,
    media.title?.native,
  ]
    .filter(Boolean)
    .map((value: string) => normalizeTitle(value))

  return titles.some((value: string) => {
    return (
      value === requested ||
      value.includes(requested) ||
      requested.includes(value)
    )
  })
}

function pickAnimeTitle(media: any) {
  return media.title?.english || media.title?.romaji || media.title?.native || ''
}

function getAnimeDateKey(media: any) {
  return Number(
    `${media.startDate?.year || media.seasonYear || 0}${String(media.startDate?.month || 0).padStart(2, '0')}${String(media.startDate?.day || 0).padStart(2, '0')}`
  )
}

function isSeasonFormat(media: any) {
  return ['TV', 'TV_SHORT', 'ONA'].includes(media?.format)
}

function toAnimeSeasonInfo(
  item: any,
  season: number,
  showSeasonSelector = false
): AnimeSeasonInfo {
  return {
    season,
    showSeasonSelector,
    anilistId: item.id,
    malId: item.idMal,
    episodes: Number(item.episodes) || 0,
    title: pickAnimeTitle(item),
    nextEpisode: item.nextAiringEpisode?.episode,
    nextAiringAt: item.nextAiringEpisode?.airingAt,
  }
}

function isLongRunningAnime(media: any) {
  return Number(media?.episodes) >= LONG_RUNNING_ANIME_EPISODE_THRESHOLD
}

function shouldUseSingleEpisodeList(media: any, title: string) {
  const normalizedTitle = normalizeTitle(title)
  const normalizedMediaTitle = normalizeTitle(pickAnimeTitle(media))

  return (
    isLongRunningAnime(media) ||
    SINGLE_LIST_FRANCHISE_TITLES.some(item => {
      return normalizedTitle.includes(item) || normalizedMediaTitle.includes(item)
    })
  )
}

function isSmallSeasonalGroup(items: any[]) {
  if (items.length <= 1) return false

  return items.every(item => {
    const episodeCount = Number(item.episodes) || 0
    return episodeCount > 0 && episodeCount <= SEASONAL_ANIME_EPISODE_THRESHOLD
  })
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
    title: media.title?.english || media.title?.romaji,
    nextEpisode: media.nextAiringEpisode?.episode,
    nextAiringAt: media.nextAiringEpisode?.airingAt,
  }
}

export async function getAnimeSeasonList(title: string): Promise<AnimeSeasonInfo[]> {
  if (!title.trim()) return []

  const mediaFields = `
        id
        idMal
        episodes
        format
        seasonYear
        startDate {
          year
          month
          day
        }
        title {
          romaji
          english
          native
        }
        nextAiringEpisode {
          episode
          airingAt
        }
        relations {
          edges {
            relationType
            node {
              id
              idMal
              episodes
              format
              seasonYear
              startDate {
                year
                month
                day
              }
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
        }
  `

  const searchQuery = `
    query ($search: String) {
      Media(search: $search, type: ANIME) {
        ${mediaFields}
      }
    }
  `
  const idQuery = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${mediaFields}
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
      query: searchQuery,
      variables: {
        search: title,
      },
    }),
  })

  if (!res.ok) return []

  const data = await res.json()
  const media = data?.data?.Media
  if (!media) return []

  if (!animeTitleMatches(media, title)) {
    return []
  }

  if (shouldUseSingleEpisodeList(media, title)) {
    return [toAnimeSeasonInfo(media, 1)]
  }

  const byId = new Map<number, any>()
  const queue = [media]
  const traversed = new Set<number>()
  const relationTypes = new Set(['SEQUEL', 'PREQUEL'])

  const loadMediaById = async (id: number) => {
    const itemRes = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: idQuery,
        variables: {
          id,
        },
      }),
    })

    if (!itemRes.ok) return null
    const itemData = await itemRes.json()
    return itemData?.data?.Media || null
  }

  while (queue.length) {
    let current = queue.shift()
    if (!current?.id || traversed.has(current.id)) continue

    if (!current.relations) {
      current = await loadMediaById(current.id)
      if (!current?.id) continue
    }

    traversed.add(current.id)

    if (isSeasonFormat(current)) {
      byId.set(current.id, current)
    }

    if (traversed.size >= 20) break

    for (const edge of current.relations?.edges || []) {
      const node = edge?.node
      if (!node?.id || !relationTypes.has(edge?.relationType)) continue
      if (!traversed.has(node.id)) queue.push(node)
    }
  }

  const sortedSeasons = [...byId.values()]
    .sort((a, b) => getAnimeDateKey(a) - getAnimeDateKey(b))
  const showSeasonSelector = isSmallSeasonalGroup(sortedSeasons)

  if (!showSeasonSelector) {
    return [toAnimeSeasonInfo(media, 1)]
  }

  return sortedSeasons
    .map((item, idx) => toAnimeSeasonInfo(item, idx + 1, true))
}

export async function getAnimeDetails(title: string): Promise<AnimeDetailsInfo | null> {
  if (!title.trim()) return null

  const query = `
    query ($search: String) {
      Media(search: $search, type: ANIME) {
        id
        idMal
        episodes
        averageScore
        seasonYear
        description(asHtml: false)
        coverImage {
          extraLarge
          large
        }
        bannerImage
        title {
          romaji
          english
          native
        }
        characters(page: 1, perPage: 12, sort: ROLE) {
          edges {
            role
            node {
              id
              name {
                full
              }
              image {
                large
              }
            }
          }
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
  if (!media || !animeTitleMatches(media, title)) return null

  const seasons = await getAnimeSeasonList(title)

  return {
    title: pickAnimeTitle(media),
    poster: media.coverImage?.extraLarge || media.coverImage?.large,
    backdrop: media.bannerImage,
    overview: media.description || '',
    year: media.seasonYear || 0,
    meta: media.averageScore ? `${(media.averageScore / 10).toFixed(1)}` : '',
    nextAiringAt: media.nextAiringEpisode?.airingAt,
    castPeople: (media.characters?.edges || [])
      .map((edge: any) => ({
        id: edge.node?.id,
        name: edge.node?.name?.full || '',
        character: edge.role || '',
        photo: edge.node?.image?.large || '',
      }))
      .filter((item: any) => item.id && item.name),
    seasons: seasons.length ? seasons : [toAnimeSeasonInfo(media, 1)],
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
