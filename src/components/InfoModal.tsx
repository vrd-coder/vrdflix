import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Check,
  ChevronDown,
  Download,
  ListVideo,
  Play,
  Plus,
  Search,
  ArrowDownAZ,
  ArrowUpAZ,
  Star,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { getFullDetails, getSeasonDetails, getTrailerKey } from '../lib/tmdb'
import { getAnimeDetails, isAnimeSeries } from '../lib/anime'
import { toggleWatchlist, isInWatchlist } from '../lib/storage'
import type { TmdbEpisode, TmdbItem } from '../lib/tmdb'
import PosterImage from './PosterImage'
import ReleaseTimer from './ReleaseTimer'

interface Props { id: number; type: 'movie' | 'tv'; onClose: () => void }

const cleanMeta = (meta?: string) =>
  meta?.replace('★ ', '').replace('â˜… ', '').replace('Ã¢Ëœâ€¦ ', '') || ''

export default function InfoModal({ id, type, onClose }: Props) {
  const [item, setItem] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [inList, setInList] = useState(false)
  const [listBusy, setListBusy] = useState(false)
  const [listMessage, setListMessage] = useState('')
  const [muted, setMuted] = useState(true)
  const [selectedSeason, setSelectedSeason] = useState(1)
  const [episodes, setEpisodes] = useState<TmdbEpisode[]>([])
  const [episodeSearch, setEpisodeSearch] = useState('')
  const [sortAsc, setSortAsc] = useState(true)
  const [hoveredSimilarId, setHoveredSimilarId] = useState<number | null>(null)
  const [similarTrailers, setSimilarTrailers] = useState<Record<string, string>>({})
  const [trailerUnavailable, setTrailerUnavailable] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const scrollRef = useRef<HTMLDivElement>(null)
  const episodesRef = useRef<HTMLDivElement>(null)
  const similarRef = useRef<HTMLDivElement>(null)
  const trailerFrameRef = useRef<HTMLIFrameElement>(null)
  const listToastTimer = useRef<number | null>(null)

  const announceListChange = (message: string) => {
    setListMessage(message)
    if (listToastTimer.current !== null) window.clearTimeout(listToastTimer.current)
    listToastTimer.current = window.setTimeout(() => setListMessage(''), 2600)
  }

  useEffect(() => {
    setLoading(true)
    setEpisodes([])
    setEpisodeSearch('')
    setTrailerUnavailable(false)
    getFullDetails(id, type).then(async d => {
      let details = d

      if (type === 'tv' && isAnimeSeries(d)) {
        const animeDetails =
          await getAnimeDetails(d.title)

        if (animeDetails) {
          details = {
            ...d,
            title: animeDetails.title || d.title,
            poster: animeDetails.poster || d.poster,
            backdrop: animeDetails.backdrop || d.backdrop,
            overview: animeDetails.overview || d.overview,
            year: animeDetails.year || d.year,
            meta: animeDetails.meta || d.meta,
            nextAirAt: animeDetails.nextAiringAt ? animeDetails.nextAiringAt * 1000 : d.nextAirAt,
            castPeople: animeDetails.castPeople?.length
              ? animeDetails.castPeople
              : d.castPeople,
            seasons: animeDetails.seasons
              .filter(season => {
                return (
                  animeDetails.seasons.length === 1 ||
                  season.showSeasonSelector
                )
              })
              .map(season => ({
              season: season.season,
              name: season.title || `Season ${season.season}`,
              episodes: season.episodes,
              showSeasonSelector: season.showSeasonSelector
            }))
          }
        }
      }

      setItem(details)
      setInList(isInWatchlist(details.id, details.mediaType))
      const firstSeason = details.seasons?.[0]?.season || 1
      setSelectedSeason(firstSeason)
      setLoading(false)
      scrollRef.current?.scrollTo({ top: 0 })
    }).catch(() => setLoading(false))
  }, [id, type])

  useEffect(() => {
    if (!item?.trailerKey) return

    setTrailerUnavailable(false)
    const handleYoutubeMessage = (event: MessageEvent) => {
      if (!String(event.origin).includes('youtube')) return

      try {
        const data =
          typeof event.data === 'string'
            ? JSON.parse(event.data)
            : event.data

        if (data?.event === 'onError') {
          setTrailerUnavailable(true)
        }
      } catch {}
    }

    window.addEventListener('message', handleYoutubeMessage)

    return () => {
      window.removeEventListener('message', handleYoutubeMessage)
    }
  }, [item?.trailerKey])

  useEffect(() => {
    if (type !== 'tv' || !item?.seasons?.length) return
    getSeasonDetails(id, selectedSeason)
      .then(list => {
        if (list.length) {
          setEpisodes(list)
          return
        }

        const season =
          item.seasons.find(
            (s: any) =>
              Number(s.season) ===
              selectedSeason
          )

        setEpisodes(
          Array.from(
            {
              length: Number(season?.episodes) || 0
            },
            (_, idx) => ({
              id: selectedSeason * 1000 + idx + 1,
              episode: idx + 1,
              title: `Episode ${idx + 1}`,
              overview: '',
              still: ''
            })
          )
        )
      })
      .catch(() => setEpisodes([]))
  }, [id, item, selectedSeason, type])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
      if (listToastTimer.current !== null) window.clearTimeout(listToastTimer.current)
    }
  }, [])

  const filteredEpisodes = useMemo(() => {
    const q = episodeSearch.trim().toLowerCase()
    const filtered = q
      ? episodes.filter(e =>
        e.title.toLowerCase().includes(q) ||
        e.overview.toLowerCase().includes(q) ||
        String(e.episode).includes(q)
      )
      : episodes

    return [...filtered].sort((a, b) => sortAsc ? a.episode - b.episode : b.episode - a.episode)
  }, [episodeSearch, episodes, sortAsc])

  const handlePlay = () => {
    onClose()
    if (type === 'movie') navigate(`/watch/movie/${id}`)
    else navigate(`/watch/tv/${id}/${selectedSeason}/1`)
  }

  const handleEpisodePlay = (episode: number) => {
    onClose()
    navigate(`/watch/tv/${id}/${selectedSeason}/${episode}`)
  }

  const handleDownload = () => {
    const url = `https://nxsha.space/dl/movie/${id}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleEpisodeDownload = (episode: number) => {
    window.open(
      `https://nxsha.space/dl/tv/${id}/${selectedSeason}/${episode}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  const handleToggleList = async () => {
    if (!item || listBusy) return
    const adding = !inList
    setInList(adding)
    setListBusy(true)
    announceListChange(adding ? 'Added to your watchlist' : 'Removed from your watchlist')
    try {
      const added = await toggleWatchlist(item)
      setInList(added)
      if (added !== adding) announceListChange(added ? 'Added to your watchlist' : 'Removed from your watchlist')
    } catch (err) {
      console.error('Could not sync the watchlist:', err)
      announceListChange(adding ? 'Added on this device, but account sync failed' : 'Removed on this device, but account sync failed')
    } finally {
      setListBusy(false)
    }
  }

  const handleToggleMute = () => {
    const nextMuted = !muted
    setMuted(nextMuted)
    trailerFrameRef.current?.contentWindow?.postMessage(
      JSON.stringify({
        event: 'command',
        func: nextMuted ? 'mute' : 'unMute',
        args: [],
      }),
      '*'
    )
  }

  const connectTrailerFrame = () => {
    const frame = trailerFrameRef.current?.contentWindow
    if (!frame) return

    frame.postMessage(
      JSON.stringify({
        event: 'listening',
      }),
      '*'
    )

    frame.postMessage(
      JSON.stringify({
        event: 'command',
        func: muted ? 'mute' : 'unMute',
        args: [],
      }),
      '*'
    )

    frame.postMessage(
      JSON.stringify({
        event: 'command',
        func: 'playVideo',
        args: [],
      }),
      '*'
    )
  }


  const handleSimilarHover = (similar: TmdbItem) => {
    setHoveredSimilarId(similar.id)
    const cacheKey = `${similar.mediaType}-${similar.id}`
    if (similarTrailers[cacheKey] !== undefined) return
    getTrailerKey(similar.id, similar.mediaType)
      .then(key => {
        setSimilarTrailers(prev => ({ ...prev, [cacheKey]: key }))
      })
      .catch(() => {
        setSimilarTrailers(prev => ({ ...prev, [cacheKey]: '' }))
      })
  }

  const handleSimilarClick = (similar: TmdbItem) => {
    const isTouchPreview = window.matchMedia('(hover: none)').matches
    if (isTouchPreview && hoveredSimilarId !== similar.id) {
      handleSimilarHover(similar)
      return
    }
    const params = new URLSearchParams(location.search)
    params.set('info', `${similar.mediaType}:${similar.id}`)
    navigate({ pathname: location.pathname, search: `?${params.toString()}` })
  }

  const renderSimilarCards = (items: TmdbItem[]) => (
    <div className="similar-grid">
      {items.slice(0, 12).map((s: TmdbItem) => (
        <button
          key={`${s.mediaType}-${s.id}`}
          onClick={() => handleSimilarClick(s)}
          onMouseEnter={() => handleSimilarHover(s)}
          onMouseLeave={() => setHoveredSimilarId(null)}
          onTouchStart={() => handleSimilarHover(s)}
          className="similar-card"
        >
          <div className="similar-media">
            {hoveredSimilarId === s.id && similarTrailers[`${s.mediaType}-${s.id}`] ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${similarTrailers[`${s.mediaType}-${s.id}`]}?autoplay=1&mute=1&start=5&controls=0&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=${similarTrailers[`${s.mediaType}-${s.id}`]}&iv_load_policy=3&disablekb=1&fs=0&vq=hd720`}
                title={`${s.title} trailer preview`}
                allow="autoplay; encrypted-media; picture-in-picture"
              />
            ) : (
              <PosterImage src={s.backdrop || s.poster} alt={s.title} />
            )}
          </div>
          <h3>{s.title}</h3>
          <p><Star size={12} fill="currentColor" /> {cleanMeta(s.meta) || 'NR'} - {s.year || '----'} - {s.mediaType === 'movie' ? 'Movie' : 'TV'}</p>
        </button>
      ))}
    </div>
  )

  return (
    <div className="info-modal-shell" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={scrollRef} className="info-modal fade-up">
        <button onClick={onClose} className="info-icon-btn info-close-btn" aria-label="Close">
          <X size={21} />
        </button>

        {!loading && item?.trailerKey && !trailerUnavailable && (
          <button
            onClick={handleToggleMute}
            className="info-icon-btn info-volume-btn"
            aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
          >
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </button>
        )}

        {loading ? (
          <div className="info-loading">
            <div className="shimmer info-loading-hero" />
            <div className="info-loading-body">
              <div className="shimmer" style={{ height: 46, width: 300, borderRadius: 6 }} />
              <div className="shimmer" style={{ height: 16, width: '70%', borderRadius: 4 }} />
              <div className="shimmer" style={{ height: 16, width: '55%', borderRadius: 4 }} />
            </div>
          </div>
        ) : item && (
          <>
            <section className="info-hero">
              {item.trailerKey && !trailerUnavailable ? (
                <div className="info-trailer-frame-wrap">
                  <iframe
                    ref={trailerFrameRef}
                    key={item.trailerKey}
                    src={`https://www.youtube-nocookie.com/embed/${item.trailerKey}?autoplay=1&mute=1&start=5&controls=0&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=${item.trailerKey}&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&vq=hd1080`}
                    title={`${item.title} trailer`}
                    className="info-trailer-frame"
                    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                    onError={() => setTrailerUnavailable(true)}
                    onLoad={connectTrailerFrame}
                  />
                </div>
              ) : (
                <img src={item.backdrop || item.poster} alt={item.title} className="info-hero-image" />
              )}

              <div className="info-hero-shade" />
              <div className="info-hero-bottom-shade" />

              <div className="info-hero-content">
                {item.logo ? (
                  <img src={item.logo} alt={item.title} className="info-title-logo" />
                ) : (
                  <h1>{item.title}</h1>
                )}

                <div className="info-meta-row">
                  {item.meta && <span className="info-score"><Star size={14} fill="currentColor" /> {cleanMeta(item.meta)}</span>}
                  {item.year > 0 && <span>{item.year}</span>}
                  {item.rating && <span>{item.rating}</span>}
                  {item.genres?.slice(0, 3).map((g: string) => <span key={g}>{g}</span>)}
                  {type === 'tv' && item.seasons?.length > 1 && <span>{item.seasons.length} Season{item.seasons.length !== 1 ? 's' : ''}</span>}
                </div>

                <ReleaseTimer title={item.title} releaseDate={item.releaseDate} nextAirAt={item.nextAirAt} poster={item.poster} />

                <p className="info-overview">{item.overview}</p>

                <div className="info-actions">
                  <button onClick={handlePlay} className="info-play-btn">
                    <Play size={18} fill="currentColor" /> Play
                  </button>

                  <button
                    onClick={handleToggleList}
                    className="info-round-btn"
                    aria-label={inList ? 'Remove from list' : 'Add to list'}
                    aria-busy={listBusy}
                    disabled={listBusy}
                  >
                    {inList ? <Check size={18} color="#4ade80" /> : <Plus size={20} />}
                  </button>

                  {type === 'tv' && episodes.length > 0 && (
                    <button
                      onClick={() => episodesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className="info-pill-btn"
                    >
                      <ListVideo size={16} /> Episodes
                    </button>
                  )}

                  {type === 'movie' && (
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="info-pill-btn"
                      aria-label="Download"
                      title="Open the download player"
                    >
                      <Download size={16} /> Download
                    </button>
                  )}

                  {(item.universe?.length > 0 || item.recommended?.length > 0) && (
                    <button
                      onClick={() => similarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className="info-pill-btn"
                    >
                      <ChevronDown size={17} /> Similars
                    </button>
                  )}
                </div>

                {listMessage && <div className="info-list-toast" role="status" aria-live="polite"><Check size={16} /> {listMessage}</div>}

                <div className="info-side-meta">
                  {item.cast?.length > 0 && <p><span>Cast: </span>{item.cast.slice(0, 4).join(', ')}</p>}
                  {item.director && <p><span>Director: </span>{item.director}</p>}
                  {item.genres?.length > 0 && <p><span>Genres: </span>{item.genres.join(', ')}</p>}
                </div>
              </div>
            </section>

            {type === 'tv' && item.seasons?.length > 0 && (
              <section ref={episodesRef} className="info-section info-episodes-section">
                <h2>Episodes</h2>

                <div className="episode-toolbar">
                  {item.seasons.length > 1 && (
                    <select value={selectedSeason} onChange={e => setSelectedSeason(Number(e.target.value))}>
                      {item.seasons.map((s: any) => (
                        <option key={s.season} value={s.season}>{s.name || `Season ${s.season}`}</option>
                      ))}
                    </select>
                  )}

                  <label className="episode-search">
                    <Search size={16} />
                    <input
                      value={episodeSearch}
                      onChange={e => setEpisodeSearch(e.target.value)}
                      placeholder="Search episode..."
                    />
                  </label>

                  <button
                    onClick={() => setSortAsc(v => !v)}
                    className="episode-sort-btn"
                    aria-label={sortAsc ? 'Sort descending' : 'Sort ascending'}
                  >
                    {sortAsc ? <ArrowDownAZ size={17} /> : <ArrowUpAZ size={17} />}
                  </button>
                </div>

                <div className="episode-list">
                  {filteredEpisodes.map(ep => (
                    <div key={ep.id} className="episode-card">
                      <button type="button" onClick={() => handleEpisodePlay(ep.episode)} className="episode-play-button">
                        <div className="episode-thumb">
                          {ep.still ? <img src={ep.still} alt={ep.title} /> : <div />}
                          <span>{ep.episode}</span>
                        </div>
                        <div className="episode-copy">
                          <h3>{ep.title}</h3>
                          {ep.runtime && <p>{ep.runtime} min</p>}
                          <p>{ep.overview || 'No description available.'}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="episode-download-btn"
                        onClick={() => handleEpisodeDownload(ep.episode)}
                        aria-label={`Download season ${selectedSeason}, episode ${ep.episode}`}
                        title={`Download episode ${ep.episode}`}
                      >
                        <Download size={18} />
                        <span>Download</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {item.castPeople?.length > 0 && (
              <section className="info-section">
                <h2>Actors</h2>
                <div className="actor-grid">
                  {item.castPeople.map((actor: any) => (
                    <button
                      key={`${actor.id}-${actor.character}`}
                      type="button"
                      onClick={() => navigate(`/person/${actor.id}`)}
                      className="actor-card"
                      aria-label={`View ${actor.name}'s filmography`}
                    >
                      {actor.photo ? (
                        <img src={actor.photo} alt={actor.name} />
                      ) : (
                        <div className="actor-fallback"><User size={28} /></div>
                      )}
                      <div>
                        <h3>{actor.name}</h3>
                        {actor.character && <p>{actor.character}</p>}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {(item.universe?.length > 0 || item.recommended?.length > 0) && (
              <section ref={similarRef} className="info-section you-may-like" id="you-may-like-section">
                <h2>You may like</h2>
                {!!item.universe?.length && (
                  <div className="recommendation-group recommendation-group-universe">
                    <h3>More from the same universe</h3>
                    {renderSimilarCards(item.universe)}
                  </div>
                )}
                {!!item.recommended?.length && (
                  <div className="recommendation-group recommendation-group-similar">
                    <h3>{item.universe?.length ? 'Because you liked this' : 'Similar stories and genres'}</h3>
                    {renderSimilarCards(item.recommended)}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
