import { useCallback, useEffect, useRef, useState } from 'react'
import { Dices, Film, LoaderCircle, Sparkles, Tv } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import InfoModal from '../components/InfoModal'
import { useInfoModalRoute } from '../hooks/useInfoModalRoute'
import PosterImage from '../components/PosterImage'
import { getRandomPick, getTmdbCountries, getTmdbLanguages, type RandomPickFilters, type TmdbConfigOption, type TmdbItem } from '../lib/tmdb'

type MediaChoice = RandomPickFilters['mediaType']

const genreOptions = [
  { value: 'action', label: 'Action', movie: 28, tv: 10759 },
  { value: 'adventure', label: 'Adventure', movie: 12, tv: 10759 },
  { value: 'animation', label: 'Animation', movie: 16, tv: 16 },
  { value: 'comedy', label: 'Comedy', movie: 35, tv: 35 },
  { value: 'crime', label: 'Crime', movie: 80, tv: 80 },
  { value: 'documentary', label: 'Documentary', movie: 99, tv: 99 },
  { value: 'drama', label: 'Drama', movie: 18, tv: 18 },
  { value: 'family', label: 'Family', movie: 10751, tv: 10751 },
  { value: 'fantasy', label: 'Fantasy', movie: 14, tv: 10765 },
  { value: 'history', label: 'History', movie: 36, tv: 10768 },
  { value: 'horror', label: 'Horror', movie: 27 },
  { value: 'music', label: 'Music', movie: 10402 },
  { value: 'mystery', label: 'Mystery', movie: 9648, tv: 9648 },
  { value: 'romance', label: 'Romance', movie: 10749 },
  { value: 'scifi', label: 'Science Fiction', movie: 878, tv: 10765 },
  { value: 'thriller', label: 'Thriller', movie: 53 },
  { value: 'tvmovie', label: 'TV Movie', movie: 10770 },
  { value: 'war', label: 'War', movie: 10752, tv: 10768 },
  { value: 'western', label: 'Western', movie: 37, tv: 37 },
]

const seriesGenres = new Set(genreOptions.filter(option => option.tv !== undefined).map(option => option.value))

const mediaChoices: Array<{ value: MediaChoice; label: string; icon: typeof Dices }> = [
  { value: 'movie', label: 'Movies', icon: Film },
  { value: 'both', label: 'Both', icon: Dices },
  { value: 'tv', label: 'Series', icon: Tv },
]

export default function RandomPickPage() {
  const [mediaType, setMediaType] = useState<MediaChoice>('both')
  const [genre, setGenre] = useState('')
  const [language, setLanguage] = useState('')
  const [country, setCountry] = useState('')
  const [decade, setDecade] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [length, setLength] = useState<RandomPickFilters['length']>('any')
  const [languageOptions, setLanguageOptions] = useState<TmdbConfigOption[]>([])
  const [countryOptions, setCountryOptions] = useState<TmdbConfigOption[]>([])
  const [configLoading, setConfigLoading] = useState(true)
  const [item, setItem] = useState<TmdbItem | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { info, openInfo, closeInfo } = useInfoModalRoute()
  const resultRef = useRef<HTMLElement>(null)
  const autoPicked = useRef(false)

  useEffect(() => {
    let active = true
    Promise.all([getTmdbLanguages(), getTmdbCountries()])
      .then(([languages, countries]) => {
        if (!active) return
        setLanguageOptions(languages)
        setCountryOptions(countries)
      })
      .catch(() => {})
      .finally(() => { if (active) setConfigLoading(false) })
    return () => { active = false }
  }, [])

  const pick = useCallback(async () => {
    setBusy(true)
    setError('')
    setItem(null)
    const filters: RandomPickFilters = {
      mediaType,
      genre,
      language,
      country,
      era: selectedYear || decade,
      length,
      exclude: item ? { id: item.id, type: item.mediaType } : undefined,
    }
    try {
      const next = await getRandomPick(filters)
      setItem(next)
      window.requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not find a pick right now. Try again.')
    } finally {
      setBusy(false)
    }
  }, [mediaType, genre, language, country, decade, selectedYear, length, item])

  useEffect(() => {
    if (autoPicked.current) return
    autoPicked.current = true
    void pick()
  }, [pick])

  const currentYear = new Date().getFullYear()
  const currentDecade = Math.floor(currentYear / 10) * 10
  const decades = Array.from({ length: Math.max(0, (currentDecade - 1880) / 10 + 1) }, (_, index) => currentDecade - index * 10)
  const decadeStart = Number(decade.slice(0, 4))
  const yearsInDecade = decade
    ? Array.from({ length: Math.max(0, Math.min(decadeStart + 9, currentYear) - decadeStart + 1) }, (_, index) => Math.min(decadeStart + 9, currentYear) - index)
    : []
  return (
    <div className="random-pick-page">
      <Navbar />

      <main className="random-pick-main">
        <header className="random-pick-heading">
          <div className="random-pick-kicker"><Sparkles size={15} /> YOUR NEXT WATCH</div>
          <h1>Can’t decide<br /><span>what to watch?</span></h1>
          <p>Set a few filters and let VRDFLIX choose a movie or series for you.</p>
        </header>

        <section className="random-pick-controls" aria-label="Random pick filters">
          <div className="random-pick-media" role="group" aria-label="Choose movie or series">
            {mediaChoices.map(choice => {
              const Icon = choice.icon
              return (
                <button
                  type="button"
                  key={choice.value}
                  className={mediaType === choice.value ? 'is-selected' : ''}
                  aria-pressed={mediaType === choice.value}
                  disabled={length === 'feature' && choice.value !== 'movie'}
                  onClick={() => {
                    setMediaType(choice.value)
                    if ((choice.value === 'tv' || choice.value === 'both') && !seriesGenres.has(genre)) setGenre('')
                  }}
                >
                  <Icon size={16} /> {choice.label}
                </button>
              )
            })}
          </div>

          <div className="random-pick-filters">
            <label>
              <span>Genre</span>
              <select value={genre} onChange={event => setGenre(event.target.value)}>
                <option value="">Any</option>
                {genreOptions.map(option => <option key={option.value} value={option.value} disabled={mediaType === 'tv' && option.tv === undefined}>{option.label}</option>)}
              </select>
            </label>
            <label>
              <span>Language</span>
              <select value={language} onChange={event => setLanguage(event.target.value)}>
                <option value="">Any</option>
                {configLoading && <option disabled>Loading languages…</option>}
                {!configLoading && !languageOptions.length && <option disabled>Languages unavailable</option>}
                {languageOptions.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
              </select>
            </label>
            <label>
              <span>Decade</span>
              <select value={decade} onChange={event => { setDecade(event.target.value); setSelectedYear('') }}>
                <option value="">Any</option>
                {decades.map(start => <option key={start} value={`${start}s`}>{start}s</option>)}
              </select>
            </label>
            {decade && <label>
              <span>Year in {decade}</span>
              <select value={selectedYear} onChange={event => setSelectedYear(event.target.value)}>
                <option value="">Any year in {decade}</option>
                {yearsInDecade.map(year => <option key={year} value={String(year)}>{year}</option>)}
              </select>
            </label>}
            <label>
              <span>Country</span>
              <select value={country} onChange={event => setCountry(event.target.value)}>
                <option value="">Any</option>
                {configLoading && <option disabled>Loading countries…</option>}
                {!configLoading && !countryOptions.length && <option disabled>Countries unavailable</option>}
                {countryOptions.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
              </select>
            </label>
            <label>
              <span>Length</span>
              <select value={length} onChange={event => { setLength(event.target.value as RandomPickFilters['length']); if (event.target.value === 'feature') setMediaType('movie') }}>
                <option value="any">Any</option>
                <option value="feature">Feature length (40+ min)</option>
              </select>
            </label>
          </div>

          <button className="random-pick-button" type="button" onClick={() => void pick()} disabled={busy}>
            {busy ? <LoaderCircle size={21} className="random-pick-spinner" /> : <Dices size={21} />}
            {busy ? 'Finding your pick…' : item ? 'Pick another title' : 'Pick something to watch'}
          </button>
        </section>

        {error && <div className="random-pick-error" role="alert">{error}</div>}

        {busy && !item && (
          <div className="random-pick-loading" role="status">
            <span /><span /><span />
            <p>Rolling the dice…</p>
          </div>
        )}

        {item && !busy && (
          <article className="random-pick-result" ref={resultRef}>
            <div className="random-pick-backdrop" style={item.backdrop ? { backgroundImage: `linear-gradient(90deg, rgba(10,10,15,.96) 3%, rgba(10,10,15,.75) 55%, rgba(10,10,15,.36)), linear-gradient(0deg, #0a0a0f 0%, transparent 75%), url("${item.backdrop}")` } : undefined}>
              <div className="random-pick-poster-wrap">
                {item.poster
                  ? <PosterImage className="random-pick-poster" src={item.poster} alt={`${item.title} poster`} />
                  : <div className="random-pick-poster-placeholder"><Film size={34} /></div>}
              </div>
              <div className="random-pick-copy">
                <div className="random-pick-badges">
                  <span>{item.mediaType === 'movie' ? 'MOVIE' : 'SERIES'}</span>
                  {item.year > 0 && <span>{item.year}</span>}
                  {item.originalLanguage && <span>{item.originalLanguage.toUpperCase()}</span>}
                </div>
                <h2>{item.title}</h2>
                <div className="random-pick-meta">
                  {item.meta && <span className="random-pick-rating">{item.meta}</span>}
                  {item.genres?.slice(0, 3).map(value => <span key={value}>{value}</span>)}
                </div>
                <p className="random-pick-overview">{item.overview || 'No description is available for this title yet.'}</p>
                <button className="random-pick-details" type="button" onClick={() => openInfo(item)}>
                  <Sparkles size={17} /> Open details
                </button>
              </div>
            </div>
          </article>
        )}
      </main>

      <Footer />
      {info && <InfoModal id={info.id} type={info.type} onClose={closeInfo} />}
    </div>
  )
}
