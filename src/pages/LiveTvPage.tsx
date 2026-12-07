import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, LoaderCircle, Radio, RefreshCw, Search, Tv } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import '../live-tv.css'

const LIVE_TV_API = 'https://livetgtv.lovable.app/api/public'
const PAGE_SIZE = 60

type Catalog = 'v1' | 'v2'
type LiveChannel = {
  id: string
  name: string
  category: string
  logo?: string
  catalog: Catalog
}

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

function channelEmbed(channel: LiveChannel) {
  const path = channel.catalog === 'v2' ? 'v2/embed' : 'embed'
  return `https://livetgtv.lovable.app/${path}/${encodeURIComponent(channel.id)}?colour=E50914`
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
      const loaded = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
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
    const values = Array.from(new Set(channels.filter(channel => channel.catalog === 'v1').map(channel => channel.category))).sort((a, b) => a.localeCompare(b))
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

  const selectedChannel = channels.find(channel => channel.id === id && channel.catalog === (catalog === 'v2' ? 'v2' : 'v1'))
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
                  <div className="live-tv-watch-kicker"><Radio size={15} /> LIVE TV <span>LIVE</span></div>
                  <h1>{selectedChannel.name}</h1>
                  <p>{selectedChannel.category} · {selectedChannel.catalog === 'v2' ? '24/7 channel' : 'Live channel'}</p>
                </header>
                <div className="live-tv-player-wrap">
                  <iframe
                    key={`${selectedChannel.catalog}:${selectedChannel.id}:${reloadKey}`}
                    src={channelEmbed(selectedChannel)}
                    title={`${selectedChannel.name} live TV player`}
                    allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
                <div className="live-tv-player-actions">
                  <span><Radio size={14} /> Playing through the channel’s Live TV player</span>
                  <button type="button" onClick={() => setReloadKey(value => value + 1)}><RefreshCw size={15} /> Reload player</button>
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
                        <span>LIVE</span>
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
