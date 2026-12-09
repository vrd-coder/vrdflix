import { useState, useEffect, useRef, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, X, Bell, ChevronDown, LogOut, User, Bookmark, Settings, Menu, Clock, ArrowUpRight, Star, CalendarDays } from 'lucide-react'
import { searchTmdb, type TmdbItem } from '../lib/tmdb'
import { getUser, clearUser, getNotifications, markAllRead, getUnreadCount } from '../lib/storage'
import MobileMenu from './MobileMenu'
import PosterImage from './PosterImage'
import AuthModal from './AuthModal'
import InfoModal from './InfoModal'
import type { User as UserType, Notification } from '../lib/storage'
import { isInstalledAppContext } from '../lib/appContext'
import { useInfoModalRoute } from '../hooks/useInfoModalRoute'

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

const isAnimeResult = (item: TmdbItem) => {
  return (
    item.mediaType === 'tv' &&
    item.originalLanguage === 'ja' &&
    item.genres?.includes('Animation')
  )
}

const getEnmaSearchUrl = (title: string) =>
  `https://www.enma.lol/search?keyword=${encodeURIComponent(title)}`

const cleanSearchMeta = (meta?: string) =>
  meta?.match(/\d+(?:\.\d+)?/)?.[0] || ''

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
  const [internalAuthOpen, setInternalAuthOpen] = useState(false)
  const [user, setUser] = useState<UserType | null>(null)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { info: internalInfo, openInfo: openInternalInfo, closeInfo: closeInternalInfo } = useInfoModalRoute()

  useEffect(() => {
    setUser(getUser())
    setNotifications(getNotifications())
    setUnread(getUnreadCount())
  }, [authVersion])

  useEffect(() => {
    const syncAccountState = () => {
      setUser(getUser())
      setNotifications(getNotifications())
      setUnread(getUnreadCount())
    }
    window.addEventListener('storage', syncAccountState)
    return () => window.removeEventListener('storage', syncAccountState)
  }, [])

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
    const term = query.trim()
    if (!term) { setResults([]); setSearching(false); return }
    let active = true
    setResults([])
    setSearching(true)
    const t = window.setTimeout(async () => {
      try {
        const matches = await searchTmdb(term)
        if (active) setResults(matches)
      } catch {
        if (active) setResults([])
      } finally {
        if (active) setSearching(false)
      }
    }, 240)
    return () => { active = false; window.clearTimeout(t) }
  }, [query])

  const closeSearch = () => { setSearchOpen(false); setQuery(''); setResults([]) }
  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const term = query.trim()
    if (!term) return
    const updated = [term, ...searchHistory.filter(h => h !== term)].slice(0, 8)
    setSearchHistory(updated)
    localStorage.setItem('vrdflix-search-history', JSON.stringify(updated))
    closeSearch()
    navigate(`/search?query=${encodeURIComponent(term)}`)
  }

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
  const requestAuth = () => {
    if (onAuthClick) onAuthClick()
    else setInternalAuthOpen(true)
  }

  const showInfo = (item: TmdbItem) => {
    if (onInfo) onInfo(item)
    else openInternalInfo(item)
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

  if (isAnimeResult(item)) {
    const url = getEnmaSearchUrl(item.title)
    window.open(url, '_blank', 'noopener,noreferrer')
    return
  }

  showInfo(item)
}

  const handleLogout = () => { clearUser(); setUser(null); setProfileOpen(false); window.location.reload() }

  const openNotifs = () => {
    if (!user) { requestAuth(); return }
    setNotifOpen(v => !v)
    setProfileOpen(false)
    markAllRead()
    setUnread(0)
  }

  const openMyList = () => {
    if (!user) { requestAuth(); return }
    setProfileOpen(false)
    setNotifOpen(false)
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
                { label: 'Sports', href: '/sports' },
                { label: 'Live TV', href: '/live-tv' },
                { label: 'Random Pick', href: '/random-pick' },
                { label: 'AI Mode', href: '/ai-mode' },
                { label: 'My List', action: openMyList },
                { label: 'Browse by Languages', href: '/browse-languages' },
                { label: 'Download', href: '/download' },
              ].filter(item => item.label !== 'Download' || !isInstalledAppContext()).map(({ label, href, external, action }, i) => (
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

            <Link to="/release-calendar" aria-label="Release calendar" title="Release calendar" style={{ color: '#e8c96a', display: 'flex', padding: 4 }}><CalendarDays size={18} /></Link>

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
                        {n.poster && <PosterImage src={n.poster} alt="" style={{ width: 40, height: 56, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />}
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
                <button onClick={requestAuth}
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
        <div className="search-overlay fade-in" onClick={e => { if (e.target === e.currentTarget) closeSearch() }}>
          <div className="search-shell">
            <form className="search-input-bar" onSubmit={handleSearchSubmit}>
              <Search size={20} />
              <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)}
                aria-label="Search movies, shows, and anime"
                placeholder="Search movies, series, people..." />
              {query && (
                <button type="button" className="search-icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
                  <X size={17} />
                </button>
              )}
              <button type="button" className="search-esc-btn" onClick={closeSearch}>ESC</button>
            </form>
            {!query && searchHistory.length > 0 && (
              <section className="search-panel search-history-panel">
                <div className="search-panel-title">
                  <Clock size={15} />
                  <span>Recent Searches</span>
                </div>

                <div className="search-history-list">
                  {searchHistory.map(term => (
                    <div key={term} className="search-history-row" onClick={() => { setQuery(term) }}>
                      <button type="button" className="search-history-term" onClick={() => { setQuery(term) }}>
                        {term}
                      </button>

                      <button
                        type="button"
                        className="search-history-remove"
                        onClick={e => {
                          e.stopPropagation()
                          removeHistory(term)
                        }}
                        aria-label={`Remove ${term} from search history`}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {searching && (
              <div className="search-status">
                <span />
                Searching...
              </div>
            )}
            {!searching && results.length > 0 && (
              <section className="search-panel search-results-panel">
                {results.map(item => {
                  const rating = cleanSearchMeta(item.meta)

                  return (
                    <button key={`${item.mediaType}-${item.id}`} onClick={() => handleResult(item)} className="search-result-row">
                      <span className="search-result-poster">
                        <PosterImage src={item.poster} alt={item.title} />
                      </span>
                      <div className="search-result-copy">
                        <div className="search-result-title">{item.title}</div>
                        <div className="search-result-meta">
                          <span>{item.year || 'New'}</span>
                          <span>{item.mediaType.toUpperCase()}</span>
                          {rating && (
                            <span className="search-rating">
                              <Star size={12} fill="currentColor" />
                              {rating}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="search-result-action">
                        {isAnimeResult(item) ? 'Open Enma' : 'More Info'}
                        <ArrowUpRight size={14} />
                      </span>
                    </button>
                  )
                })}
              </section>
            )}
            {!searching && query.trim() && results.length === 0 && (
              <div className="search-status search-no-results">
                No quick matches. Press Enter to see full search results.
              </div>
            )}
          </div>
        </div>
      )}
      {mobileMenuOpen && <MobileMenu onClose={() => setMobileMenuOpen(false)} onAuthClick={() => { setMobileMenuOpen(false); requestAuth() }} />}
      {!onInfo && internalInfo && <InfoModal id={internalInfo.id} type={internalInfo.type} onClose={closeInternalInfo} />}
      {!onAuthClick && internalAuthOpen && <AuthModal onClose={() => setInternalAuthOpen(false)} onSuccess={() => { setInternalAuthOpen(false); setUser(getUser()); setNotifications(getNotifications()); setUnread(getUnreadCount()) }} />}
    </>
  )
}
