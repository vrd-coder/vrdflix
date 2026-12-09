import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Star } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import InfoModal from '../components/InfoModal'
import AuthModal from '../components/AuthModal'
import { searchTmdb, type TmdbItem } from '../lib/tmdb'
import { useInfoModalRoute } from '../hooks/useInfoModalRoute'
import PosterImage from '../components/PosterImage'

const isAnimeResult = (item: TmdbItem) =>
  item.mediaType === 'tv' && item.originalLanguage === 'ja' && item.genres?.includes('Animation')

const getEnmaSearchUrl = (title: string) =>
  `https://www.enma.lol/search?keyword=${encodeURIComponent(title)}`

const cleanRating = (meta?: string) => meta?.match(/\d+(?:\.\d+)?/)?.[0] || ''

export default function SearchResultsPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const query = searchParams.get('query')?.trim() || ''
  const [input, setInput] = useState(query)
  const [results, setResults] = useState<TmdbItem[]>([])
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const { info, openInfo, closeInfo } = useInfoModalRoute()

  useEffect(() => setInput(query), [query])

  useEffect(() => {
    let active = true
    if (!query) {
      setResults([])
      setLoading(false)
      return () => { active = false }
    }
    setLoading(true)
    setFailed(false)
    searchTmdb(query)
      .then(items => { if (active) setResults(items) })
      .catch(() => { if (active) { setResults([]); setFailed(true) } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [query])

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const term = input.trim()
    if (term) navigate(`/search?query=${encodeURIComponent(term)}`)
  }

  const openResult = (item: TmdbItem) => {
    if (isAnimeResult(item)) {
      window.open(getEnmaSearchUrl(item.title), '_blank', 'noopener,noreferrer')
      return
    }
    openInfo(item)
  }

  return (
    <div className="search-page">
      <Navbar onAuthClick={() => setShowAuth(true)} onInfo={openInfo} />
      <main className="search-page-main">
        <header className="search-page-header">
          <p className="search-page-kicker">DISCOVER</p>
          <h1>Search results</h1>
          <form className="search-page-form" onSubmit={submitSearch}>
            <Search size={19} />
            <input value={input} onChange={event => setInput(event.target.value)} placeholder="Search movies, shows, anime..." aria-label="Search titles" />
            <button type="submit">Search</button>
          </form>
          {query && <p className="search-page-count">Results for <strong>“{query}”</strong>{!loading && ` · ${results.length} titles`}</p>}
        </header>

        {loading ? (
          <div className="search-page-grid" aria-label="Loading search results">
            {Array.from({ length: 8 }, (_, index) => <div className="search-page-skeleton" key={index} />)}
          </div>
        ) : failed ? (
          <div className="search-page-empty"><Search size={28} /><h2>Search couldn’t load</h2><p>Check your connection and try again.</p></div>
        ) : results.length ? (
          <div className="search-page-grid">
            {results.map(item => {
              const rating = cleanRating(item.meta)
              return (
                <button key={`${item.mediaType}-${item.id}`} type="button" className="search-page-card" onClick={() => openResult(item)} aria-label={`Open ${item.title}`}>
                  <span className="search-page-poster">
                    {item.poster ? <PosterImage src={item.poster} alt="" loading="lazy" /> : <span className="search-page-no-poster">No poster</span>}
                    <span className="search-page-open">{isAnimeResult(item) ? 'Open anime' : 'View details'}</span>
                  </span>
                  <span className="search-page-card-copy">
                    <strong>{item.title}</strong>
                    <span className="search-page-card-meta">
                      <span>{item.year || 'Release date TBA'}</span>
                      <span>{isAnimeResult(item) ? 'ANIME' : item.mediaType.toUpperCase()}</span>
                      {rating && <span className="search-page-rating"><Star size={12} fill="currentColor" /> {rating}</span>}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="search-page-empty"><Search size={28} /><h2>{query ? 'No titles found' : 'Search for something to watch'}</h2><p>{query ? 'Try a different title or spelling.' : 'Enter a movie, series, or anime name above.'}</p></div>
        )}
      </main>
      <Footer />
      {info && <InfoModal id={info.id} type={info.type} onClose={closeInfo} />}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={() => setShowAuth(false)} />}
    </div>
  )
}
