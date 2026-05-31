import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, X, Bell, ChevronDown, LogOut, User, Bookmark, Settings, Menu } from 'lucide-react'
import { searchTmdb, type TmdbItem } from '../lib/tmdb'
import { getUser, clearUser, getNotifications, markAllRead, getUnreadCount } from '../lib/storage'
import MobileMenu from './MobileMenu'
import type { User as UserType, Notification } from '../lib/storage'

// Logo component — uses image if available, fallback to text
function Logo() {
  return (
    <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
      <img src="/logo.png" alt="VRDFLIX" style={{ height: 68, width: 'auto', objectFit: 'contain', marginTop: 2 }}
        onError={e => {
          const el = e.currentTarget
          el.style.display = 'none'
          const next = el.nextElementSibling as HTMLElement
          if (next) next.style.display = 'flex'
        }} />
      <div style={{ display: 'none', alignItems: 'baseline', gap: 1 }}>
        <span style={{ fontFamily: "'Bebas Neue'", fontSize: '1.9rem', color: 'var(--red)' }}>VRD</span>
        <span style={{ fontFamily: "'Bebas Neue'", fontSize: '1.9rem', color: 'var(--fg)', letterSpacing: '2px' }}>FLIX</span>
      </div>
    </Link>
  )
}

interface Props {
  onAuthClick?: () => void
  onInfo?: (item: TmdbItem) => void
  authVersion?: number
}

export default function Navbar({ onAuthClick, onInfo, authVersion }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<TmdbItem[]>([])
  const [searchHistory, setSearchHistory] = useState<string[]>([])
  const [searching, setSearching] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<UserType | null>(null)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    setUser(getUser())
    setNotifications(getNotifications())
    setUnread(getUnreadCount())
  }, [authVersion])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (searchOpen) setTimeout(() => inputRef.current?.focus(), 50)
  }, [searchOpen])

useEffect(() => {
  const handleEsc = (
    e: KeyboardEvent
  ) => {
    if (
      e.key ===
      'Escape'
    ) {
      closeSearch()
    }
  }

  window.addEventListener(
    'keydown',
    handleEsc
  )

  return () => {
    window.removeEventListener(
      'keydown',
      handleEsc
    )
  }
}, [])

  useEffect(() => {
  const saved = localStorage.getItem('vrdflix-search-history')

  if (saved) {
    setSearchHistory(JSON.parse(saved))
  }
}, [])

  useEffect(() => {
    if (!query.trim()) { setResults([]); return }
    const t = setTimeout(async () => {
      setSearching(true)
      try { setResults(await searchTmdb(query)) } catch { setResults([]) }
      finally { setSearching(false) }
    }, 350)
    return () => clearTimeout(t)
  }, [query])

  const closeSearch = () => { setSearchOpen(false); setQuery(''); setResults([]) }
const removeHistory = (term: string) => {
  const updated = searchHistory.filter(
    h => h !== term
  )

  setSearchHistory(updated)

  localStorage.setItem(
    'vrdflix-search-history',
    JSON.stringify(updated)
  )
}
  const handleResult = (item: TmdbItem) => {
  const updated = [
    item.title,
    ...searchHistory.filter(h => h !== item.title)
  ].slice(0, 8)

  setSearchHistory(updated)

  localStorage.setItem(
    'vrdflix-search-history',
    JSON.stringify(updated)
  )

  closeSearch()

  if (onInfo) onInfo(item)
  else if (item.mediaType === 'movie') {
    navigate(`/watch/movie/${item.id}`)
  } else {
    navigate(`/watch/tv/${item.id}/1/1`)
  }
}

  const handleLogout = () => { clearUser(); setUser(null); setProfileOpen(false); window.location.reload() }

  const openNotifs = () => {
    if (!user) { onAuthClick?.(); return }
    setNotifOpen(v => !v)
    setProfileOpen(false)
    markAllRead()
    setUnread(0)
  }

  const openMyList = () => {
    if (!user) { onAuthClick?.(); return }
    navigate('/my-list')
  }

  const timeAgo = (ms: number) => {
    const diff = Date.now() - ms
    if (diff < 60000) return 'just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return `${Math.floor(diff / 86400000)}d ago`
  }

  return (
    <>
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        background: scrolled ? 'var(--glass)' : 'linear-gradient(180deg, rgba(10,10,15,0.95) 0%, transparent 100%)',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? '1px solid var(--border)' : 'none',
        transition: 'all 0.3s ease', padding: '0 clamp(1rem, 4vw, 3rem)',
      }}>
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <Logo />
            <ul className="nav-desktop" style={{ display: 'flex', gap: '1.25rem', listStyle: 'none', margin: 0 }}>
              {[
                { label: 'Home', href: '/' },
                { label: 'TV Shows', href: '/tv-shows' },
                { label: 'Movies', href: '/movies' },
                { label: 'Anime', href: 'https://www.enma.lol/', external: true },
                { label: 'My List', action: openMyList },
                { label: 'Browse by Languages', href: '/browse-languages' },
              ].map(({ label, href, external, action }, i) => (
                <li key={label}>
                  {action ? (
                    <button onClick={action}
                      style={{ background: 'none', border: 'none', color: 'var(--fg2)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer', fontFamily: "'Outfit'", transition: 'color 0.2s' }}
                      onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
                      onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg2)')}>
                      {label}
                    </button>
                  ) : (
                    <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}
                      style={{ color: i === 0 ? 'var(--fg)' : 'var(--fg2)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 500, transition: 'color 0.2s' }}
                      onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
                      onMouseLeave={e => (e.currentTarget.style.color = i === 0 ? 'var(--fg)' : 'var(--fg2)')}>
                      {label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button onClick={() => setSearchOpen(true)}
              style={{ background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4, transition: 'color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg2)')}>
              <Search size={19} />
            </button>

            {/* Notifications */}
            <div style={{ position: 'relative' }}>
              <button onClick={openNotifs}
                style={{ background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4, position: 'relative', transition: 'color 0.2s' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg2)')}>
                <Bell size={19} />
                {unread > 0 && (
                  <div style={{ position: 'absolute', top: 0, right: 0, width: 16, height: 16, background: 'var(--red)', borderRadius: '50%', fontSize: '0.6rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                    {unread > 9 ? '9+' : unread}
                  </div>
                )}
              </button>

              {notifOpen && user && (
                <div className="fade-in" style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, width: 340, background: 'rgba(20,20,28,0.98)', backdropFilter: 'blur(20px)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', boxShadow: '0 16px 48px rgba(0,0,0,0.8)', zIndex: 200 }}>
                  <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Notifications</span>
                  </div>
                  <div style={{ maxHeight: 360, overflowY: 'auto' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--fg3)', fontSize: '0.85rem' }}>
                        No notifications yet
                      </div>
                    ) : notifications.map(n => (
                      <div key={n.id} style={{ padding: '0.875rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.75rem', alignItems: 'flex-start', background: n.read ? 'none' : 'rgba(229,9,20,0.05)' }}>
                        {n.poster && <img src={n.poster} style={{ width: 40, height: 56, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.82rem', marginBottom: 2 }}>{n.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--fg2)', lineHeight: 1.4 }}>{n.message}</div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--fg3)', marginTop: 4 }}>{timeAgo(n.time)}</div>
                        </div>
                        {!n.read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--red)', flexShrink: 0, marginTop: 4 }} />}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div style={{ position: 'relative' }}>
              {user ? (
                <button onClick={() => { setProfileOpen(v => !v); setNotifOpen(false) }}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer' }}>
                  {user.profilePhoto ? (
                    <img src={user.profilePhoto} style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', border: '2px solid var(--red)' }} />
                  ) : (
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: user.avatar || 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.9rem', color: 'white', border: '2px solid transparent' }}>
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <ChevronDown size={14} color="var(--fg2)" style={{ transform: profileOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                </button>
              ) : (
                <button onClick={onAuthClick}
                  style={{ background: 'var(--red)', color: 'white', border: 'none', borderRadius: 7, padding: '0.4rem 1rem', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', transition: 'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--red2)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'var(--red)')}>
                  Sign In
                </button>
              )}

              {profileOpen && user && (
                <div className="fade-in" style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, background: 'rgba(20,20,28,0.98)', backdropFilter: 'blur(20px)', border: '1px solid var(--border)', borderRadius: 12, minWidth: 220, overflow: 'hidden', boxShadow: '0 16px 48px rgba(0,0,0,0.8)', zIndex: 200 }}>
                  {/* User info header */}
                  <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                   {user?.profilePhoto && user.profilePhoto !== 'null' ? ( <img src={user.profilePhoto} alt={user.name} referrerPolicy="no-referrer" style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', border: '2px solid var(--red)' }} /> ) : (
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: user.avatar || 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.1rem', color: 'white' }}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{user.name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--fg2)' }}>{user.email}</div>
                    </div>
                  </div>
                  <button onClick={() => { navigate('/profile'); setProfileOpen(false) }}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '0.65rem 1rem', background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.85rem', textAlign: 'left', transition: 'background 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.color = 'var(--fg)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--fg2)' }}>
                    <User size={14} /> My Profile
                  </button>
                  <button onClick={openMyList}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '0.65rem 1rem', background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.85rem', textAlign: 'left', transition: 'background 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.color = 'var(--fg)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--fg2)' }}>
                    <Bookmark size={14} /> My List
                  </button>
                  <button onClick={() => { navigate('/settings'); setProfileOpen(false) }}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '0.65rem 1rem', background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.85rem', textAlign: 'left', transition: 'background 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.color = 'var(--fg)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--fg2)' }}>
                    <Settings size={14} /> Settings
                  </button>
                  <div style={{ borderTop: '1px solid var(--border)' }}>
                    <button onClick={handleLogout}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '0.65rem 1rem', background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.85rem', textAlign: 'left', transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(248,113,113,0.08)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          {/* Hamburger - mobile only */}
            <button onClick={() => setMobileMenuOpen(true)} className="nav-mobile-only"
              style={{ background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', display: 'none', alignItems: 'center', justifyContent: 'center', padding: 4 }}>
              <Menu size={22} />
            </button>
          </div>
        </nav>
      </header>

      {/* Search overlay */}
      {searchOpen && (
        <div className="fade-in" onClick={e => { if (e.target === e.currentTarget) closeSearch() }}
          style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 80 }}>
          <div style={{ width: '100%', maxWidth: 640, padding: '0 1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 12, padding: '0.75rem 1rem', boxShadow: '0 0 0 1px rgba(229,9,20,0.3), 0 20px 60px rgba(0,0,0,0.5)' }}>
              <Search size={18} color="var(--fg3)" />
              <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search movies, shows, anime..."
                style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: 'var(--fg)', fontSize: '1rem', fontFamily: "'Outfit', sans-serif" }} />
              {query && <button onClick={() => setQuery('')} style={{ background: 'none', border: 'none', color: 'var(--fg3)', cursor: 'pointer' }}><X size={16} /></button>}
              <button onClick={closeSearch} style={{ background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>ESC</button>
            </div>
            {!query && searchHistory.length > 0 && (
  <div
    style={{
      marginTop: 10,
      background: 'var(--bg2)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      padding: '1rem'
    }}
  >
    <div
      style={{
        fontSize: '0.8rem',
        fontWeight: 700,
        marginBottom: '0.8rem',
        color: 'var(--fg2)'
      }}
    >
      Recent Searches
    </div>

    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
      }}
    >
      {searchHistory.map(term => (
       <div key={term} onClick={() => { setQuery(term) }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.04)', padding: '0.7rem 0.9rem', borderRadius: 8, cursor: 'pointer', transition: '0.2s' }} onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }} onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }} >
          <button onClick={() => { setQuery(term) }} style={{ background: 'none', border: 'none', color: 'var(--fg)', cursor: 'pointer', fontSize: '0.9rem', fontFamily: "'Outfit'", textAlign: 'left' }} > {term} </button>

          <button
            onClick={() => removeHistory(term)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--fg3)',
              cursor: 'pointer'
            }}
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  </div>
)}
            {searching && <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--fg2)' }}>Searching...</div>}
            {!searching && results.length > 0 && (
              <div style={{ marginTop: 8, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', maxHeight: '60vh', overflowY: 'auto' }}>
                {results.map(item => (
                  <button key={`${item.mediaType}-${item.id}`} onClick={() => handleResult(item)}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s', borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg3)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                    <img src={item.poster} alt={item.title} style={{ width: 40, height: 56, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--fg)' }}>{item.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--fg2)', marginTop: 2 }}>{item.year} · {item.mediaType.toUpperCase()} · {item.meta}</div>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--red)', fontWeight: 600, flexShrink: 0 }}>More Info</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {mobileMenuOpen && <MobileMenu onClose={() => setMobileMenuOpen(false)} onAuthClick={() => { setMobileMenuOpen(false); onAuthClick?.() }} />}
    </>
  )
}
