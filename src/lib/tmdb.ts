const BASE = 'https://api.themoviedb.org/3'
export const IMG = (p: string | null, size = 'w500') =>
  p ? `https://image.tmdb.org/t/p/${size}${p}` : ''

async function tmdb(path: string): Promise<any> {
  const key = import.meta.env.VITE_TMDB_KEY as string
  if (!key) throw new Error('Missing VITE_TMDB_KEY — add it in .env or Vercel settings')
  const sep = path.includes('?') ? '&' : '?'
  const res = await fetch(`${BASE}${path}${sep}api_key=${key}`)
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
  rating: string
  meta: string
  mediaType: 'movie' | 'tv'
  overview: string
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

function mapItem(r: any, fallbackType?: 'movie' | 'tv'): TmdbItem {
  const mediaType: 'movie' | 'tv' =
    (r.media_type as any) || fallbackType || (r.title ? 'movie' : 'tv')
  const title = r.title || r.name || 'Untitled'
  const date = r.release_date || r.first_air_date || ''
  return {
    id: r.id, title,
    logo: pickLogo(r.images),
    poster: IMG(r.poster_path),
    backdrop: IMG(r.backdrop_path, 'original'),
    year: date ? Number(date.slice(0, 4)) : 0,
    rating: r.adult ? 'R' : mediaType === 'tv' ? 'TV-14' : 'PG-13',
    meta: r.vote_average ? `★ ${r.vote_average.toFixed(1)}` : '',
    mediaType, overview: r.overview || '',
    genres: r.genres?.map((g: any) => g.name) || [],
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

export async function getHomeCatalog() {
  const [trending, popularMovies, popularTv, topRated, anime,
    action, comedy, drama, horror, scifi, topTv, topRatedTv] = await Promise.all([
    tmdb('/trending/all/week'),
    tmdb('/movie/popular'),
    tmdb('/tv/popular'),
    tmdb('/movie/top_rated'),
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
    popularMovies: f(popularMovies.results, 'movie'),
    popularTv: f(popularTv.results, 'tv'),
    topRated: f(topRated.results, 'movie'),
    anime: f(anime.results, 'tv'),
    action: f(action.results, 'movie'),
    comedy: f(comedy.results, 'movie'),
    drama: f(drama.results, 'movie'),
    horror: f(horror.results, 'movie'),
    scifi: f(scifi.results, 'movie'),
    topTv: f(topTv.results, 'tv'),
    topRatedTv: f(topRatedTv.results, 'tv'),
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
