const BASE = import.meta.env.DEV ? 'https://api.themoviedb.org/3' : '/api/tmdb'
export const IMG = (p: string | null, size = 'w500') =>
  p ? `https://image.tmdb.org/t/p/${size}${p}` : ''

async function tmdb(path: string): Promise<any> {
  const sep = path.includes('?') ? '&' : '?'

  const res = await fetch(
    import.meta.env.DEV
      ? `${BASE}${path}${sep}api_key=${import.meta.env.VITE_TMDB_KEY}`
      : `${BASE}?path=${encodeURIComponent(path)}`
  )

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
  rating: string
  meta: string
  mediaType: 'movie' | 'tv'
  overview: string
  originalLanguage?: string
  originCountry?: string[]
  newEpisode?: boolean
  latestEpisodeDate?: string
  genres?: string[]
  runtime?: number
  cast?: string[]
  director?: string
  trailerKey?: string
  similar?: TmdbItem[]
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

export interface TmdbEpisode {
  id: number
  episode: number
  title: string
  overview: string
  runtime?: number
  still: string
}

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
  return {
    id: r.id, title,
    logo: pickLogo(r.images),
    poster: IMG(r.poster_path),
    backdrop: IMG(r.backdrop_path, 'original'),
    year: date ? Number(date.slice(0, 4)) : 0,
    releaseDate: date,
    rating: r.adult ? 'R' : mediaType === 'tv' ? 'TV-14' : 'PG-13',
    meta: r.vote_average ? `★ ${r.vote_average.toFixed(1)}` : '',
    mediaType, overview: r.overview || '',
    originalLanguage: r.original_language,
    originCountry: r.origin_country || r.production_countries?.map((c: any) => c.iso_3166_1) || [],
    latestEpisodeDate,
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

export async function getHomeCatalog() {
  const [trending, popularMovies, popularTv, topRated, anime, animeFallback,
    action, comedy, drama, horror, scifi, topTv, topRatedTv] = await Promise.all([
    tmdb('/trending/all/week'),
    tmdb('/movie/popular'),
    tmdb('/tv/popular'),
    tmdb('/movie/top_rated'),
    tmdb('/trending/tv/week'),
    tmdb('/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=28&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=35&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=18&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=27&sort_by=popularity.desc'),
    tmdb('/discover/movie?with_genres=878&sort_by=popularity.desc'),
    tmdb('/tv/top_rated'),
    tmdb('/discover/tv?with_genres=18&sort_by=vote_average.desc&vote_count.gte=200'),
  ])
  const f = (arr: any[], type?: 'movie' | 'tv') =>
    arr.filter((r: any) => r.poster_path).map((r: any) => mapItem(r, type))
  const trendingItems = f(trending.results)
  const popularMovieItems = f(popularMovies.results, 'movie')
  const popularTvItems = f(popularTv.results, 'tv')
  const topRatedItems = f(topRated.results, 'movie')
  const trendingAnimeItems = f(
    anime.results.filter((r: any) =>
      r.original_language === 'ja' &&
      (r.genre_ids || []).includes(16)
    ),
    'tv'
  )
  const animeItems =
    trendingAnimeItems.length >= 10
      ? trendingAnimeItems
      : [
          ...trendingAnimeItems,
          ...f(animeFallback.results, 'tv').filter(
            item => !trendingAnimeItems.some(existing => existing.id === item.id)
          ),
        ]
  const actionItems = f(action.results, 'movie')
  const comedyItems = f(comedy.results, 'movie')
  const dramaItems = f(drama.results, 'movie')
  const horrorItems = f(horror.results, 'movie')
  const scifiItems = f(scifi.results, 'movie')
  const topTvItems = f(topTv.results, 'tv')
  const topRatedTvItems = f(topRatedTv.results, 'tv')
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
  const [
    enrichedTrending,
    enrichedPopularTv,
    enrichedAnime,
    enrichedTopTv,
    enrichedTopRatedTv,
  ] = await Promise.all([
    enrichTvBadges([...heroTrending, ...trendingItems.slice(5)]),
    enrichTvBadges(popularTvItems),
    enrichTvBadges(animeItems),
    enrichTvBadges(topTvItems),
    enrichTvBadges(topRatedTvItems),
  ])

  return {
    trending: enrichedTrending,
    popularMovies: popularMovieItems,
    popularTv: enrichedPopularTv,
    topRated: topRatedItems,
    anime: enrichedAnime,
    action: actionItems,
    comedy: comedyItems,
    drama: dramaItems,
    horror: horrorItems,
    scifi: scifiItems,
    topTv: enrichedTopTv,
    topRatedTv: enrichedTopRatedTv,
  }
}

export async function getFullDetails(id: number, type: 'movie' | 'tv'): Promise<TmdbItem & { seasons?: any[] }> {
  const append = 'credits,videos,similar,images'
  const r = await tmdb(`/${type}/${id}?append_to_response=${append}&include_image_language=en,null`)
  const item = mapItem({ ...r, media_type: type }, type)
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

export async function getTrailerKey(id: number, type: 'movie' | 'tv'): Promise<string> {
  const r = await tmdb(`/${type}/${id}/videos`)
  return r.results?.find((v: any) => v.type === 'Trailer' && v.site === 'YouTube')?.key || ''
}

export async function searchTmdb(query: string): Promise<TmdbItem[]> {
  if (!query.trim()) return []
  const data = await tmdb(`/search/multi?query=${encodeURIComponent(query)}&page=1`)
  return data.results
    .filter((r: any) => r.poster_path && (r.media_type === 'movie' || r.media_type === 'tv'))
    .map((r: any) => mapItem(r))
    .slice(0, 20)
}

export async function getGenreCatalog(genreId: number, type: 'movie' | 'tv', pages = 3): Promise<TmdbItem[]> {
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      tmdb(`/discover/${type}?with_genres=${genreId}&sort_by=popularity.desc&page=${i + 1}`)
    )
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
