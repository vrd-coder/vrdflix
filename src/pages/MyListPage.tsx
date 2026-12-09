import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Play, Trash2 } from 'lucide-react'
import Navbar from '../components/Navbar'
import InfoModal from '../components/InfoModal'
import AuthModal from '../components/AuthModal'
import { getUser, getWatchlist, toggleWatchlist } from '../lib/storage'
import type { TmdbItem } from '../lib/tmdb'
import PosterImage from '../components/PosterImage'
import { useInfoModalRoute } from '../hooks/useInfoModalRoute'

export default function MyListPage() {
  const [user, setUser] = useState(getUser())
  const [watchlist, setWatchlist] = useState<TmdbItem[]>([])
  const { info, openInfo, closeInfo } = useInfoModalRoute()
  const [showAuth, setShowAuth] = useState(false)
  const [authVersion, setAuthVersion] = useState(0)
  const [hovered, setHovered] = useState<string | null>(null)
  const navigate = useNavigate()

 useEffect(() => {
  const sync = () => {
    const u = getUser()

    setUser(u)

    if (u) {
      setWatchlist(
        getWatchlist()
      )
    } else {
      setWatchlist([])
    }
  }

  sync()

  window.addEventListener(
    'storage',
    sync
  )

  return () =>
    window.removeEventListener(
      'storage',
      sync
    )
}, [authVersion])

  const remove = (item: TmdbItem, e: React.MouseEvent) => {
    e.stopPropagation()
    toggleWatchlist(item)
    setWatchlist(getWatchlist())
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar onAuthClick={() => setShowAuth(true)} authVersion={authVersion}
        onInfo={openInfo} />

      <div style={{ padding: 'clamp(1.5rem, 4vw, 3rem)', paddingTop: '5rem', maxWidth: 1200, margin: '0 auto' }}>
        <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.5rem)', fontWeight: 800, marginBottom: '0.5rem' }}>My List</h1>
        <p style={{ color: 'var(--fg2)', fontSize: '0.9rem', marginBottom: '2rem' }}>
          {user ? `${watchlist.length} saved title${watchlist.length !== 1 ? 's' : ''}` : 'Sign in to see your saved movies and TV shows'}
        </p>

        {!user ? (
          /* Not signed in */
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', gap: '1.5rem', textAlign: 'center' }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--bg3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Lock size={32} color="var(--fg3)" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem' }}>Authentication is Required</h2>
              <p style={{ color: 'var(--fg2)', maxWidth: 380 }}>You need to be signed in to access your personal list of movies and TV shows.</p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setShowAuth(true)}
                style={{ background: 'var(--red)', color: 'white', border: 'none', borderRadius: 8, padding: '0.7rem 1.75rem', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' }}>
                Sign In
              </button>
              <button onClick={() => setShowAuth(true)}
                style={{ background: 'var(--bg3)', color: 'var(--fg)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.7rem 1.75rem', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' }}>
                Create Account
              </button>
            </div>
          </div>
        ) : watchlist.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', gap: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '4rem' }}></div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>Your list is empty</h2>
            <p style={{ color: 'var(--fg2)', maxWidth: 320 }}>Add movies and shows by clicking the + button on any title.</p>
            <button onClick={() => navigate('/')}
              style={{ background: 'var(--red)', color: 'white', border: 'none', borderRadius: 8, padding: '0.65rem 1.5rem', fontFamily: "'Outfit'", fontWeight: 700, cursor: 'pointer', marginTop: '0.5rem' }}>
              Browse Titles
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.75rem' }}>
            {watchlist.map(item => {
              const key = `${item.mediaType}-${item.id}`
              const isHov = hovered === key
              return (
                <div key={key}
                  onMouseEnter={() => setHovered(key)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => openInfo(item)}
                  style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', cursor: 'pointer', background: 'var(--bg3)', transform: isHov ? 'scale(1.04)' : 'scale(1)', transition: 'transform 0.2s', boxShadow: isHov ? '0 8px 32px rgba(0,0,0,0.6)' : 'none' }}>
                  <PosterImage src={item.poster} alt={item.title} style={{ width: '100%', aspectRatio: '2/3', objectFit: 'cover', display: 'block' }} />

                  {/* Type badge */}
                  <div style={{ position: 'absolute', top: 8, left: 8, background: item.mediaType === 'tv' ? 'rgba(229,9,20,0.85)' : 'rgba(30,30,50,0.85)', backdropFilter: 'blur(4px)', padding: '2px 6px', borderRadius: 4, fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    {item.mediaType === 'tv' ? 'SERIES' : 'MOVIE'}
                  </div>

                  {/* Hover overlay */}
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(10,10,15,0.95) 0%, transparent 50%)', opacity: isHov ? 1 : 0, transition: 'opacity 0.2s', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '0.625rem' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.78rem', marginBottom: '0.4rem', lineHeight: 1.2 }}>{item.title}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={e => { e.stopPropagation(); navigate(item.mediaType === 'movie' ? `/watch/movie/${item.id}` : `/watch/tv/${item.id}/1/1`) }}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, background: 'var(--fg)', color: 'var(--bg)', border: 'none', borderRadius: 5, padding: '0.35rem', cursor: 'pointer', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.72rem' }}>
                        <Play size={11} style={{ fill: 'currentColor' }} /> Play
                      </button>
                      <button onClick={e => remove(item, e)}
                        style={{ width: 28, height: 28, borderRadius: 5, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#f87171', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {info && <InfoModal id={info.id} type={info.type} onClose={() => { closeInfo(); setWatchlist(getWatchlist()) }} />}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={() => { setShowAuth(false); setAuthVersion(v => v + 1); setUser(getUser()); setWatchlist(getWatchlist()) }} />}
    </div>
  )
}
