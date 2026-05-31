import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Info, Play, Plus, Star } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import InfoModal from '../components/InfoModal'
import { getLanguageCatalog } from '../lib/tmdb'
import type { TmdbItem } from '../lib/tmdb'
import { isInWatchlist, toggleWatchlist } from '../lib/storage'

const languages = [
  'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
  'Japanese', 'Korean', 'Chinese', 'Hindi', 'Arabic', 'Russian',
  'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Polish',
  'Turkish', 'Thai',
]

const sortOptions = [
  'Suggestions for you',
  'A-Z',
  'Z-A',
  'Year Released (Newest)',
  'Year Released (Oldest)',
  'Rating (High to Low)',
  'Rating (Low to High)',
]

interface InfoTarget {
  id: number
  type: 'movie' | 'tv'
}

function SelectBox({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="language-select-wrap">
      <span>{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {options.map(option => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
      <ChevronDown size={17} />
    </label>
  )
}

export default function BrowseLanguagesPage() {
  const [contentType, setContentType] = useState('Movies')
  const [language, setLanguage] = useState('English')
  const [sortBy, setSortBy] = useState('Suggestions for you')
  const [items, setItems] = useState<TmdbItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [info, setInfo] = useState<InfoTarget | null>(null)
  const [, forceUpdate] = useState(0)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const mediaType = contentType === 'Movies' ? 'movie' : 'tv'

  const resetCatalog = () => {
    setItems([])
    setHasMore(true)
    setPage(1)
  }

  useEffect(() => {
    let cancelled = false
    const firstPage = page === 1

    if (firstPage) setLoading(true)
    else setLoadingMore(true)

    getLanguageCatalog(mediaType, language, sortBy, 1, page)
      .then(nextItems => {
        if (cancelled) return
        setItems(prev => {
          if (firstPage) return nextItems
          const seen = new Set(prev.map(item => `${item.mediaType}-${item.id}`))
          return [
            ...prev,
            ...nextItems.filter(item => !seen.has(`${item.mediaType}-${item.id}`)),
          ]
        })
        setHasMore(nextItems.length > 0)
      })
      .catch(() => {
        if (firstPage) setItems([])
        setHasMore(false)
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
        setLoadingMore(false)
      })

    return () => {
      cancelled = true
    }
  }, [language, mediaType, page, sortBy])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || loading || loadingMore || !hasMore) return

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          setPage(currentPage => currentPage + 1)
        }
      },
      { rootMargin: '650px 0px' }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loading, loadingMore])

  const isRecentlyAdded = (item: TmdbItem) => {
    if (!item.releaseDate) return false
    const releaseTime = new Date(item.releaseDate).getTime()
    const daysSinceRelease = (Date.now() - releaseTime) / (1000 * 60 * 60 * 24)
    return daysSinceRelease >= 0 && daysSinceRelease <= 45
  }

  const playItem = (item: TmdbItem) => {
    if (item.mediaType === 'movie') navigate(`/watch/movie/${item.id}`)
    else navigate(`/watch/tv/${item.id}/1/1`)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#121216' }}>
      <Navbar onInfo={item => setInfo({ id: item.id, type: item.mediaType })} />

      <main className="language-page">
        <div className="language-page-head">
          <h1>Browse by Languages</h1>
          <div className="language-filters">
            <SelectBox
              label="Content Type"
              value={contentType}
              options={['Movies', 'TV Shows']}
              onChange={value => {
                setContentType(value)
                resetCatalog()
              }}
            />
            <SelectBox
              label="Select your preference"
              value={language}
              options={languages}
              onChange={value => {
                setLanguage(value)
                resetCatalog()
              }}
            />
            <SelectBox
              label="Sort By"
              value={sortBy}
              options={sortOptions}
              onChange={value => {
                setSortBy(value)
                resetCatalog()
              }}
            />
          </div>
        </div>

        {loading ? (
          <div className="language-grid">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="language-card language-card-loading shimmer" />
            ))}
          </div>
        ) : (
          <div className="language-grid">
            {items.map(item => (
              <article
                key={`${item.mediaType}-${item.id}`}
                className="language-card"
                onClick={() => setInfo({ id: item.id, type: item.mediaType })}
              >
                <img className="language-card-base-img" src={item.backdrop || item.poster} alt={item.title} />
                <img className="language-card-preview-img" src={item.poster || item.backdrop} alt="" aria-hidden="true" />
                <div className="language-card-shade" />
                {isRecentlyAdded(item) && <div className="language-card-badge">Recently Added</div>}
                <div className="language-card-hover">
                  <div className="language-hover-actions">
                    <button onClick={e => { e.stopPropagation(); playItem(item) }} aria-label="Play">
                      <Play size={22} fill="currentColor" />
                    </button>
                    <button onClick={e => { e.stopPropagation(); toggleWatchlist(item); forceUpdate(v => v + 1) }} aria-label="Add to list">
                      {isInWatchlist(item.id, item.mediaType) ? <Check size={22} /> : <Plus size={24} />}
                    </button>
                    <button onClick={e => { e.stopPropagation(); setInfo({ id: item.id, type: item.mediaType }) }} aria-label="More info">
                      <Info size={22} />
                    </button>
                  </div>
                  <div className="language-hover-meta">
                    {item.meta && (
                      <span className="language-score">
                        <Star size={13} fill="currentColor" /> {item.meta.replace(/[^\d.]/g, '')}
                      </span>
                    )}
                    {item.year > 0 && <span>{item.year}</span>}
                    <span>{item.mediaType === 'movie' ? 'Movie' : 'TV Show'}</span>
                  </div>
                  <p>{item.genres?.slice(0, 3).join(' / ') || item.overview}</p>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && <div ref={sentinelRef} className="language-load-sentinel" />}
        {loadingMore && (
          <div className="language-grid language-more-loading">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="language-card language-card-loading shimmer" />
            ))}
          </div>
        )}
      </main>

      {info && (
        <InfoModal
          id={info.id}
          type={info.type}
          onClose={() => setInfo(null)}
        />
      )}
    </div>
  )
}
