import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Play, Plus, Check, ThumbsUp, Star, Clock } from 'lucide-react'
import { getFullDetails } from '../lib/tmdb'
import { toggleWatchlist, isInWatchlist } from '../lib/storage'
import type { TmdbItem } from '../lib/tmdb'

interface Props { id: number; type: 'movie' | 'tv'; onClose: () => void }

export default function InfoModal({ id, type, onClose }: Props) {
  const [item, setItem] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [inList, setInList] = useState(false)
  const [playTrailer, setPlayTrailer] = useState(false)
  const navigate = useNavigate()
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setLoading(true)
    getFullDetails(id, type).then(d => {
      setItem(d)
      setInList(isInWatchlist(d.id, d.mediaType))
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [id, type])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const handlePlay = () => {
    onClose()
    if (type === 'movie') navigate(`/watch/movie/${id}`)
    else navigate(`/watch/tv/${id}/1/1`)
  }
  const handleToggleList = () => {
    if (!item) return
    const added = toggleWatchlist(item)
    setInList(added)
  }

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose() }}
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', overflowY: 'auto', padding: '2rem 1rem' }}>
      <div ref={scrollRef} className="fade-up"
        style={{ width: '100%', maxWidth: 860, background: '#181818', borderRadius: 12, overflow: 'hidden', position: 'relative', boxShadow: '0 0 0 1px var(--border), 0 32px 100px rgba(0,0,0,0.9)' }}>

        {/* Close */}
        <button onClick={onClose}
          style={{ position: 'absolute', top: 12, right: 12, zIndex: 10, background: '#181818', border: 'none', color: 'var(--fg)', cursor: 'pointer', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
          <X size={18} />
        </button>

        {loading ? (
          <div style={{ height: 480 }}>
            <div className="shimmer" style={{ height: 340, width: '100%' }} />
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="shimmer" style={{ height: 36, width: 280, borderRadius: 6 }} />
              <div className="shimmer" style={{ height: 16, width: '90%', borderRadius: 4 }} />
              <div className="shimmer" style={{ height: 16, width: '70%', borderRadius: 4 }} />
            </div>
          </div>
        ) : item && (
          <>
            {/* Hero banner */}
            <div style={{ position: 'relative', aspectRatio: '16/7', background: '#000' }}>
              {playTrailer && item.trailerKey ? (
                <iframe
                  src={`https://www.youtube.com/embed/${item.trailerKey}?autoplay=1&mute=0`}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  allow="autoplay; fullscreen"
                />
              ) : (
                <img src={item.backdrop || item.poster} alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }} />
              )}
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, #181818 0%, rgba(24,24,24,0.4) 50%, transparent 100%)' }} />

              {/* Title overlay */}
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1.5rem 2rem 1rem' }}>
                <h1 style={{ fontFamily: "'Bebas Neue'", fontSize: 'clamp(2.5rem, 5vw, 4rem)', letterSpacing: '0.04em', lineHeight: 0.95, marginBottom: '1rem', textShadow: '0 4px 24px rgba(0,0,0,0.8)' }}>
                  {item.title}
                </h1>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button onClick={handlePlay}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--fg)', color: 'var(--bg)', border: 'none', borderRadius: 6, padding: '0.55rem 1.25rem', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}>
                    <Play size={16} style={{ fill: 'currentColor' }} /> Play
                  </button>
                  <button onClick={handleToggleList}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: '50%', background: 'rgba(42,42,42,0.8)', border: '2px solid rgba(255,255,255,0.4)', cursor: 'pointer', color: 'var(--fg)' }}>
                    {inList ? <Check size={16} color="#4ade80" /> : <Plus size={16} />}
                  </button>
                  <button style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: '50%', background: 'rgba(42,42,42,0.8)', border: '2px solid rgba(255,255,255,0.4)', cursor: 'pointer', color: 'var(--fg)' }}>
                    <ThumbsUp size={15} />
                  </button>
                  {item.trailerKey && !playTrailer && (
                    <button onClick={() => setPlayTrailer(true)}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(42,42,42,0.8)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 6, padding: '0.5rem 1rem', fontFamily: "'Outfit'", fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', color: 'var(--fg)' }}>
                      ▶ Trailer
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '1rem 2rem 2rem', display: 'grid', gridTemplateColumns: '1fr auto', gap: '1.5rem' }}>
              {/* Left */}
              <div>
                {/* Meta row */}
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.875rem' }}>
                  {item.meta && <span style={{ color: '#4ade80', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}><Star size={13} style={{ fill: '#4ade80' }} /> {item.meta.replace('★ ', '')}</span>}
                  {item.year > 0 && <span style={{ color: 'var(--fg2)', fontSize: '0.875rem' }}>{item.year}</span>}
                  {item.runtime && <span style={{ color: 'var(--fg2)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 3 }}><Clock size={12} /> {Math.floor(item.runtime / 60)}h {item.runtime % 60}m</span>}
                  <span style={{ border: '1px solid var(--fg3)', color: 'var(--fg2)', padding: '1px 7px', borderRadius: 3, fontSize: '0.72rem' }}>{item.rating}</span>
                  {type === 'tv' && item.seasons && <span style={{ color: 'var(--fg2)', fontSize: '0.875rem' }}>{item.seasons.length} Season{item.seasons.length !== 1 ? 's' : ''}</span>}
                </div>
                {/* Overview */}
                <p style={{ color: 'rgba(240,240,248,0.9)', fontSize: '0.9rem', lineHeight: 1.65, marginBottom: '1rem' }}>{item.overview}</p>
              </div>

              {/* Right: metadata */}
              <div style={{ minWidth: 200, maxWidth: 240 }}>
                {item.cast?.length > 0 && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--fg2)', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--fg3)' }}>Cast: </span>{item.cast.slice(0, 4).join(', ')}
                  </p>
                )}
                {item.director && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--fg2)', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--fg3)' }}>Director: </span>{item.director}
                  </p>
                )}
                {item.genres?.length > 0 && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--fg2)', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--fg3)' }}>Genres: </span>{item.genres.join(', ')}
                  </p>
                )}
              </div>
            </div>

            {/* TV Season selector */}
            {type === 'tv' && item.seasons && (
              <div style={{ padding: '0 2rem 1.5rem' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '0.75rem' }}>Episodes</h3>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {item.seasons.map((s: any) => (
                    <button key={s.season} onClick={() => { onClose(); navigate(`/watch/tv/${id}/${s.season}/1`) }}
                      style={{ background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--fg)', padding: '0.4rem 1rem', borderRadius: 6, cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.85rem', fontWeight: 600, transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--red)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'var(--bg3)')}>
                      S{s.season} · {s.episodes} eps
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* More Like This */}
            {item.similar?.length > 0 && (
              <div style={{ padding: '0 2rem 2rem' }}>
                <h3 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1.1rem' }}>More Like This</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem' }}>
                  {item.similar.slice(0, 6).map((s: TmdbItem) => (
                    <div key={s.id} onClick={() => { onClose(); navigate(s.mediaType === 'movie' ? `/watch/movie/${s.id}` : `/watch/tv/${s.id}/1/1`) }}
                      style={{ background: 'var(--bg3)', borderRadius: 8, overflow: 'hidden', cursor: 'pointer', transition: 'transform 0.2s', border: '1px solid var(--border)' }}
                      onMouseEnter={e => ((e.currentTarget as HTMLElement).style.transform = 'scale(1.03)')}
                      onMouseLeave={e => ((e.currentTarget as HTMLElement).style.transform = 'scale(1)')}>
                      <img src={s.poster} alt={s.title} style={{ width: '100%', aspectRatio: '2/3', objectFit: 'cover', display: 'block' }} />
                      <div style={{ padding: '0.5rem 0.625rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.8rem', marginBottom: 2, lineHeight: 1.2 }}>{s.title}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--fg2)' }}>{s.year} · {s.meta}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
