import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Play, Plus, Check, Info, Star } from 'lucide-react'
import { toggleWatchlist, isInWatchlist, getProgress } from '../lib/storage'
import type { TmdbItem } from '../lib/tmdb'
import PosterImage from './PosterImage'
import ReleaseTimer from './ReleaseTimer'

interface Props {
  title: string; items: TmdbItem[]; badge?: string; top10?: boolean
  landscape?: boolean; onInfo?: (item: TmdbItem) => void; onExplore?: () => void
}

export default function Row({ title, items, badge, top10, landscape, onInfo, onExplore }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [touchingItem, setTouchingItem] = useState<number | null>(null)
  const [, forceUpdate] = useState(0)
  const navigate = useNavigate()

  const scroll = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.75, behavior: 'smooth' })

  const goWatch = (item: TmdbItem) => {
    if (item.mediaType === 'movie') navigate(`/watch/movie/${item.id}`)
    else navigate(`/watch/tv/${item.id}/1/1`)
  }

  const visibleItems = top10 ? items.slice(0, 10) : items

  if (!visibleItems.length) return null
  const cardW = landscape ? 'clamp(200px, 22vw, 280px)' : top10 ? 'clamp(125px, 12vw, 170px)' : 'clamp(130px, 15vw, 185px)'
  const cardAR = landscape ? '16/9' : '2/3'
  const isRecentlyAdded = (item: TmdbItem) => {
    const releaseDate = item.releaseDate ? Date.parse(`${item.releaseDate}T00:00:00+05:30`) : NaN
    const releasedAt = Math.max(item.nextAirAt || 0, Number.isFinite(releaseDate) ? releaseDate : 0)
    if (!releasedAt) return false
    const days = (Date.now() - releasedAt) / (1000 * 60 * 60 * 24)
    return days >= 0 && days <= 45
  }

  return (
    <section className="content-row" style={{ position: 'relative', padding: '0.5rem 0 1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0 clamp(1rem, 4vw, 3rem)', marginBottom: top10 ? '1.25rem' : '0.75rem' }}>
        <h2 style={{ fontSize: 'clamp(1rem, 2vw, 1.2rem)', fontWeight: 700, color: 'var(--fg)' }}>{title}</h2>
        {badge && <span style={{ background: 'var(--red)', color: 'white', fontSize: '0.6rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '2px 6px', borderRadius: 4 }}>{badge}</span>}
        {onExplore && (
          <button onClick={onExplore}
            style={{ marginLeft: 4, background: 'none', border: 'none', color: 'var(--fg3)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, transition: 'color 0.2s' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg3)')}>
            Explore All <ChevronRight size={13} />
          </button>
        )}
      </div>

      {/* Left arrow */}
      <div className="row-nav-wrap row-nav-left" style={{ position: 'absolute', left: 0, top: 40, bottom: 0, zIndex: 10, display: 'flex', alignItems: 'center' }}>
        <button onClick={() => scroll(-1)}
          className="row-nav-btn">
          <ChevronLeft size={34} strokeWidth={2.6} />
        </button>
      </div>

      {/* Cards */}
      <div ref={ref} className="row-scroll"
        style={{ display: 'flex', gap: top10 ? 'clamp(0.75rem, 2vw, 1.35rem)' : '0.5rem', overflowX: 'auto', overflowY: 'hidden', padding: top10 ? '0.5rem clamp(2rem, 5vw, 4rem)' : '0.5rem clamp(1rem, 4vw, 3rem)', cursor: 'grab', touchAction: 'auto', overscrollBehaviorX: 'contain', userSelect: 'none', WebkitOverflowScrolling: 'touch' }}
        onMouseDown={e => {
          const el = ref.current!; let startX = e.pageX - el.offsetLeft; let scrollLeft = el.scrollLeft
          const onMove = (ev: MouseEvent) => { el.scrollLeft = scrollLeft - (ev.pageX - el.offsetLeft - startX) }
          const onUp = () => { el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseup', onUp) }
          el.addEventListener('mousemove', onMove); el.addEventListener('mouseup', onUp)
        }}>
        {visibleItems.map((item, idx) => {
          const progress = getProgress(item.id, item.mediaType)
          const pct = progress ? (progress.timestamp / progress.duration) * 100 : 0

          return (
            <div key={`${item.mediaType}-${item.id}`}
              className={top10 ? `top10-item ${idx === 0 ? 'top10-first' : ''} ${idx === 9 ? 'top10-ten' : ''}` : undefined}
              style={{ position: 'relative', flexShrink: 0, display: 'flex', alignItems: 'flex-end' }}>

              {/* Top10 number */}
              {top10 && (
                <div className="top10-rank">
                  {idx === 9 ? (
                    <>
                      <span className="top10-ten-one">1</span>
                      <span className="top10-ten-zero">0</span>
                    </>
                  ) : (
                    idx + 1
                  )}
                </div>
              )}

              {/* Card */}
              <div onClick={() => onInfo ? onInfo(item) : goWatch(item)}
                className="row-media-card"
                onMouseEnter={() => { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setHovered(item.id) }}
                onMouseLeave={() => setHovered(null)}
                onTouchStart={() => setTouchingItem(item.id)}
                onTouchEnd={() => { setTouchingItem(null); setHovered(null) }}
                onTouchCancel={() => { setTouchingItem(null); setHovered(null) }}
                style={{
                  position: 'relative', flexShrink: 0, width: cardW, aspectRatio: cardAR,
                  borderRadius: 8, overflow: 'hidden', cursor: 'pointer', background: 'var(--bg3)', zIndex: 2,
                  transform: hovered === item.id ? (top10 ? 'scale(1.045)' : 'scale(1.07) translateY(-4px)') : 'scale(1)',
                  transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.25s',
                  boxShadow: hovered === item.id ? '0 16px 48px rgba(0,0,0,0.7)' : 'none',
                }}>
                <PosterImage src={landscape ? (item.backdrop || item.poster) : item.poster}
                  alt={item.title} loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  onError={e => { (e.currentTarget as HTMLImageElement).style.opacity = '0.3' }} />

                {!landscape && <ReleaseTimer title={item.title} releaseDate={item.releaseDate} nextAirAt={item.nextAirAt} poster={item.poster} compact hidden={hovered === item.id || touchingItem === item.id} onComplete={() => forceUpdate(v => v + 1)} />}

                {/* Progress bar */}
                {pct > 0 && pct < 95 && (
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: 'rgba(255,255,255,0.2)' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--red)', borderRadius: 2 }} />
                  </div>
                )}

                {/* Type badge — BOTH movie and series */}
                <div className="row-card-badge" style={{ position: 'absolute', top: 6, left: 6, background: item.mediaType === 'tv' ? 'rgba(229,9,20,0.88)' : 'rgba(20,20,40,0.82)', backdropFilter: 'blur(4px)', padding: '1px 5px', borderRadius: 3, fontSize: '0.55rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  {item.mediaType === 'tv' ? 'SERIES' : 'MOVIE'}
                </div>

                {item.mediaType === 'tv' && item.newEpisode && (
                  <div className={`new-episode-badge ${landscape ? 'is-landscape' : ''}`}>
                    New Episode
                  </div>
                )}

                {isRecentlyAdded(item) && (
                  <div className={`new-episode-badge recently-added-badge ${landscape ? 'is-landscape' : ''}`}>
                    Recently Added
                  </div>
                )}

                {/* Hover overlay */}
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'linear-gradient(0deg, rgba(10,10,15,0.97) 0%, rgba(10,10,15,0.5) 55%, rgba(10,10,15,0.05) 100%)',
                  opacity: hovered === item.id ? 1 : 0, transition: 'opacity 0.25s',
                  display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '0.6rem',
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.78rem', marginBottom: 2, lineHeight: 1.2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginBottom: '0.4rem' }}>
                    <Star size={9} style={{ fill: '#fbbf24', color: '#fbbf24' }} />
                    <span style={{ fontSize: '0.65rem', color: 'var(--fg2)' }}>{item.meta.replace('★ ', '')} · {item.year || '—'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button onClick={e => { e.stopPropagation(); goWatch(item) }}
                      style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--fg)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
                      <Play size={12} style={{ fill: 'var(--bg)', color: 'var(--bg)', marginLeft: 2 }} />
                    </button>
                    <button onClick={e => { e.stopPropagation(); toggleWatchlist(item); forceUpdate(v => v + 1) }}
                      style={{ width: 28, height: 28, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.4)', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--fg)', flexShrink: 0 }}>
                      {isInWatchlist(item.id, item.mediaType) ? <Check size={12} color="#4ade80" /> : <Plus size={12} />}
                    </button>
                    {onInfo && (
                      <button onClick={e => { e.stopPropagation(); onInfo(item) }}
                        style={{ width: 28, height: 28, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.4)', background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--fg)', marginLeft: 'auto', flexShrink: 0 }}>
                        <Info size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Right arrow */}
      <div className="row-nav-wrap row-nav-right" style={{ position: 'absolute', right: 0, top: 40, bottom: 0, zIndex: 10, display: 'flex', alignItems: 'center' }}>
        <button onClick={() => scroll(1)}
          className="row-nav-btn">
          <ChevronRight size={34} strokeWidth={2.6} />
        </button>
      </div>
    </section>
  )
}
