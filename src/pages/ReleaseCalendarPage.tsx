import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clapperboard, Sparkles, Tv } from 'lucide-react'
import Navbar from '../components/Navbar'
import InfoModal from '../components/InfoModal'
import PosterImage from '../components/PosterImage'
import { getReleaseCalendar, type TmdbItem } from '../lib/tmdb'
import { useInfoModalRoute } from '../hooks/useInfoModalRoute'

const today = new Date()
today.setHours(0, 0, 0, 0)
const formatDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const monthTitle = (date: Date) => date.toLocaleDateString('en', { month: 'long', year: 'numeric' })
const makeDate = (value: string) => { const [year, month, day] = value.split('-').map(Number); return new Date(year, month - 1, day) }
const isAnime = (item: TmdbItem) => item.mediaType === 'tv' && (item.originalLanguage === 'ja' || (item.genres?.includes('Animation') && item.originCountry?.includes('JP')))
type ReleaseFilter = 'all' | 'movie' | 'tv' | 'anime'

function ReleaseColumn({ title, icon, items, loading, onSelect }: { title: string; icon: ReactNode; items: TmdbItem[]; loading: boolean; onSelect: (item: TmdbItem) => void }) {
  return <section className="release-column">
    <header className="release-column-header"><span className="release-column-icon">{icon}</span><div><h2>{title}</h2><p>{items.length} {items.length === 1 ? 'release' : 'releases'}</p></div></header>
    {loading ? <div className="release-column-loading"><i /><i /><i /></div> : items.length ? <div className="release-column-list">{items.map((item, index) => <button className="release-title-card" style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }} key={`${item.mediaType}-${item.id}`} onClick={() => onSelect(item)}>
      {item.poster ? <PosterImage src={item.poster} alt="" loading="lazy" /> : <span className="release-title-poster-fallback"><Clapperboard size={24} /></span>}
      <span className="release-title-copy"><strong>{item.title}</strong><small>{item.year || (item.releaseDate || '').slice(0, 4)}{item.genres?.length ? ` · ${item.genres.slice(0, 2).join(' · ')}` : ''}</small><span className="release-kind">{item.mediaType === 'movie' ? item.releaseRegion ? `MOVIE RELEASE · ${item.releaseRegion}` : 'MOVIE · PRIMARY DATE' : isAnime(item) ? 'ANIME' : 'SERIES'}</span></span><ChevronRight size={18} className="release-title-arrow" />
    </button>)}</div> : <div className="release-column-empty"><span>✦</span><p>No dates listed yet</p></div>}
  </section>
}

export default function ReleaseCalendarPage() {
  const [viewMonth, setViewMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(formatDate(today))
  const [filter, setFilter] = useState<ReleaseFilter>('all')
  const [itemsByMonth, setItemsByMonth] = useState<Record<string, TmdbItem[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { info, openInfo, closeInfo } = useInfoModalRoute()
  const monthKey = `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, '0')}`

  useEffect(() => {
    if (itemsByMonth[monthKey]) { setLoading(false); setError(''); return }
    let active = true
    setLoading(true); setError('')
    const from = formatDate(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1))
    const to = formatDate(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0))
    getReleaseCalendar(from, to).then(items => { if (active) setItemsByMonth(current => ({ ...current, [monthKey]: items })) })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load release dates.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [monthKey, viewMonth, itemsByMonth])

  const monthItems = itemsByMonth[monthKey] || []
  const selected = makeDate(selectedDate)
  const selectedLabel = selected.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })
  const selectedItems = useMemo(() => monthItems.filter(item => item.releaseDate === selectedDate), [monthItems, selectedDate])
  const movies = selectedItems.filter(item => item.mediaType === 'movie')
  const anime = selectedItems.filter(isAnime)
  const series = selectedItems.filter(item => item.mediaType === 'tv' && !isAnime(item))
  const visibleCount = filter === 'movie' ? movies.length : filter === 'tv' ? series.length : filter === 'anime' ? anime.length : selectedItems.length
  const visibleColumns = [
    ...(filter === 'all' || filter === 'movie' ? [{ title: 'Movies', icon: <Clapperboard size={20} />, items: movies }] : []),
    ...(filter === 'all' || filter === 'tv' ? [{ title: 'Series', icon: <Tv size={20} />, items: series }] : []),
    ...(filter === 'all' || filter === 'anime' ? [{ title: 'Anime', icon: <Sparkles size={20} />, items: anime }] : []),
  ]
  const offset = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1).getDay()
  const gridDates = Array.from({ length: 42 }, (_, index) => new Date(viewMonth.getFullYear(), viewMonth.getMonth(), index - offset + 1))

  const changeMonth = (delta: number) => {
    const next = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1)
    setViewMonth(next)
    const day = Math.min(selected.getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate())
    setSelectedDate(formatDate(new Date(next.getFullYear(), next.getMonth(), day)))
  }
  const selectDate = (date: Date) => {
    if (date.getMonth() !== viewMonth.getMonth()) setViewMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    setSelectedDate(formatDate(date))
  }

  return <div className="release-calendar-page"><Navbar />
    <main className="release-calendar-main">
      <section className="release-calendar-hero">
        <div className="release-calendar-orb release-calendar-orb-one" /><div className="release-calendar-orb release-calendar-orb-two" />
        <div className="release-calendar-eyebrow"><CalendarDays size={15} /> THE GLOBAL RELEASE GUIDE</div>
        <h1>Know what’s <span>coming.</span></h1>
        <p>Movie premieres, series debuts and anime releases, all in one place.</p>
        <div className="release-calendar-stats"><span><Clapperboard size={15} /> Global movie dates</span><span><Tv size={15} /> Series premieres</span><span><Sparkles size={15} /> Anime dates</span></div>
      </section>

      <section className="release-calendar-panel">
        <div className="release-month-toolbar"><div><span className="release-section-kicker">BROWSE BY DATE</span><h2>{monthTitle(viewMonth)}</h2></div><div className="release-month-controls"><button aria-label="Previous month" disabled={viewMonth.getFullYear() === today.getFullYear() && viewMonth.getMonth() === today.getMonth()} onClick={() => changeMonth(-1)}><ChevronLeft size={20} /></button><button onClick={() => { setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(formatDate(today)) }}>Today</button><button aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={20} /></button></div></div>
        <div className="release-calendar-grid" key={monthKey}>
          {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(day => <div className="release-weekday" key={day}>{day}</div>)}
          {gridDates.map((date, index) => {
            const key = formatDate(date)
            const isCurrentMonth = date.getMonth() === viewMonth.getMonth()
            const count = monthItems.filter(item => item.releaseDate === key).length
            const selectedDay = key === selectedDate
            return <button key={key} className={`release-day${isCurrentMonth ? '' : ' outside-month'}${selectedDay ? ' selected-day' : ''}${key === formatDate(today) ? ' today-day' : ''}`} style={{ animationDelay: `${Math.min(index, 20) * 12}ms` }} onClick={() => selectDate(date)}>
              <span className="release-day-number">{date.getDate()}</span>{count > 0 && <span className="release-day-count">{count}<span> {count === 1 ? 'title' : 'titles'}</span></span>}{count > 0 && <span className="release-day-dots"><i /><i /><i /></span>}
            </button>
          })}
        </div>
        {error && <p className="release-calendar-error">{error}</p>}
        {loading && <div className="release-calendar-loading"><i /> Loading this month’s worldwide release dates…</div>}
      </section>

      <section className="release-date-results" key={selectedDate}>
        <div className="release-date-heading"><div><span className="release-section-kicker">WHAT’S PREMIERING</span><h2>{selectedLabel}</h2></div><span className="release-total-count">{visibleCount} {visibleCount === 1 ? 'title' : 'titles'}</span></div>
        <div className="release-media-filter" role="group" aria-label="Filter release types">
          {([{ label: 'All', value: 'all' }, { label: 'Movies', value: 'movie' }, { label: 'TV', value: 'tv' }, { label: 'Anime', value: 'anime' }] as const).map(option => <button type="button" key={option.value} aria-pressed={filter === option.value} className={filter === option.value ? 'active' : ''} onClick={() => setFilter(option.value)}>{option.label}</button>)}
        </div>
        <div className={`release-columns${visibleColumns.length === 1 ? ' single-column' : ''}`}>
          {visibleColumns.map(column => <ReleaseColumn key={column.title} title={column.title} icon={column.icon} items={column.items} loading={loading} onSelect={openInfo} />)}
        </div>
      </section>
      <p className="release-calendar-note">Movie dates combine TMDB’s primary listing with 15 major markets. Each film appears on its earliest date found; other country dates can differ. Titles without poster art are still included.</p>
    </main>{info && <InfoModal id={info.id} type={info.type} onClose={closeInfo} />}</div>
}
