import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, CalendarDays, Check, ChevronDown, Clock3, Copy, LayoutGrid, PictureInPicture2, Play, Plus, RefreshCw, Share2, Trophy, X } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SportsChat from '../components/SportsChat'
import AuthModal from '../components/AuthModal'
import { useLocation, useNavigate } from 'react-router-dom'

interface StreamSource {
  id: number
  name: string
  tag?: string
  source_tag?: string
  uri_name?: string
  locale?: string
  iframe?: string
}

interface SportStream extends StreamSource {
  poster?: string
  starts_at?: number
  ends_at?: number
  always_live?: number
  category_name?: string
  allowpaststreams?: number
  substreams?: StreamSource[]
}

interface SportCategory {
  category: string
  id: number
  always_live?: number
  streams: SportStream[]
}

interface StreamsResponse {
  success: boolean
  timestamp?: number
  streams: SportCategory[]
}

function getEmbedUrl(value?: string) {
  if (!value) return null

  let src = value.trim()
  if (src.startsWith('<')) {
    const template = document.createElement('template')
    template.innerHTML = src
    src = template.content.querySelector('iframe')?.getAttribute('src') || ''
  }

  try {
    const url = new URL(src, window.location.href)
    return url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}

function getAvailableSources(stream: SportStream, category: string) {
  return [stream, ...(stream.substreams || [])].flatMap(source => {
    const src = getEmbedUrl(source.iframe)
    return src ? [{ stream, source, src, category }] : []
  })
}

function getStreamStatus(stream: SportStream, now: number) {
  if (stream.always_live === 1) return 'LIVE'
  if (stream.starts_at && stream.starts_at <= now && (!stream.ends_at || stream.ends_at >= now)) return 'LIVE'
  if (stream.starts_at && stream.starts_at > now) return 'UPCOMING'
  return stream.allowpaststreams === 1 ? 'REPLAY' : 'ENDED'
}

function formatEventTime(timestamp?: number) {
  if (!timestamp) return 'Schedule unavailable'
  return new Date(timestamp * 1000).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatSourceLocale(locale?: string) {
  if (!locale) return ''
  return ['en', 'en-us'].includes(locale.toLowerCase()) ? '🇺🇸' : locale
}

function getLivePath(stream: SportStream) {
  const uriName = stream.uri_name?.trim().replace(/^\/+|\/+$/g, '').replace(/^live\//i, '')
  const segments = uriName?.split('/').filter(Boolean)
  return `/live/${segments?.length ? segments.map(encodeURIComponent).join('/') : `event/${stream.id}`}`
}

function getRouteUriName(pathname: string) {
  return pathname
    .replace(/^\/live\/?/i, '')
    .replace(/\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map(segment => decodeURIComponent(segment))
    .join('/')
    .toLowerCase()
}

export default function SportsPage() {
  type PlayableStream = { stream: SportStream; source: StreamSource; src: string; category: string }
  const location = useLocation()
  const navigate = useNavigate()
  const [categories, setCategories] = useState<SportCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [selectedStream, setSelectedStream] = useState<PlayableStream | null>(null)
  const [changeStreamOpen, setChangeStreamOpen] = useState(false)
  const [multiview, setMultiview] = useState(false)
  const [multiviewStreams, setMultiviewStreams] = useState<PlayableStream[]>([])
  const [multiviewNotice, setMultiviewNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [showAuth, setShowAuth] = useState(false)
  const [authVersion, setAuthVersion] = useState(0)
  const [shareCopied, setShareCopied] = useState(false)
  const [sharePosterFile, setSharePosterFile] = useState<File | null>(null)
  const [pipNotice, setPipNotice] = useState('')
  const [pipWindow, setPipWindow] = useState<Window | null>(null)
  const pipWindowRef = useRef<Window | null>(null)
  const playerSectionRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const routeUri = getRouteUriName(location.pathname)
    if (!routeUri) {
      setSelectedStream(null)
      return
    }
    if (loading) return

    const matchedStream = categories
      .flatMap(category => category.streams.map(stream => ({ stream, category: category.category })))
      .find(({ stream }) => {
        const uriName = stream.uri_name?.replace(/^\/+|\/+$/g, '').replace(/^live\//i, '').toLowerCase()
        return uriName === routeUri
          || (!uriName && routeUri === `event/${stream.id}`)
      })

    if (!matchedStream) {
      setSelectedStream(null)
      return
    }

    const options = getAvailableSources(matchedStream.stream, matchedStream.category)
    const sourceId = new URLSearchParams(location.search).get('source')
    const chosen = options.find(option => String(option.source.id) === sourceId) || options[0]
    setSelectedStream(chosen || null)
    setMultiview(false)
  }, [categories, loading, location.pathname, location.search])

  useEffect(() => {
    let active = true
    setSharePosterFile(null)
    const poster = selectedStream?.stream.poster
    if (!poster) return
    const controller = new AbortController()
    fetch(poster, { mode: 'cors', signal: controller.signal })
      .then(response => response.ok ? response.blob() : null)
      .then(image => {
        if (!active || !image?.type.startsWith('image/')) return
        const extension = image.type.split('/')[1]?.split('+')[0] || 'jpg'
        setSharePosterFile(new File([image], 'match-poster.' + extension, { type: image.type }))
      })
      .catch(() => {})
    return () => { active = false; controller.abort() }
  }, [selectedStream?.stream.id, selectedStream?.stream.poster])

  useEffect(() => () => pipWindowRef.current?.close(), [])
  useEffect(() => {
    if (!selectedStream || multiview) return
    const frame = window.requestAnimationFrame(() => {
      playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [selectedStream?.stream.id, selectedStream?.source.id, multiview])

  useEffect(() => {
    if (!selectedStream) {
      pipWindowRef.current?.close()
      pipWindowRef.current = null
      setPipWindow(null)
    }
  }, [selectedStream])

  useEffect(() => {
    let active = true

    const loadStreams = async () => {
      try {
        const response = await fetch('https://api.ppv.st/api/streams')
        if (!response.ok) throw new Error(`Request failed (${response.status})`)
        const data = await response.json() as StreamsResponse
        if (!data.success || !Array.isArray(data.streams)) throw new Error('The streams feed returned an unexpected response.')
        if (active) {
          setCategories(data.streams.filter(category => Array.isArray(category.streams)))
          setError('')
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load sports streams.')
      } finally {
        if (active) setLoading(false)
      }
    }

    setLoading(true)
    loadStreams()
    const interval = window.setInterval(loadStreams, 60_000)

    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [refreshKey])

  useEffect(() => {
    if (!changeStreamOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setChangeStreamOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [changeStreamOpen])

  const visibleCategories = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return categories

    return categories
      .map(category => ({
        ...category,
        streams: category.streams.filter(stream =>
          `${stream.name} ${stream.tag || ''} ${category.category}`.toLowerCase().includes(normalizedQuery)
        ),
      }))
      .filter(category => category.streams.length > 0)
  }, [categories, query])

  const playableStreams = useMemo(() => categories.flatMap(category =>
    category.streams.flatMap(stream => getAvailableSources(stream, category.category))
  ), [categories])

  const selectedServerOptions = useMemo(() => {
    if (!selectedStream) return []
    return playableStreams.filter(option => option.stream.id === selectedStream.stream.id)
  }, [playableStreams, selectedStream])

  const totalStreams = categories.reduce((total, category) => total + category.streams.length, 0)
  const now = Math.floor(Date.now() / 1000)

  const selectStream = (stream: PlayableStream) => {
    setSelectedStream(stream)
    setChangeStreamOpen(false)
    setMultiview(false)
    const path = getLivePath(stream.stream)
    const search = `?source=${encodeURIComponent(stream.source.id)}`
    navigate(`${path}${search}`, { replace: location.pathname === path })
  }

  const copyStreamLink = async () => {
    if (!selectedStream) return
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareCopied(true)
      window.setTimeout(() => setShareCopied(false), 2600)
    } catch {
      setMultiviewNotice('Could not copy the link. Copy it from the address bar instead.')
    }
  }

  const shareStream = async () => {
    if (!selectedStream) return
    const url = window.location.href
    const title = selectedStream.stream.name
    const shareData: ShareData = { title, text: `Watch ${title} on VRDFLIX`, url }

    if (!navigator.share) {
      await copyStreamLink()
      return
    }

    try {
      if (sharePosterFile && navigator.canShare?.({ files: [sharePosterFile] })) {
        await navigator.share({ ...shareData, files: [sharePosterFile] })
      } else {
        await navigator.share(shareData)
      }
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'AbortError') return
      try {
        await navigator.share(shareData)
      } catch (shareError) {
        if (shareError instanceof Error && shareError.name === 'AbortError') return
        await copyStreamLink()
      }
    }
  }

  const openPictureInPicture = async () => {
    const documentPip = (window as Window & { documentPictureInPicture?: { requestWindow: (options: { width: number; height: number }) => Promise<Window> } }).documentPictureInPicture

    if (documentPip?.requestWindow) {
      try {
        const nextPipWindow = await documentPip.requestWindow({ width: 480, height: 270 })
        nextPipWindow.document.body.style.cssText = 'margin:0;width:100%;height:100%;overflow:hidden;background:#000'
        nextPipWindow.document.documentElement.style.cssText = 'width:100%;height:100%;overflow:hidden;background:#000'
        pipWindowRef.current = nextPipWindow
        setPipWindow(nextPipWindow)
        nextPipWindow.addEventListener('pagehide', () => {
          pipWindowRef.current = null
          setPipWindow(null)
        }, { once: true })
        setPipNotice('')
        return
      } catch {
        // Fall through to the player-provided PiP controls on unsupported browsers.
      }
    }

    setPipNotice('Use the PiP icon inside the video controls. This stream player controls PiP on this device.')
    window.setTimeout(() => setPipNotice(''), 6000)
  }

  const toggleMultiviewStream = (stream: PlayableStream) => {
    const existing = multiviewStreams.some(item => item.stream.id === stream.stream.id)
    if (existing) {
      setMultiviewStreams(current => current.filter(item => item.stream.id !== stream.stream.id))
      setMultiviewNotice('')
      return
    }
    if (multiviewStreams.length >= 4) {
      setMultiviewNotice('Multiview supports up to four streams at once.')
      return
    }
    setMultiviewNotice('')
    setMultiviewStreams(current => current.some(item => item.stream.id === stream.stream.id) ? current : [...current, stream])
  }

  return (
    <div className="sports-page">
      <Navbar onAuthClick={() => setShowAuth(true)} authVersion={authVersion} />

      <main className="sports-main">
        <header className="sports-header">
          <div>
            <div className="sports-kicker"><Trophy size={15} /> LIVE SPORTS</div>
            <h1>Sports</h1>
            <p>Live events, upcoming matches, and replays in one place.</p>
          </div>
          <div className="sports-header-actions">
            <button
              className={`sports-mode-button ${multiview ? '' : 'is-active'}`}
              type="button"
              onClick={() => { setMultiview(false); setMultiviewNotice('') }}
            >Browse</button>
            <button
              className={`sports-mode-button ${multiview ? 'is-active' : ''}`}
              type="button"
              onClick={() => { setMultiview(true); setMultiviewNotice('') }}
            ><LayoutGrid size={16} /> Multiview{multiviewStreams.length ? ` (${multiviewStreams.length}/4)` : ''}</button>
            <button
              className="sports-refresh"
              type="button"
              onClick={() => setRefreshKey(value => value + 1)}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'is-spinning' : ''} />
              Refresh
            </button>
          </div>
        </header>

        {categories.length > 0 && (
          <nav className="sports-jump" aria-label="Jump to sports category">
            <h2>Jump to category</h2>
            <div className="sports-jump-list">
              {categories.map(category => (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => document.getElementById(`sports-category-${category.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                >
                  {category.category}
                </button>
              ))}
            </div>
          </nav>
        )}

        {multiview && (
          <section className="sports-multiview">
            <div className="sports-multiview-heading">
              <div><span>MULTIVIEW</span><h2>Watch multiple events</h2><p>Add up to four streams from the event list below.</p></div>
              <span className="sports-multiview-count">{multiviewStreams.length}/4 selected</span>
            </div>
            {multiviewNotice && <p className="sports-multiview-notice">{multiviewNotice}</p>}
            {multiviewStreams.length ? (
              <div className={`sports-multiview-grid count-${multiviewStreams.length}`}>
                {multiviewStreams.map(({ stream, source, src, category }) => (
                  <article className="sports-multiview-tile" key={stream.id}>
                    <div className="sports-multiview-tile-heading"><strong>{stream.name} · {source.source_tag || source.tag || 'Source'}</strong><button type="button" onClick={() => toggleMultiviewStream({ stream, source, src, category })} aria-label={`Remove ${stream.name}`}><X size={17} /></button></div>
                    <div className="sports-player-frame"><iframe src={src} title={stream.name} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="sports-multiview-empty"><LayoutGrid size={26} /><span>No streams selected yet.</span><span>Choose “Add to Multiview” on an event below.</span></div>
            )}
          </section>
        )}

        {!multiview && selectedStream && (
          <section ref={playerSectionRef} className="sports-player" aria-label={`Watching ${selectedStream.stream.name}`}>
            <div className="sports-player-heading">
              <div><span>NOW PLAYING</span><strong>{selectedStream.stream.name}</strong></div>
              <div className="sports-player-actions">
                <button className="sports-share-button" type="button" onClick={shareStream} aria-label="Share this match and its poster">
                  <Share2 size={16} />Share
                </button>
                <button className="sports-pip-button" type="button" onClick={openPictureInPicture} aria-label="Picture in picture">
                  <PictureInPicture2 size={16} />PiP
                </button>
                <button className="sports-copy-link-button" type="button" onClick={copyStreamLink} aria-label="Copy match link">
                  {shareCopied ? <Check size={16} /> : <Copy size={16} />}{shareCopied ? 'Link copied' : 'Copy link'}
                </button>
                <button className="sports-change-stream" type="button" onClick={() => setChangeStreamOpen(true)}>Change Stream ({selectedStream.source.source_tag || selectedStream.source.tag || 'Source'}) <ChevronDown size={16} /></button>
                <button type="button" onClick={() => { setSelectedStream(null); navigate('/sports') }} aria-label="Close sports player"><X size={20} /></button>
              </div>
            </div>
            <div className="sports-player-content">
              <div className="sports-player-frame">
                {pipWindow ? <div className="sports-pip-placeholder"><PictureInPicture2 size={21} />Playing in picture-in-picture</div> : (
                  <iframe
                    src={selectedStream.src}
                    title={selectedStream.stream.name}
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                  />
                )}
              </div>
              {pipWindow && createPortal(
                <iframe
                  src={selectedStream.src}
                  title={selectedStream.stream.name}
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="sports-pip-frame"
                />,
                pipWindow.document.body,
              )}
              <SportsChat
                roomId={`sports-${selectedStream.stream.id}`}
                eventName={selectedStream.stream.name}
                onSignIn={() => setShowAuth(true)}
              />
            </div>
            {pipNotice && <p className="sports-pip-notice" role="status">{pipNotice}</p>}
          </section>
        )}

        <label className="sports-search">
          <span>Find a game or category</span>
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search sports and events" />
        </label>

        {error && (
          <div className="sports-state sports-error">
            <AlertCircle size={22} />
            <div><strong>Couldn’t load sports</strong><p>{error}. Check your connection and try again.</p></div>
            <button type="button" onClick={() => setRefreshKey(value => value + 1)}>Try again</button>
          </div>
        )}

        {loading && categories.length === 0 && !error && (
          <div className="sports-state"><RefreshCw size={20} className="is-spinning" /> Loading events…</div>
        )}

        {!loading && !error && totalStreams === 0 && (
          <div className="sports-state"><Trophy size={22} /> No sports streams are listed right now.</div>
        )}

        {!loading && !error && totalStreams > 0 && visibleCategories.length === 0 && (
          <div className="sports-state">No events match “{query}”.</div>
        )}

        <div className="sports-categories">
          {visibleCategories.map(category => (
            <section className="sports-category" id={`sports-category-${category.id}`} key={category.id}>
              <div className="sports-category-heading">
                <h2>{category.category}</h2>
                <span>{category.streams.length} {category.streams.length === 1 ? 'event' : 'events'}</span>
              </div>
              <div className="sports-grid">
                {category.streams.map(stream => {
                  const status = getStreamStatus(stream, now)
                  const primarySource = getAvailableSources(stream, category.category)[0]

                  return (
                    <article className="sports-card" key={`${category.id}-${stream.id}`}>
                      <div className="sports-poster">
                        {stream.poster ? <img src={stream.poster} alt="" loading="lazy" /> : <Trophy size={32} />}
                        <span className={`sports-status ${status.toLowerCase()}`}>{status}</span>
                      </div>
                      <div className="sports-card-copy">
                        <h3>{stream.name}</h3>
                        {stream.tag && <span className="sports-tag">{stream.tag}</span>}
                        <p>{status === 'LIVE' ? <Clock3 size={14} /> : <CalendarDays size={14} />}{status === 'LIVE' ? 'Live now' : formatEventTime(stream.starts_at)}</p>
                        {primarySource ? (
                          <button
                            type="button"
                            className={multiview && multiviewStreams.some(item => item.stream.id === stream.id) ? 'is-added' : ''}
                            onClick={() => multiview
                              ? toggleMultiviewStream(primarySource)
                              : selectStream(primarySource)}
                          >
                            {multiview
                              ? multiviewStreams.some(item => item.stream.id === stream.id)
                                ? <><Check size={15} /> Added to Multiview</>
                                : <><Plus size={15} /> Add to Multiview</>
                              : <><Play size={15} fill="currentColor" /> Watch stream</>}
                          </button>
                        ) : (
                          <span className="sports-no-player">Player not provided</span>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </main>

      {changeStreamOpen && (
        <div className="sports-switch-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setChangeStreamOpen(false) }}>
          <section className="sports-switch-dialog" role="dialog" aria-modal="true" aria-labelledby="sports-switch-title">
            <div className="sports-switch-heading"><div><span>AVAILABLE SOURCES</span><h2 id="sports-switch-title">Change Stream</h2><p>{selectedStream?.stream.name} · Choose another source for this event</p></div><button type="button" onClick={() => setChangeStreamOpen(false)} aria-label="Close stream picker"><X size={20} /></button></div>
            <div className="sports-switch-list">
              {selectedServerOptions.map((option, index) => (
                <button type="button" className={`sports-switch-option ${selectedStream?.source.id === option.source.id ? 'is-selected' : ''}`} key={`${option.stream.id}-${option.source.id}`} onClick={() => selectStream(option)}>
                  {option.stream.poster ? <img src={option.stream.poster} alt="" loading="lazy" /> : <Trophy size={20} />}
                  <span><strong>{option.source.source_tag || option.source.tag || `Source ${index + 1}`}</strong><small>{formatSourceLocale(option.source.locale) || option.stream.name}</small></span>
                  {selectedStream?.source.id === option.source.id && <Check size={18} />}
                </button>
              ))}
              {selectedServerOptions.length <= 1 && <p className="sports-switch-empty">No alternate sources are listed for this event.</p>}
            </div>
          </section>
        </div>
      )}

      <Footer />
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={() => { setShowAuth(false); setAuthVersion(version => version + 1) }} />}
    </div>
  )
}
