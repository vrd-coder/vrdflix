import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { getGenreCatalog } from '../lib/tmdb'
import type { TmdbItem } from '../lib/tmdb'

interface Props {
  title: string
  genreId: number
  type: 'movie' | 'tv'
  onClose: () => void
  onSelect: (item: TmdbItem) => void
}

export default function ExploreModal({ title, genreId, type, onClose, onSelect }: Props) {
  const [items, setItems] = useState<TmdbItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    getGenreCatalog(genreId, type).then(d => { setItems(d); setLoading(false) })
    return () => { document.body.style.overflow = '' }
  }, [genreId, type])

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose() }}
      style={{ position: 'fixed', inset: 0, zIndex: 250, background: 'rgba(0,0,0,0.92)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', overflowY: 'auto', padding: '2rem 1rem' }}>
      <div className="fade-up" style={{ width: '100%', maxWidth: 1100, background: '#181818', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', boxShadow: '0 32px 100px rgba(0,0,0,0.9)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem 2rem', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'var(--bg3)', border: 'none', color: 'var(--fg2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: '50%' }}><X size={18} /></button>
        </div>

        {/* Grid */}
        <div style={{ padding: '1.5rem 2rem 2rem' }}>
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem' }}>
              {Array.from({ length: 20 }).map((_, i) => (
                <div key={i} className="shimmer" style={{ aspectRatio: '2/3', borderRadius: 8, animationDelay: `${i * 0.03}s` }} />
              ))}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem' }}>
              {items.map(item => (
                <div key={item.id} onClick={() => onSelect(item)}
                  style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', cursor: 'pointer', background: 'var(--bg3)', transition: 'transform 0.2s, box-shadow 0.2s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1.04)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 32px rgba(0,0,0,0.6)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none' }}>
                  <img src={item.poster} alt={item.title} loading="lazy"
                    style={{ width: '100%', aspectRatio: '2/3', objectFit: 'cover', display: 'block' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(10,10,15,0.9) 0%, transparent 50%)', opacity: 0, transition: 'opacity 0.2s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '0' }}>
                    <div style={{ position: 'absolute', bottom: 0, padding: '0.5rem', width: '100%' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.75rem', lineHeight: 1.2 }}>{item.title}</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--fg2)' }}>{item.year} · {item.meta}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
