import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, ChevronLeft, ChevronRight, X, RotateCcw } from 'lucide-react'
import { getWatchHistory, markHistoryDeleted } from '../lib/storage'
import type { WatchProgress } from '../lib/storage'
import PosterImage from './PosterImage'
import { auth } from '../lib/firebase'

import {
  saveCloudHistory
} from '../lib/cloud'

interface Props { version: number }

export default function ContinueWatching({ version }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [managing, setManaging] = useState(false)
  const navigate = useNavigate()

  const allItems = getWatchHistory()
  const items = allItems.filter(i => {
    const key = `${i.mediaType}-${i.id}`
    return !removed.has(key) && i.progress > 1 && i.progress < 98
  })

  if (!items.length) return null

  const scroll = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.75, behavior: 'smooth' })

 const removeItem = async (
  item: WatchProgress
) => {
  setRemoved(
    prev =>
      new Set([
        ...prev,
        `${item.mediaType}-${item.id}`
      ])
  )

  markHistoryDeleted(item)

  const updatedList =
    getWatchHistory().filter(
      i =>
        !(
          i.id === item.id &&
          i.mediaType ===
            item.mediaType
        )
    )

  localStorage.setItem(
    'vrdflix_history',
    JSON.stringify(updatedList)
  )

  window.dispatchEvent(
    new Event('storage')
  )

  if (auth.currentUser) {
    await saveCloudHistory(
      auth.currentUser.uid,
      updatedList
    )
  }
}

  const resetItem = async (
  item: WatchProgress
) => {
  const updatedList =
    getWatchHistory().filter(
      i =>
        !(
          i.id === item.id &&
          i.mediaType ===
            item.mediaType
        )
    )

  markHistoryDeleted(item)

  localStorage.setItem(
    'vrdflix_history',
    JSON.stringify(updatedList)
  )

  window.dispatchEvent(
    new Event('storage')
  )

  if (auth.currentUser) {
    await saveCloudHistory(
      auth.currentUser.uid,
      updatedList
    )
  }

  setRemoved(
    prev =>
      new Set([
        ...prev,
        `${item.mediaType}-${item.id}`
      ])
  )
}

  const handlePlay = (item: WatchProgress) => {
    if (managing) return
    if (item.mediaType === 'movie') navigate(`/watch/movie/${item.id}`)
    else navigate(`/watch/tv/${item.id}/${item.season || 1}/${item.episode || 1}`)
  }

  return (
    <section style={{ position: 'relative', padding: '0.5rem 0 1.25rem' }}>
      <div style={{ padding: '0 clamp(1rem, 4vw, 3rem)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <h2 style={{ fontSize: 'clamp(1rem, 2vw, 1.2rem)', fontWeight: 700 }}>Continue Watching</h2>
        <button onClick={() => setManaging(v => !v)}
          style={{ background: managing ? 'var(--red)' : 'rgba(255,255,255,0.08)', border: '1px solid var(--border)', color: managing ? 'white' : 'var(--fg2)', fontSize: '0.72rem', fontWeight: 600, padding: '2px 10px', borderRadius: 20, cursor: 'pointer', fontFamily: "'Outfit'", transition: 'all 0.2s' }}>
          {managing ? 'Done' : 'Manage'}
        </button>
      </div>

      {/* Left scroll */}
      <div style={{ position: 'absolute', left: 0, top: 40, bottom: 0, zIndex: 10, display: 'flex', alignItems: 'center' }}>
        <button onClick={() => scroll(-1)}
          style={{ background: 'linear-gradient(90deg, rgba(10,10,15,0.95), transparent)', border: 'none', color: 'var(--fg)', cursor: 'pointer', height: '100%', width: 52, display: 'flex', alignItems: 'center', paddingLeft: 6, opacity: 0, transition: 'opacity 0.2s' }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '1')} onMouseLeave={e => (e.currentTarget.style.opacity = '0')}>
          <div style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)', borderRadius: '50%', width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
            <ChevronLeft size={17} />
          </div>
        </button>
      </div>

      <div ref={ref} className="row-scroll"
        style={{ display: 'flex', gap: '0.625rem', overflowX: 'auto', padding: '0.5rem clamp(1rem, 4vw, 3rem)' }}>
        {items.map(item => {
          const key = `${item.mediaType}-${item.id}`
          const pct = item.duration
            ? Math.min(Math.round((item.timestamp / item.duration) * 100), 99)
            : Math.min(Math.max(Math.round(item.progress || 2), 2), 99)
          const isHov = hovered === key
          const label = item.mediaType === 'tv' && item.season && item.episode ? `S${item.season}E${item.episode}` : ''

          return (
            <div key={key}
              onMouseEnter={() => setHovered(key)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => handlePlay(item)}
              style={{
                position: 'relative', flexShrink: 0,
                width: 'clamp(180px, 20vw, 260px)',
                borderRadius: 8, overflow: 'hidden', cursor: managing ? 'default' : 'pointer',
                background: 'var(--bg3)',
                transform: isHov && !managing ? 'scale(1.04) translateY(-3px)' : 'scale(1)',
                transition: 'transform 0.25s, box-shadow 0.25s',
                boxShadow: isHov && !managing ? '0 12px 40px rgba(0,0,0,0.7)' : 'none',
              }}>

              {/* Backdrop */}
              <div style={{ aspectRatio: '16/9', overflow: 'hidden' }}>
                <PosterImage src={item.backdrop || item.poster} alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>

              {/* Red progress bar */}
              <div style={{ position: 'absolute', bottom: 42, left: 0, right: 0, height: 3, background: 'rgba(255,255,255,0.15)' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: 'var(--red)', borderRadius: 2 }} />
              </div>

              {/* Episode badge */}
              {label && (
                <div style={{ position: 'absolute', top: 7, left: 7, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', padding: '2px 7px', borderRadius: 4, fontSize: '0.68rem', fontWeight: 700 }}>
                  {label}
                </div>
              )}

              {/* Play overlay (not in manage mode) */}
              {isHov && !managing && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.35)' }}>
                  <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'rgba(255,255,255,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Play size={17} style={{ fill: '#0a0a0f', color: '#0a0a0f', marginLeft: 3 }} />
                  </div>
                </div>
              )}

              {/* Manage mode overlay */}
              {managing && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(2px)' }}>
                  <button onClick={e => { e.stopPropagation(); resetItem(item) }}
                    title="Reset progress"
                    style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', color: 'var(--fg)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <RotateCcw size={16} />
                  </button>
                  <button onClick={e => { e.stopPropagation(); removeItem(item) }}
                    title="Remove from list"
                    style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(229,9,20,0.15)', border: '1px solid rgba(229,9,20,0.4)', color: '#f87171', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <X size={16} />
                  </button>
                </div>
              )}

              {/* Title bar */}
              <div style={{ padding: '0.4rem 0.625rem 0.5rem', background: 'var(--bg3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.78rem', lineHeight: 1.2, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--fg3)', marginTop: 1 }}>{pct}% watched</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Right scroll */}
      <div style={{ position: 'absolute', right: 0, top: 40, bottom: 0, zIndex: 10, display: 'flex', alignItems: 'center' }}>
        <button onClick={() => scroll(1)}
          style={{ background: 'linear-gradient(270deg, rgba(10,10,15,0.95), transparent)', border: 'none', color: 'var(--fg)', cursor: 'pointer', height: '100%', width: 52, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 6, opacity: 0, transition: 'opacity 0.2s' }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '1')} onMouseLeave={e => (e.currentTarget.style.opacity = '0')}>
          <div style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)', borderRadius: '50%', width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
            <ChevronRight size={17} />
          </div>
        </button>
      </div>
    </section>
  )
}
