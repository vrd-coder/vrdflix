import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, LoaderCircle, Maximize, Pause, Play, Radio, RefreshCw, Search, Tv, Volume2, VolumeX } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import '../live-tv.css'

const LIVE_TV_API = 'https://livetgtv.lovable.app/api/public'
const PAGE_SIZE = 60

type Catalog = 'v1' | 'v2' | 'kick'
type LiveChannel = {
  id: string
  name: string
  category: string
  logo?: string
  catalog: Catalog
}

const FEATURED_CHANNELS: LiveChannel[] = [{
  id: 'mufijulgaming',
  name: 'Bigg Boss 20 Live · Watch Party',
  category: 'Kick Watch Party',
  catalog: 'kick',
}]

type ChannelListResponse = { channels?: Array<Record<string, unknown>> }

function normalizeChannels(response: ChannelListResponse, catalog: Catalog): LiveChannel[] {
  if (!Array.isArray(response.channels)) return []
  return response.channels.flatMap(channel => {
    const id = typeof channel.id === 'string' || typeof channel.id === 'number' ? String(channel.id) : ''
    const name = typeof channel.name === 'string' ? channel.name.trim() : ''
    if (!id || !name) return []
    return [{
      id,
      name,
      category: catalog === 'v2' ? '24/7' : typeof channel.category === 'string' && channel.category.trim() ? channel.category.trim() : 'Other',
      logo: typeof channel.logo === 'string' ? channel.logo : undefined,
      catalog,
    }]
  })
}

async function fetchCatalog(path: string, catalog: Catalog, signal: AbortSignal) {
  const response = await fetch(`${LIVE_TV_API}/${path}`, { signal })
  if (!response.ok) throw new Error(`Channel catalog returned ${response.status}`)
  return normalizeChannels(await response.json() as ChannelListResponse, catalog)
}

type Quality = { id: string; label: string }

const scriptLoads = new Map<string, Promise<void>>()
function loadPlayerScript(src: string) {
  const cached = scriptLoads.get(src)
  if (cached) return cached
  const pending = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
    if (existing?.dataset.loaded === 'true') return resolve()
    const script = existing || document.createElement('script')
    const onLoad = () => { script.dataset.loaded = 'true'; resolve() }
    const onError = () => { scriptLoads.delete(src); reject(new Error('The video playback library could not be loaded. Check your connection and try again.')) }
    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', onError, { once: true })
    if (!existing) { script.src = src; script.async = true; document.head.appendChild(script) }
  })
  scriptLoads.set(src, pending)
  return pending
}

function LiveTvPlayer({ channel, onFallbackChange }: { channel: LiveChannel; onFallbackChange: (fallback: boolean) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const engineRef = useRef<any>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.8)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [live, setLive] = useState(false)
  const [qualities, setQualities] = useState<Quality[]>([])
  const [quality, setQuality] = useState('auto')
  const [providerFallback, setProviderFallback] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let cancelled = false
    let hls: any = null
    let shaka: any = null
    setLoading(true); setError(''); setQualities([]); setQuality('auto'); setProviderFallback(false); onFallbackChange(false)

    const start = async () => {
      if (channel.catalog === 'kick') return
      const endpoint = channel.catalog === 'v2' ? `v2/channels/${encodeURIComponent(channel.id)}` : `channels/${encodeURIComponent(channel.id)}`
      const response = await fetch(`${LIVE_TV_API}/${endpoint}`, { cache: 'no-store' })
      if (!response.ok) throw new Error(`Channel source returned ${response.status}. Try reloading in a moment.`)
      const details = await response.json()
      if (cancelled) return

      if (channel.catalog === 'v1') {
        const source = Array.isArray(details.sources) ? details.sources.find((item: unknown) => typeof item === 'string' && item) : null
        if (!source) { setProviderFallback(true); onFallbackChange(true); setLoading(false); return }
        await loadPlayerScript('https://cdn.jsdelivr.net/npm/shaka-player@5.3.3/dist/shaka-player.compiled.min.js')
        if (cancelled) return
        const api = (window as any).shaka
        api.polyfill.installAll()
        shaka = new api.Player()
        engineRef.current = shaka
        await shaka.attach(video)
        if (details.drm?.type === 'clearkey' && details.drm.keyId && details.drm.key) {
          shaka.configure({ drm: { clearKeys: { [String(details.drm.keyId).toLowerCase()]: String(details.drm.key).toLowerCase() } } })
        }
        await shaka.load(source)
        const tracks = shaka.getVariantTracks().filter((track: any) => track.active || track.height || track.bandwidth)
        const unique = new Map<string, Quality>()
        tracks.forEach((track: any) => {
          const label = track.height ? `${track.height}p` : `${Math.round((track.bandwidth || 0) / 1000)} kbps`
          unique.set(`${track.height || 0}:${track.bandwidth || 0}`, { id: String(track.id), label })
        })
        if (!cancelled) setQualities(Array.from(unique.values()))
      } else {
        const source = Array.isArray(details.servers) ? details.servers.find((item: any) => typeof item.playable === 'string' && item.playable)?.playable : null
        if (!source) { setProviderFallback(true); onFallbackChange(true); setLoading(false); return }
        await loadPlayerScript('https://cdn.jsdelivr.net/npm/hls.js@1')
        if (cancelled) return
        const Hls = (window as any).Hls
        if (Hls?.isSupported()) {
          hls = new Hls({ enableWorker: true })
          engineRef.current = hls
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            if (!cancelled) setQualities(hls.levels.map((level: any, index: number) => ({ id: String(index), label: level.height ? `${level.height}p` : `${Math.round(level.bitrate / 1000)} kbps` })))
          })
          hls.loadSource(source)
          hls.attachMedia(video)
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = source
        } else throw new Error('This browser does not support this channel format.')
      }
      if (cancelled) return
      setLoading(false)
      video.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    }

    start().catch(async () => {
      if (!cancelled) {
        if (shaka) await shaka.destroy().catch(() => {})
        if (hls) hls.destroy()
        engineRef.current = null
        setProviderFallback(true)
        onFallbackChange(true)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
      if (shaka) shaka.destroy().catch(() => {})
      if (hls) hls.destroy()
      engineRef.current = null
      video.pause(); video.removeAttribute('src'); video.load()
    }
  }, [channel.catalog, channel.id, reloadKey])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const sync = () => {
      setCurrentTime(video.currentTime || 0)
      setDuration(Number.isFinite(video.duration) ? video.duration : 0)
      const ranges = video.seekable
      setLive(ranges.length > 0 && ranges.end(ranges.length - 1) - video.currentTime > 8)
      setPlaying(!video.paused)
    }
    video.addEventListener('timeupdate', sync); video.addEventListener('durationchange', sync); video.addEventListener('play', sync); video.addEventListener('pause', sync); video.addEventListener('progress', sync)
    return () => { video.removeEventListener('timeupdate', sync); video.removeEventListener('durationchange', sync); video.removeEventListener('play', sync); video.removeEventListener('pause', sync); video.removeEventListener('progress', sync) }
  }, [])

  const togglePlay = () => { const video = videoRef.current; if (!video) return; if (video.paused) video.play().catch(() => {}); else video.pause() }
  const seekTo = (value: number) => {
    const video = videoRef.current
    if (!video) return
    if (video.seekable.length) {
      const start = video.seekable.start(video.seekable.length - 1), end = video.seekable.end(video.seekable.length - 1)
      video.currentTime = start + (end - start) * value
    } else if (duration) video.currentTime = duration * value
  }
  const goLive = () => { const video = videoRef.current; if (video?.seekable.length) video.currentTime = video.seekable.end(video.seekable.length - 1) - 1 }
  const updateQuality = (value: string) => {
    setQuality(value)
    if (channel.catalog === 'v2' && engineRef.current) engineRef.current.currentLevel = value === 'auto' ? -1 : Number(value)
    else if (channel.catalog === 'v1' && engineRef.current) {
      const player = engineRef.current
      const track = player.getVariantTracks().find((item: any) => String(item.id) === value)
      if (value === 'auto') player.configure({ abr: { enabled: true } })
      else if (track) { player.configure({ abr: { enabled: false } }); player.selectVariantTrack(track, true) }
    }
  }
  const toggleFullscreen = () => { const wrap = videoRef.current?.parentElement; if (!wrap) return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else wrap.requestFullscreen?.().catch(() => {}) }
  const percent = videoRef.current?.seekable.length ? Math.max(0, Math.min(100, ((currentTime - videoRef.current.seekable.start(videoRef.current.seekable.length - 1)) / Math.max(1, videoRef.current.seekable.end(videoRef.current.seekable.length - 1) - videoRef.current.seekable.start(videoRef.current.seekable.length - 1))) * 100)) : duration ? currentTime / duration * 100 : 0

  if (channel.catalog === 'kick') return <div className="live-tv-player-wrap live-tv-provider-fallback">
    <iframe
      src={`https://player.kick.com/${encodeURIComponent(channel.id)}?autoplay=true&muted=false`}
      title={`${channel.name} Kick player`}
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  </div>

  if (providerFallback) return <div className="live-tv-player-wrap live-tv-provider-fallback">
    <iframe
      src={`https://livetgtv.lovable.app/${channel.catalog === 'v2' ? 'v2/embed' : 'embed'}/${encodeURIComponent(channel.id)}?colour=E50914`}
      title={`${channel.name} live TV player`}
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  </div>

  return <div className="live-tv-player-wrap">
    <video ref={videoRef} playsInline autoPlay aria-label={`${channel.name} live video`} onVolumeChange={event => { setMuted(event.currentTarget.muted); setVolume(event.currentTarget.volume) }} />
    {loading && <div className="live-tv-player-message"><LoaderCircle className="is-spinning" size={25} /> Connecting to channel…</div>}
    {error && <div className="live-tv-player-message live-tv-player-error"><Tv size={25} /><span>{error}</span><button type="button" onClick={() => setReloadKey(value => value + 1)}>Try again</button></div>}
    <div className="live-tv-controls" aria-label="Live TV player controls">
      <button type="button" title={playing ? 'Pause' : 'Play'} aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button>
      <button type="button" title={muted ? 'Unmute' : 'Mute'} aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => { const video = videoRef.current; if (video) video.muted = !video.muted }}>{muted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
      <input className="live-tv-volume" type="range" min="0" max="1" step="0.01" value={muted ? 0 : volume} aria-label="Volume" onChange={event => { const video = videoRef.current; if (video) { video.volume = Number(event.target.value); video.muted = false } }} />
      <input className="live-tv-seek" type="range" min="0" max="100" step="0.1" value={percent} aria-label="Seek live stream" onChange={event => seekTo(Number(event.target.value) / 100)} />
      <button className={`live-tv-go-live ${live ? 'is-live' : ''}`} type="button" onClick={goLive}>● GO LIVE</button>
      <select value={quality} onChange={event => updateQuality(event.target.value)} aria-label="Video quality"><option value="auto">AUTO</option>{qualities.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <button type="button" title="Refresh channel" aria-label="Refresh channel" onClick={() => setReloadKey(value => value + 1)}><RefreshCw size={16} /></button>
      <button type="button" title="Fullscreen" aria-label="Fullscreen" onClick={toggleFullscreen}><Maximize size={16} /></button>
    </div>
  </div>
}

export default function LiveTvPage() {
  const navigate = useNavigate()
  const { catalog, id } = useParams<{ catalog: string; id: string }>()
  const [channels, setChannels] = useState<LiveChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [reloadKey, setReloadKey] = useState(0)
  const [providerFallback, setProviderFallback] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)
    setError('')
    Promise.allSettled([
      fetchCatalog('channels', 'v1', controller.signal),
      fetchCatalog('v2/channels', 'v2', controller.signal),
    ]).then(results => {
      if (!active) return
      const loaded = [...FEATURED_CHANNELS, ...results.flatMap(result => result.status === 'fulfilled' ? result.value : [])]
      const failures = results.filter(result => result.status === 'rejected')
      if (loaded.length === 0) {
        const reason = failures[0]?.status === 'rejected' && failures[0].reason instanceof Error ? failures[0].reason.message : ''
        throw new Error(reason || 'Live channels could not be loaded. Please try again.')
      }
      const unique = new Map<string, LiveChannel>()
      loaded.forEach(channel => unique.set(`${channel.catalog}:${channel.id}`, channel))
      setChannels(Array.from(unique.values()).sort((a, b) => a.name.localeCompare(b.name)))
      if (failures.length) setError('One of the channel catalogs is temporarily unavailable. Showing the channels that loaded.')
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : 'Live channels could not be loaded. Please try again.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false; controller.abort() }
  }, [reloadKey])

  const categories = useMemo(() => {
    const values = Array.from(new Set(channels.filter(channel => channel.catalog !== 'v2').map(channel => channel.category))).sort((a, b) => a.localeCompare(b))
    return ['All', ...values, ...(channels.some(channel => channel.catalog === 'v2') ? ['24/7'] : [])]
  }, [channels])

  const filteredChannels = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    return channels.filter(channel => {
      const categoryMatches = activeCategory === 'All' || channel.category === activeCategory
      const queryMatches = !term || channel.name.toLocaleLowerCase().includes(term) || channel.category.toLocaleLowerCase().includes(term)
      return categoryMatches && queryMatches
    })
  }, [activeCategory, channels, query])

  const selectedCatalog = catalog === 'kick' ? 'kick' : catalog === 'v2' ? 'v2' : 'v1'
  const selectedChannel = channels.find(channel => channel.id === id && channel.catalog === selectedCatalog)
  const isChannelRoute = Boolean(catalog && id)

  useEffect(() => { setVisibleCount(PAGE_SIZE) }, [activeCategory, query])

  const openChannel = (channel: LiveChannel) => navigate(`/live-tv/${channel.catalog}/${encodeURIComponent(channel.id)}`)

  return (
    <div className="live-tv-page">
      <Navbar />
      <main className="live-tv-main">
        {isChannelRoute ? (
          <>
            <button className="live-tv-back" type="button" onClick={() => navigate('/live-tv')}>
              <ArrowLeft size={17} /> All channels
            </button>
            {loading && !selectedChannel ? (
              <div className="live-tv-state"><LoaderCircle className="is-spinning" size={24} /> Loading channel…</div>
            ) : selectedChannel ? (
              <>
                <header className="live-tv-watch-heading">
                  <div className="live-tv-watch-kicker"><Radio size={15} /> LIVE TV <span>{selectedChannel.catalog === 'kick' ? 'KICK' : 'LIVE'}</span></div>
                  <h1>{selectedChannel.name}</h1>
                  <p>{selectedChannel.category} · {selectedChannel.catalog === 'kick' ? 'Kick stream' : selectedChannel.catalog === 'v2' ? '24/7 channel' : 'Live channel'}</p>
                </header>
                <LiveTvPlayer key={`${selectedChannel.catalog}:${selectedChannel.id}`} channel={selectedChannel} onFallbackChange={setProviderFallback} />
                <div className={`live-tv-player-actions ${providerFallback ? 'has-fallback-tip' : ''}`}>
                  <span><Radio size={14} /> {providerFallback ? 'Player controls hide when idle. Click the video once on desktop (it may pause playback) or tap it on phone. Press Play to resume; use Server to try another feed.' : 'Live stream · Use GO LIVE to return to the current broadcast'}</span>
                </div>
              </>
            ) : (
              <div className="live-tv-error">
                <Tv size={28} />
                <h2>Channel not found</h2>
                <p>This channel may have been removed from the live catalog.</p>
                <Link to="/live-tv">Browse all channels</Link>
              </div>
            )}
          </>
        ) : (
          <>
            <header className="live-tv-heading">
              <div className="live-tv-title-row">
                <div className="live-tv-kicker"><Radio size={15} /> LIVE TV</div>
                <span className="live-tv-count"><i /> {loading ? 'Loading channels' : `${channels.length.toLocaleString()} channels`}</span>
              </div>
              <h1>Live TV</h1>
              <p>Browse live channels and sports from both channel catalogs.</p>
            </header>

            <label className="live-tv-search">
              <Search size={19} />
              <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search channels…" aria-label="Search live channels" />
              {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>×</button>}
            </label>

            <nav className="live-tv-categories" aria-label="Filter channels by category">
              {categories.map(category => (
                <button key={category} type="button" className={activeCategory === category ? 'is-active' : ''} onClick={() => setActiveCategory(category)}>
                  {category}
                </button>
              ))}
            </nav>

            {error && <p className={channels.length ? 'live-tv-warning' : 'live-tv-error-message'} role="status">{error}</p>}
            {loading && channels.length === 0 ? (
              <div className="live-tv-state"><LoaderCircle className="is-spinning" size={24} /> Loading live channels…</div>
            ) : filteredChannels.length ? (
              <>
                <div className="live-tv-results-count">{filteredChannels.length.toLocaleString()} channels</div>
                <div className="live-tv-grid">
                  {filteredChannels.slice(0, visibleCount).map(channel => (
                    <button className="live-tv-card" key={`${channel.catalog}:${channel.id}`} type="button" onClick={() => openChannel(channel)}>
                      <div className="live-tv-card-art">
                        {channel.logo ? <img src={channel.logo} alt="" loading="lazy" onError={event => { event.currentTarget.style.display = 'none' }} /> : <Tv size={36} />}
                        <span>{channel.catalog === 'kick' ? 'KICK' : 'LIVE'}</span>
                      </div>
                      <div className="live-tv-card-copy">
                        <strong>{channel.name}</strong>
                        <span>{channel.category}</span>
                      </div>
                    </button>
                  ))}
                </div>
                {visibleCount < filteredChannels.length && (
                  <button className="live-tv-load-more" type="button" onClick={() => setVisibleCount(value => value + PAGE_SIZE)}>
                    Load more channels ({(filteredChannels.length - visibleCount).toLocaleString()} remaining)
                  </button>
                )}
              </>
            ) : !loading ? (
              <div className="live-tv-empty"><Tv size={28} /><h2>No channels found</h2><p>Try another name or category.</p></div>
            ) : null}
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
