const BASE = import.meta.env.DEV ? 'https://api.themoviedb.org/3' : '/api/tmdb'
export const IMG = (p: string | null, size = 'w500') =>
  p ? `https://image.tmdb.org/t/p/${size}${p}` : ''

const tmdbCache = new Map<string, Promise<any>>()

async function tmdb(path: string): Promise<any> {
  const cached = tmdbCache.get(path)
  if (cached) return cached

  const request = fetchTmdb(path).catch(error => {
    tmdbCache.delete(path)
    throw error
  })

  tmdbCache.set(path, request)
  return request
}

async function fetchTmdb(path: string): Promise<any> {
  if (import.meta.env.DEV && !import.meta.env.VITE_TMDB_KEY) {
    throw new Error('VITE_TMDB_KEY is missing. Add your TMDB API key to a local .env file, then restart the dev server.')
  }

  const sep = path.includes('?') ? '&' : '?'

  let res: Response

  try {
    res = await fetch(
      import.meta.env.DEV
        ? `${BASE}${path}${sep}api_key=${import.meta.env.VITE_TMDB_KEY}`
        : `${BASE}?path=${encodeURIComponent(path)}`
    )
  } catch (error) {
    console.error(
      'TMDB fetch failed:',
      path,
      error
    )

    return {
      results: []
    }
  }

  if (!res.ok) {
    console.error(
      'TMDB Error:',
      res.status
    )

    return {
      results: []
    }
  }

  try {
    return await res.json()
  } catch {
    return {
      results: []
    }
  }
}

export interface TmdbItem {
  id: number
  title: string
  logo?: string
  poster: string
  backdrop: string
  year: number
  releaseDate?: string
  releaseRegion?: string
  rating: string
  meta: string
  mediaType: 'movie' | 'tv'
  overview: string
  originalLanguage?: string
  originCountry?: string[]
  newEpisode?: boolean
  latestEpisodeDate?: string
  nextAirAt?: number
  genres?: string[]
  runtime?: number
  cast?: string[]
  director?: string
  trailerKey?: string
  similar?: TmdbItem[]
  universe?: TmdbItem[]
  recommended?: TmdbItem[]
  castPeople?: {
    id: number
    name: string
    character: string
    photo: string
  }[]
}

export interface TvDetails extends TmdbItem {
  seasons: { season: number; name: string; episodes: number }[]
}

export interface TmdbPerson {
  id: number
  name: string
  profile: string
  birthday?: string
  deathday?: string
  birthplace?: string
  biography: string
  knownFor?: string
  credits: (TmdbItem & { character: string })[]
}

export interface TmdbEpisode {
  id: number
  episode: number
  title: string
  overview: string
  runtime?: number
  still: string
}

export interface HomeCatalog {
  trending: TmdbItem[]
  popularMovies: TmdbItem[]
  popularTv: TmdbItem[]
  indianTv: TmdbItem[]
  topRated: TmdbItem[]
  anime: TmdbItem[]
  action: TmdbItem[]
  comedy: TmdbItem[]
  drama: TmdbItem[]
  horror: TmdbItem[]
  scifi: TmdbItem[]
  topTv: TmdbItem[]
  topRatedTv: TmdbItem[]
}

let homeCatalogPromise: Promise<HomeCatalog> | null = null

const INDIA_TV_RANKED_IDS = [11436, 101352, 247769, 275204, 342384, 14544, 281722, 155056, 262838, 313101]

function pickLogo(images: any): string {
  return IMG(
    images?.logos?.find((l: any) => l.iso_639_1 === 'en')?.file_path ||
    images?.logos?.[0]?.file_path ||
    null,
    'w500'
  )
}

const MOVIE_GENRES: Record<number, string> = {
  12: 'Adventure',
  14: 'Fantasy',
  16: 'Animation',
  18: 'Drama',
  27: 'Horror',
  28: 'Action',
  35: 'Comedy',
  36: 'History',
  37: 'Western',
  53: 'Thriller',
  80: 'Crime',
  99: 'Documentary',
  878: 'Sci-Fi',
  9648: 'Mystery',
  10402: 'Music',
  10749: 'Romance',
  10751: 'Family',
  10752: 'War',
  10770: 'TV Movie',
}

const TV_GENRES: Record<number, string> = {
  16: 'Animation',
  18: 'Drama',
  35: 'Comedy',
  37: 'Western',
  80: 'Crime',
  99: 'Documentary',
  9648: 'Mystery',
  10751: 'Family',
  10759: 'Action',
  10762: 'Kids',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War',
}

function mapGenres(r: any, mediaType: 'movie' | 'tv'): string[] {
  if (r.genres?.length) return r.genres.map((g: any) => g.name)
  const source = mediaType === 'movie' ? MOVIE_GENRES : TV_GENRES
  return (r.genre_ids || []).map((id: number) => source[id]).filter(Boolean)
}

function mapItem(r: any, fallbackType?: 'movie' | 'tv'): TmdbItem {
  const mediaType: 'movie' | 'tv' =
    (r.media_type as any) || fallbackType || (r.title ? 'movie' : 'tv')
  const title = r.title || r.name || 'Untitled'
  const date = r.release_date || r.first_air_date || ''
  const latestEpisodeDate = r.last_episode_to_air?.air_date || ''
  const nextEpisodeDate = r.next_episode_to_air?.air_date || ''
  return {
    id: r.id, title,
    logo: pickLogo(r.images),
    poster: IMG(r.poster_path),
    backdrop: IMG(r.backdrop_path, 'original'),
    year: date ? Number(date.slice(0, 4)) : 0,
    releaseDate: date,
    rating: '',
    meta: r.vote_average ? `★ ${r.vote_average.toFixed(1)}` : '',
    mediaType, overview: r.overview || '',
    originalLanguage: r.original_language,
    originCountry: r.origin_country || r.production_countries?.map((c: any) => c.iso_3166_1) || [],
    latestEpisodeDate,
    nextAirAt: nextEpisodeDate ? Date.parse(`${nextEpisodeDate}T00:00:00+05:30`) : undefined,
    newEpisode: mediaType === 'tv' && isRecentAirDate(latestEpisodeDate),
    genres: mapGenres(r, mediaType),
    runtime: r.runtime || r.episode_run_time?.[0],
    cast: r.credits?.cast?.slice(0, 6).map((c: any) => c.name) || [],
    castPeople: r.credits?.cast?.slice(0, 12).map((c: any) => ({
      id: c.id,
      name: c.name,
      character: c.character || '',
      photo: IMG(c.profile_path, 'w185'),
    })) || [],
    director: r.credits?.crew?.find((c: any) => c.job === 'Director')?.name,
    trailerKey: r.videos?.results?.find((v: any) => v.type === 'Trailer' && v.site === 'YouTube')?.key,
    similar: r.similar?.results?.filter((x: any) => x.poster_path).slice(0, 12).map((x: any) => mapItem(x, mediaType)) || [],
  }
}

function isRecentAirDate(date: string): boolean {
  if (!date) return false
  const airedAt = new Date(`${date}T00:00:00`).getTime()
  if (Number.isNaN(airedAt)) return false
  const days = (Date.now() - airedAt) / (1000 * 60 * 60 * 24)
  return days >= 0 && days <= 7
}

async function enrichTvBadges(items: TmdbItem[]): Promise<TmdbItem[]> {
  const tvItems = items.filter(item => item.mediaType === 'tv')
  if (!tvItems.length) return items

  const detailsById = new Map<number, TmdbItem>()
  await Promise.all(
    tvItems.map(async item => {
      try {
        const details = await tmdb(`/tv/${item.id}`)
        detailsById.set(item.id, mapItem({ ...details, media_type: 'tv' }, 'tv'))
      } catch {}
    })
  )

  return items.map(item => {
    const details = detailsById.get(item.id)
    return details
      ? {
        ...item,
        newEpisode: details.newEpisode,
        latestEpisodeDate: details.latestEpisodeDate,
      }
      : item
  })
}

async function anilist(query: string, variables: Record<string, unknown>): Promise<any> {
  let res: Response

  try {
    res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    })
  } catch (error) {
    console.error(
      'AniList fetch failed:',
      error
    )

    return null
  }

  if (!res.ok) return null
  return res.json()
}

async function findTmdbAnimeByTitle(title: string, year?: number): Promise<any | null> {
  if (!title) return null

  const data = await tmdb(`/search/tv?query=${encodeURIComponent(title)}&page=1`)
  const results = data.results || []

  return (
    results.find((item: any) => {
      const itemYear = item.first_air_date ? Number(item.first_air_date.slice(0, 4)) : 0
      return (
        item.original_language === 'ja' &&
        (item.genre_ids || []).includes(16) &&
        (!year || !itemYear || Math.abs(itemYear - year) <= 1)
      )
    }) ||
    results.find((item: any) => item.original_language === 'ja') ||
    results[0] ||
    null
  )
}

async function getAniListAnimeCatalog(): Promise<TmdbItem[]> {
  const query = `
    query {
      Page(page: 1, perPage: 18) {
        media(type: ANIME, sort: TRENDING_DESC, status_not: NOT_YET_RELEASED) {
          id
          idMal
          episodes
          seasonYear
          averageScore
          title {
            english
            romaji
          }
          coverImage {
            extraLarge
            large
          }
          bannerImage
          description(asHtml: false)
          nextAiringEpisode {
            airingAt
          }
        }
      }
    }
  `

  const data = await anilist(query, {})
  const media = data?.data?.Page?.media || []
  const mapped = await Promise.all(
    media.map(async (item: any) => {
      const title = item.title?.english || item.title?.romaji || ''
      const tmdbMatch = await findTmdbAnimeByTitle(title, item.seasonYear)
      if (!tmdbMatch?.id) return null

      return {
        id: tmdbMatch.id,
        title,
        poster: item.coverImage?.extraLarge || item.coverImage?.large || IMG(tmdbMatch.poster_path),
        backdrop: item.bannerImage || IMG(tmdbMatch.backdrop_path, 'original'),
        year: item.seasonYear || Number((tmdbMatch.first_air_date || '').slice(0, 4)) || 0,
        releaseDate: tmdbMatch.first_air_date || '',
        nextAirAt: item.nextAiringEpisode?.airingAt ? item.nextAiringEpisode.airingAt * 1000 : undefined,
        rating: '',
        meta: item.averageScore ? `${(item.averageScore / 10).toFixed(1)}` : '',
        mediaType: 'tv' as const,
        overview: item.description || tmdbMatch.overview || '',
        originalLanguage: 'ja',
        originCountry: ['JP'],
        newEpisode: Boolean(item.nextAiringEpisode?.airingAt),
        latestEpisodeDate: '',
        genres: ['Animation'],
        runtime: tmdbMatch.episode_run_time?.[0],
      }
    })
  )

  return mapped.filter(Boolean) as TmdbItem[]
}

async function searchAniListAnime(queryText: string): Promise<TmdbItem[]> {
  if (!queryText.trim()) return []

  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 8) {
        media(search: $search, type: ANIME, status_not: NOT_YET_RELEASED) {
          id
          idMal
          episodes
          seasonYear
          averageScore
          title {
            english
            romaji
          }
          coverImage {
            extraLarge
            large
          }
          bannerImage
          description(asHtml: false)
          nextAiringEpisode {
            airingAt
          }
        }
      }
    }
  `

  const data = await anilist(query, {
    search: queryText,
  })
  const media = data?.data?.Page?.media || []
  const mapped = await Promise.all(
    media.map(async (item: any) => {
      const title = item.title?.english || item.title?.romaji || ''
      const tmdbMatch = await findTmdbAnimeByTitle(title, item.seasonYear)
      if (!tmdbMatch?.id) return null

      return {
        id: tmdbMatch.id,
        title,
        poster: item.coverImage?.extraLarge || item.coverImage?.large || IMG(tmdbMatch.poster_path),
        backdrop: item.bannerImage || IMG(tmdbMatch.backdrop_path, 'original'),
        year: item.seasonYear || Number((tmdbMatch.first_air_date || '').slice(0, 4)) || 0,
        releaseDate: tmdbMatch.first_air_date || '',
        nextAirAt: item.nextAiringEpisode?.airingAt ? item.nextAiringEpisode.airingAt * 1000 : undefined,
        rating: '',
        meta: item.averageScore ? `${(item.averageScore / 10).toFixed(1)}` : '',
        mediaType: 'tv' as const,
        overview: item.description || tmdbMatch.overview || '',
        originalLanguage: 'ja',
        originCountry: ['JP'],
        newEpisode: Boolean(item.nextAiringEpisode?.airingAt),
        latestEpisodeDate: '',
        genres: ['Animation'],
        runtime: tmdbMatch.episode_run_time?.[0],
      }
    })
  )

  return mapped.filter(Boolean) as TmdbItem[]
}

export async function getHomeCatalog(): Promise<HomeCatalog> {
  if (homeCatalogPromise) {
    return homeCatalogPromise
  }

  homeCatalogPromise = loadHomeCatalog().catch(error => {
    homeCatalogPromise = null
    throw error
  })

  return homeCatalogPromise
}

async function loadHomeCatalog(): Promise<HomeCatalog> {
  const [trending, popularMovies, popularTv, topRated, aniListAnime,
    action, comedy, drama, horror, scifi, topTv, topRatedTv, indianTv] = await Promise.all([
    tmdb('/trending/all/week'),
    tmdb('/movie/popular'),
    tmdb('/tv/popular'),
    tmdb('/movie/top_rated'),
    getAniListAnimeCatalog(),
    tmdb('/discover/movie?with_genres=28&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=35&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=18&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=27&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=878&sort_by=popularity.desc'),
    tmdb('/tv/top_rated'),
    tmdb('/discover/tv?with_genres=18&sort_by=vote_average.desc&vote_count.gte=200'),
    Promise.all(INDIA_TV_RANKED_IDS.map(id => tmdb(`/tv/${id}`))),
  ])
  const f = (arr: any[], type?: 'movie' | 'tv') =>
    arr.filter((r: any) => r.poster_path).map((r: any) => mapItem(r, type))
  const trendingItems = f(trending.results)
  const popularMovieItems = f(popularMovies.results, 'movie')
  const popularTvItems = f(popularTv.results, 'tv')
  const topRatedItems = f(topRated.results, 'movie')
  const animeItems = aniListAnime
  const actionItems = f(action.results, 'movie')
  const comedyItems = f(comedy.results, 'movie')
  const dramaItems = f(drama.results, 'movie')
  const horrorItems = f(horror.results, 'movie')
  const scifiItems = f(scifi.results, 'movie')
  const topTvItems = f(topTv.results, 'tv')
  const topRatedTvItems = f(topRatedTv.results, 'tv')
  const indianTvItems = indianTv.filter((item: any) => item?.id).map((item: any) => mapItem(item, 'tv'))
  const heroTrending = await Promise.all(
    trendingItems.slice(0, 5).map(async item => {
      try {
        const images = await tmdb(`/${item.mediaType}/${item.id}/images?include_image_language=en,null`)
        return { ...item, logo: pickLogo(images) }
      } catch {
        return item
      }
    })
  )

  return {
    trending: [...heroTrending, ...trendingItems.slice(5)],
    popularMovies: popularMovieItems,
    popularTv: popularTvItems,
    topRated: topRatedItems,
    anime: animeItems,
    action: actionItems,
    comedy: comedyItems,
    drama: dramaItems,
    horror: horrorItems,
    scifi: scifiItems,
    topTv: topTvItems,
    topRatedTv: topRatedTvItems,
    indianTv: indianTvItems,
  }
}

export async function getFullDetails(id: number, type: 'movie' | 'tv'): Promise<TmdbItem & { seasons?: any[] }> {
  const append = type === 'movie' ? 'credits,videos,similar,recommendations,images,release_dates' : 'credits,videos,similar,recommendations,images,content_ratings'
  const r = await tmdb(`/${type}/${id}?append_to_response=${append}&include_image_language=en,null`)
  const item = mapItem({ ...r, media_type: type }, type)
  const ratingRows = type === 'movie' ? r.release_dates?.results : r.content_ratings?.results
  const ratingEntry = (ratingRows || []).find((entry: any) => entry.iso_3166_1 === 'IN') || (ratingRows || []).find((entry: any) => entry.iso_3166_1 === 'US')
  const certification = type === 'movie' ? ratingEntry?.release_dates?.find((entry: any) => entry.certification)?.certification : ratingEntry?.rating
  if (certification) item.rating = certification
  if (type === 'movie' && !item.releaseDate) {
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const upcomingDates = (r.release_dates?.results || []).flatMap((country: any) => country.release_dates || []).map((release: any) => release.release_date?.slice(0, 10)).filter((date: string | undefined) => date && date >= today).sort()
    if (upcomingDates.length) item.releaseDate = upcomingDates[0]
  }
  const collection = type === 'movie' && r.belongs_to_collection?.id
    ? await tmdb(`/collection/${r.belongs_to_collection.id}`)
    : null

  const universe = (collection?.parts || [])
    .filter((part: any) => part.id !== id && part.poster_path)
    .sort((a: any, b: any) => (a.release_date || '').localeCompare(b.release_date || ''))
    .map((part: any) => mapItem(part, 'movie'))

  const recommendationCandidates = [
    ...(r.recommendations?.results || []),
    ...(r.similar?.results || []),
  ]
  const seen = new Set<number>([id, ...universe.map((part: TmdbItem) => part.id)])
  const candidates = recommendationCandidates
    .filter((candidate: any) => {
      if (!candidate.poster_path || seen.has(candidate.id)) return false
      seen.add(candidate.id)
      return true
    })
    .filter((candidate: any) => {
      if (!candidate.media_type && type === 'tv' && candidate.title) return false
      return true
    })
    .map((candidate: any) => mapItem(candidate, type))
    .filter((candidate: TmdbItem) => candidate.mediaType === type)

  const genreIds = new Set((r.genres || []).map((genre: any) => genre.name.toLowerCase()))
  const rankedRecommendations = candidates
    .map((candidate: TmdbItem, index: number) => {
      const sharedGenres = (candidate.genres || []).filter(genre => genreIds.has(genre.toLowerCase())).length
      const sameLanguage = candidate.originalLanguage && candidate.originalLanguage === item.originalLanguage ? 1 : 0
      const yearDistance = item.year && candidate.year ? Math.abs(item.year - candidate.year) : 30
      const score = sharedGenres * 10 + sameLanguage * 3 - Math.min(yearDistance, 30) * 0.08 + Number(candidate.meta.replace(/[^\d.]/g, '') || 0) * 0.05
      return { candidate, index, score, sharedGenres }
    })
    .sort((a: any, b: any) => b.score - a.score || a.index - b.index)
  const hasGenreMatches = rankedRecommendations.some((entry: any) => entry.sharedGenres > 0)
  const recommended = (hasGenreMatches
    ? rankedRecommendations.filter((entry: any) => entry.sharedGenres > 0)
    : rankedRecommendations
  ).slice(0, 12).map((entry: any) => entry.candidate)

  item.universe = universe.slice(0, 12)
  item.recommended = recommended
  item.similar = [...item.universe, ...item.recommended]

  if (type === 'tv') {
    return {
      ...item,
      seasons: (r.seasons || [])
        .filter((s: any) => s.season_number > 0)
        .map((s: any) => ({ season: s.season_number, name: s.name, episodes: s.episode_count }))
    }
  }
  return item
}

export async function getSeasonDetails(id: number, season: number): Promise<TmdbEpisode[]> {
  const r = await tmdb(`/tv/${id}/season/${season}`)
  return (r.episodes || []).map((e: any) => ({
    id: e.id,
    episode: e.episode_number,
    title: e.name || `Episode ${e.episode_number}`,
    overview: e.overview || '',
    runtime: e.runtime,
    still: IMG(e.still_path, 'w300'),
  }))
}

export async function getPersonDetails(id: number): Promise<TmdbPerson> {
  const person = await tmdb(`/person/${id}?append_to_response=movie_credits,tv_credits`)
  const credits = [
    ...(person.movie_credits?.cast || []).map((credit: any) => ({ credit, mediaType: 'movie' as const })),
    ...(person.tv_credits?.cast || []).map((credit: any) => ({ credit, mediaType: 'tv' as const })),
  ]
  const seen = new Set<string>()
  const filmography = credits
    .filter(({ credit }: any) => credit.poster_path)
    .filter(({ credit, mediaType }: any) => {
      const key = `${mediaType}-${credit.id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map(({ credit, mediaType }: any) => ({
      ...mapItem({ ...credit, media_type: mediaType }, mediaType),
      character: credit.character || '',
    }))
    .sort((a: TmdbItem & { character: string }, b: TmdbItem & { character: string }) =>
      b.year - a.year || Number(b.meta.replace(/[^\d.]/g, '') || 0) - Number(a.meta.replace(/[^\d.]/g, '') || 0)
    )

  return {
    id: person.id,
    name: person.name || 'Unknown actor',
    profile: IMG(person.profile_path, 'w500'),
    birthday: person.birthday || undefined,
    deathday: person.deathday || undefined,
    birthplace: person.place_of_birth || undefined,
    biography: person.biography || '',
    knownFor: person.known_for_department || undefined,
    credits: filmography,
  }
}

export async function getTrailerKey(id: number, type: 'movie' | 'tv'): Promise<string> {
  const r = await tmdb(`/${type}/${id}/videos`)
  return r.results?.find((v: any) => v.type === 'Trailer' && v.site === 'YouTube')?.key || ''
}

export async function searchTmdb(query: string): Promise<TmdbItem[]> {
  if (!query.trim()) return []

  const q = query.toLowerCase().trim()

  const [data, animeResults] = await Promise.all([
    tmdb(`/search/multi?query=${encodeURIComponent(query)}&page=1`),
    searchAniListAnime(query),
  ])

  const tmdbResults = data.results
    .filter(
      (r: any) =>
        r.poster_path &&
        (r.media_type === 'movie' ||
          r.media_type === 'tv')
    )
    .map((r: any) => mapItem(r))

  const seen = new Set<string>()

  const allResults = [
    ...tmdbResults,
    ...animeResults
  ]
    .filter(item => {
      const key = `${item.mediaType}-${item.id}`

      if (seen.has(key))
        return false

      seen.add(key)
      return true
    })

  const scoreItem = (
    item: TmdbItem
  ) => {
    const title =
      item.title.toLowerCase()

    let score = 0

    if (title === q)
      score += 100000

    if (title.startsWith(q))
      score += 50000

    if (title.includes(q))
      score += 10000

    if (
      item.mediaType ===
      'movie'
    )
      score += 5000

    if (
      item.mediaType === 'tv' &&
      !(
        item.originalLanguage ===
          'ja' &&
        item.genres?.includes(
          'Animation'
        )
      )
    )
      score += 3000

    if (
      item.originalLanguage ===
        'ja' &&
      item.genres?.includes(
        'Animation'
      )
    )
      score -= 5000

    return score
  }

  return allResults
    .sort(
      (a, b) =>
        scoreItem(b) -
        scoreItem(a)
    )
    .slice(0, 20)
}

export async function getGenreCatalogPage(genreId: number, type: 'movie' | 'tv', page: number): Promise<TmdbItem[]> {
  const result = await tmdb(`/discover/${type}?with_genres=${genreId}&sort_by=popularity.desc&page=${page}`)
  return (result.results || []).filter((item: any) => item.poster_path).map((item: any) => mapItem(item, type))
}

export async function getGenreCatalog(genreId: number, type: 'movie' | 'tv', pages = 3): Promise<TmdbItem[]> {
  const results = await Promise.all(Array.from({ length: pages }, (_, i) => getGenreCatalogPage(genreId, type, i + 1)))
  return results.flat()
}

async function getCalendarPages(path: string, type: 'movie' | 'tv', releaseRegion?: string): Promise<TmdbItem[]> {
  const first = await tmdb(`${path}&page=1`)
  const totalPages = Math.min(500, Math.max(1, Number(first.total_pages) || 1))
  const results = [...(first.results || [])]
  for (let page = 2; page <= totalPages; page += 6) {
    const batch = Array.from({ length: Math.min(6, totalPages - page + 1) }, (_, index) =>
      tmdb(`${path}&page=${page + index}`)
    )
    const next = await Promise.all(batch)
    results.push(...next.flatMap(result => result.results || []))
  }
  return results.map((item: any) => ({
    ...mapItem(item, type),
    ...(releaseRegion ? { releaseRegion } : {}),
  }))
}

// TMDB's default movie discover query uses a single primary date. Regional
// queries expose titles whose release dates are only recorded for those markets.
const CALENDAR_MOVIE_REGIONS = ['US', 'IN', 'GB', 'CA', 'AU', 'JP', 'KR', 'FR', 'DE', 'BR', 'MX', 'IT', 'ES', 'CN', 'RU']

/** Load TMDB's dated titles for the month, including release dates in major film markets. */
export async function getReleaseCalendar(start: string, end: string): Promise<TmdbItem[]> {
  const movieQueries = [
    getCalendarPages(`/discover/movie?include_adult=false&primary_release_date.gte=${start}&primary_release_date.lte=${end}&sort_by=primary_release_date.asc`, 'movie'),
    ...CALENDAR_MOVIE_REGIONS.map(region => getCalendarPages(
      `/discover/movie?include_adult=false&region=${region}&release_date.gte=${start}&release_date.lte=${end}&sort_by=release_date.asc`,
      'movie',
      region,
    )),
  ]
  const [movieLists, shows, anime] = await Promise.all([
    Promise.all(movieQueries),
    getCalendarPages(`/discover/tv?first_air_date.gte=${start}&first_air_date.lte=${end}&sort_by=first_air_date.asc`, 'tv'),
    getCalendarPages(`/discover/tv?with_original_language=ja&with_genres=16&first_air_date.gte=${start}&first_air_date.lte=${end}&sort_by=first_air_date.asc`, 'tv'),
  ])
  const unique = new Map<string, TmdbItem>()
  for (const item of [...movieLists.flat(), ...shows, ...anime]) {
    if (!item.releaseDate || item.releaseDate < start || item.releaseDate > end) continue
    const key = `${item.mediaType}-${item.id}`
    const existing = unique.get(key)
    // A film may be returned by several regional queries. Show it once on its
    // earliest date found in the queried markets, preferring a named region.
    if (!existing || item.releaseDate < (existing.releaseDate || '') ||
      (item.releaseDate === existing.releaseDate && item.releaseRegion && !existing.releaseRegion)) {
      unique.set(key, item)
    }
  }
  return [...unique.values()].sort((a, b) => (a.releaseDate || '').localeCompare(b.releaseDate || '') || a.title.localeCompare(b.title))
}

export async function getCountryCatalog(countryCode: string, type: 'movie' | 'tv', pages = 2, languageCode?: string, genreId?: number): Promise<TmdbItem[]> {
  const params = [
    `with_origin_country=${encodeURIComponent(countryCode)}`,
    languageCode ? `with_original_language=${encodeURIComponent(languageCode)}` : '',
    genreId ? `with_genres=${genreId}` : '',
    'sort_by=popularity.desc',
    'vote_count.gte=10',
    'include_adult=false',
  ].filter(Boolean).join('&')
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) => tmdb(`/discover/${type}?${params}&page=${i + 1}`))
  )
  return results.flatMap(r => r.results.filter((x: any) => x.poster_path).map((x: any) => mapItem(x, type)))
}

const LANGUAGE_CODES: Record<string, string> = {
  English: 'en',
  Spanish: 'es',
  French: 'fr',
  German: 'de',
  Italian: 'it',
  Portuguese: 'pt',
  Japanese: 'ja',
  Korean: 'ko',
  Chinese: 'zh',
  Hindi: 'hi',
  Arabic: 'ar',
  Russian: 'ru',
  Dutch: 'nl',
  Swedish: 'sv',
  Norwegian: 'no',
  Danish: 'da',
  Finnish: 'fi',
  Polish: 'pl',
  Turkish: 'tr',
  Thai: 'th',
}

export async function getLanguageCatalog(
  type: 'movie' | 'tv',
  language: string,
  sort: string,
  pages = 3,
  startPage = 1
): Promise<TmdbItem[]> {
  const languageCode = LANGUAGE_CODES[language] || 'en'
  const sortBy =
    sort === 'A-Z' ? 'original_title.asc' :
      sort === 'Z-A' ? 'original_title.desc' :
        sort === 'Year Released (Newest)' ? (type === 'movie' ? 'primary_release_date.desc' : 'first_air_date.desc') :
          sort === 'Year Released (Oldest)' ? (type === 'movie' ? 'primary_release_date.asc' : 'first_air_date.asc') :
            sort === 'Rating (High to Low)' ? 'vote_average.desc' :
              sort === 'Rating (Low to High)' ? 'vote_average.asc' :
                'popularity.desc'

  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      tmdb(`/discover/${type}?with_original_language=${languageCode}&sort_by=${sortBy}&vote_count.gte=20&page=${startPage + i}`)
    )
  )

  return results.flatMap(r =>
    (r.results || [])
      .filter((x: any) => x.backdrop_path || x.poster_path)
      .map((x: any) => mapItem(x, type))
  )
}

export interface RandomPickFilters {
  mediaType: 'movie' | 'tv' | 'both'
  genre: string
  language: string
  country: string
  era: string
  length: 'any' | 'feature'
  exclude?: { id: number; type: 'movie' | 'tv' }
}

const RANDOM_PICK_GENRES: Record<string, Partial<Record<'movie' | 'tv', number>>> = {
  action: { movie: 28, tv: 10759 },
  adventure: { movie: 12, tv: 10759 },
  animation: { movie: 16, tv: 16 },
  comedy: { movie: 35, tv: 35 },
  crime: { movie: 80, tv: 80 },
  documentary: { movie: 99, tv: 99 },
  drama: { movie: 18, tv: 18 },
  family: { movie: 10751, tv: 10751 },
  fantasy: { movie: 14, tv: 10765 },
  history: { movie: 36, tv: 10768 },
  horror: { movie: 27 },
  music: { movie: 10402 },
  mystery: { movie: 9648, tv: 9648 },
  romance: { movie: 10749 },
  scifi: { movie: 878, tv: 10765 },
  thriller: { movie: 53 },
  tvmovie: { movie: 10770 },
  war: { movie: 10752, tv: 10768 },
  western: { movie: 37, tv: 37 },
}

function randomPickDateParams(type: 'movie' | 'tv', era: string) {
  if (!era) return ''
  const dateField = type === 'movie' ? 'primary_release_date' : 'first_air_date'
  if (/^\d{4}$/.test(era)) {
    return type === 'movie'
      ? `&primary_release_year=${era}`
      : `&first_air_date_year=${era}`
  }
  const decade = era.match(/^(\d{4})s$/)
  const startYear = Number(decade?.[1] || era)
  if (!Number.isFinite(startYear)) return ''
  return `&${dateField}.gte=${startYear}-01-01&${dateField}.lte=${startYear + 9}-12-31`
}

export async function getRandomPick(filters: RandomPickFilters): Promise<TmdbItem> {
  let types: Array<'movie' | 'tv'> = filters.mediaType === 'both'
    ? ['movie', 'tv']
    : [filters.mediaType]

  if (filters.length === 'feature') types = ['movie']

  if (filters.genre && !RANDOM_PICK_GENRES[filters.genre]?.movie && !RANDOM_PICK_GENRES[filters.genre]?.tv) {
    throw new Error('That genre is not available.')
  }

  if (filters.genre) {
    types = types.filter(type => RANDOM_PICK_GENRES[filters.genre]?.[type] !== undefined)
  }
  if (!types.length) throw new Error('No titles match those filters. Try another genre or media type.')

  const pickPage = async (type: 'movie' | 'tv') => {
    const params = [
      'sort_by=popularity.desc',
      'vote_count.gte=10',
      'include_adult=false',
      filters.language ? `with_original_language=${encodeURIComponent(filters.language)}` : '',
      filters.country ? `with_origin_country=${encodeURIComponent(filters.country)}` : '',
      filters.genre ? `with_genres=${RANDOM_PICK_GENRES[filters.genre]?.[type]}` : '',
      filters.length === 'feature' && type === 'movie' ? 'with_runtime.gte=40' : '',
    ].filter(Boolean).join('&') + randomPickDateParams(type, filters.era)
    const path = `/discover/${type}?${params}`
    const firstPage = await tmdb(`${path}&page=1`)
    const pageCount = Math.max(1, Math.min(Number(firstPage.total_pages) || 1, 500))
    const page = Math.floor(Math.random() * pageCount) + 1
    const data = page === 1 ? firstPage : await tmdb(`${path}&page=${page}`)
    return (data.results || [])
      .filter((result: any) => result.poster_path && !(filters.exclude?.type === type && result.id === filters.exclude.id))
      .map((result: any) => mapItem(result, type)) as TmdbItem[]
  }

  const candidates = (await Promise.all(types.map(pickPage))).flat()
  if (!candidates.length) throw new Error('No titles match those filters. Try changing a filter and pick again.')
  return candidates[Math.floor(Math.random() * candidates.length)]
}

export interface TmdbConfigOption {
  code: string
  name: string
}

export async function getTmdbLanguages(): Promise<TmdbConfigOption[]> {
  const result = await tmdb('/configuration/languages')
  return (Array.isArray(result) ? result : [])
    .map((entry: any) => ({ code: entry.iso_639_1 || '', name: entry.english_name || entry.name || '' }))
    .filter((entry: TmdbConfigOption) => entry.code && entry.name)
    .filter((entry: TmdbConfigOption, index: number, all: TmdbConfigOption[]) => all.findIndex(other => other.code === entry.code) === index)
    .sort((a: TmdbConfigOption, b: TmdbConfigOption) => a.name.localeCompare(b.name, 'en'))
}

export async function getTmdbCountries(): Promise<TmdbConfigOption[]> {
  const result = await tmdb('/configuration/countries')
  return (Array.isArray(result) ? result : [])
    .map((entry: any) => ({ code: entry.iso_3166_1 || '', name: entry.english_name || entry.native_name || '' }))
    .filter((entry: TmdbConfigOption) => entry.code && entry.name)
    .filter((entry: TmdbConfigOption, index: number, all: TmdbConfigOption[]) => all.findIndex(other => other.code === entry.code) === index)
    .sort((a: TmdbConfigOption, b: TmdbConfigOption) => a.name.localeCompare(b.name, 'en'))
}

export async function getLatestReleases() {
  const today =
    new Date()
      .toISOString()
      .split('T')[0]

  const [movies, shows] =
    await Promise.all([
      tmdb(
        `/discover/movie?primary_release_date.gte=${today}&primary_release_date.lte=${today}`
      ),

      tmdb(
        `/discover/tv?first_air_date.gte=${today}&first_air_date.lte=${today}`
      )
    ])

  return [
    ...movies.results.map((x: any) => ({
      ...mapItem(x, 'movie'),
      type: 'movie'
    })),

    ...shows.results.map((x: any) => ({
      ...mapItem(x, 'tv'),
      type: 'tv'
    }))
  ]
}
