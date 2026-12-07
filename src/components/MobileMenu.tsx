import { Link } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import { X, Home, Film, Tv, Star, Bookmark, User, LogOut, ExternalLink, Languages, Settings, Trophy, Shuffle, Radio, Sparkles, Download } from 'lucide-react'
import { getUser, clearUser } from '../lib/storage'
import { isInstalledAppContext } from '../lib/appContext'

interface Props {
  onClose: () => void
  onAuthClick: () => void
}

export default function MobileMenu({ onClose, onAuthClick }: Props) {
  const navigate = useNavigate()
  const user = getUser()

  const go = (path: string) => { navigate(path); onClose() }
  const logout = () => { clearUser(); onClose(); window.location.reload() }

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose() }}
      style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}>
      <div className="fade-in"
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 280, background: '#0f0f16', borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <img src="/logo.png" alt="VRDFLIX" style={{ height: 28, objectFit: 'contain' }}
              onError={e => { e.currentTarget.style.display = 'none'; const n = e.currentTarget.nextElementSibling as HTMLElement; if (n) n.style.display = 'flex' }} />
            <div style={{ display: 'none', alignItems: 'baseline', gap: 1 }}>
              <span style={{ fontFamily: "'Bebas Neue'", fontSize: '1.3rem', color: 'var(--red)' }}>VRD</span>
              <span style={{ fontFamily: "'Bebas Neue'", fontSize: '1.3rem', color: 'var(--fg)', letterSpacing: '2px' }}>FLIX</span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', padding: 4 }}><X size={20} /></button>
        </div>

        {/* User section */}
        {user ? (
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {user.profilePhoto ? (
              <img src={user.profilePhoto} style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '2px solid var(--red)', flexShrink: 0 }} />
            ) : (
              <div style={{ width: 44, height: 44, borderRadius: 10, background: user.avatar || 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem', color: 'white', flexShrink: 0 }}>
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div style={{ fontWeight: 700 }}>{user.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--fg2)' }}>{user.email}</div>
            </div>
          </div>
        ) : (
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
            <button onClick={() => { onAuthClick(); onClose() }}
              style={{ width: '100%', background: 'var(--red)', color: 'white', border: 'none', borderRadius: 8, padding: '0.65rem', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}>
              Sign In / Create Account
            </button>
          </div>
        )}

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '0.5rem 0' }}>
          {[
  {
    icon: <Home size={18} />,
    label: 'Home',
    action: () => go('/')
  },

  {
    icon: <Film size={18} />,
    label: 'Movies',
    action: () => go('/movies')
  },

  {
    icon: <Tv size={18} />,
    label: 'TV Shows',
    action: () => go('/tv-shows')
  },

  {
    icon: <Star size={18} />,
    label: 'Anime',

    action: () => {
      window.open(
        'https://www.enma.lol/',
        '_blank'
      )

      onClose()
    },

    external: true
  },

  {
    icon: <Trophy size={18} />,
    label: 'Sports',
    action: () => go('/sports')
  },

  {
    icon: <Radio size={18} />,
    label: 'Live TV',
    action: () => go('/live-tv')
  },

  {
    icon: <Shuffle size={18} />,
    label: 'Random Pick',
    action: () => go('/random-pick')
  },

  {
    icon: <Sparkles size={18} />,
    label: 'AI Mode',
    action: () => go('/ai-mode')
  },

  {
    icon: <Bookmark size={18} />,
    label: 'My List',
    action: () => go('/my-list')
  },

  {
    icon: <Languages size={18} />,
    label: 'Browse by Languages',
    action: () => go('/browse-languages')
  },
  {
    icon: <Download size={18} />,
    label: 'Download',
    action: () => go('/download')
  },
].filter(item => item.label !== 'Download' || !isInstalledAppContext()).map(({ icon, label, action, external }) => (
            <button key={label} onClick={action}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '0.8rem 1.25rem', background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.95rem', fontWeight: 500, textAlign: 'left', transition: 'background 0.15s, color 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.color = 'var(--fg)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--fg2)' }}>
              <span style={{ color: 'var(--fg3)' }}>{icon}</span>
              {label}
              {external && <ExternalLink size={13} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
            </button>
          ))}
        </nav>

        {/* Bottom actions */}
        {user && (
          <div style={{ borderTop: '1px solid var(--border)', padding: '0.5rem 0' }}>
            <button onClick={() => go('/profile')}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '0.8rem 1.25rem', background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.95rem', textAlign: 'left' }}>
              <User size={18} color="var(--fg3)" /> My Profile
            </button>
            <button onClick={() => go('/settings')}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '0.8rem 1.25rem', background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.95rem', textAlign: 'left' }}>
              <Settings size={18} color="var(--fg3)" /> Settings
            </button>
            <button onClick={logout}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '0.8rem 1.25rem', background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.95rem', textAlign: 'left' }}>
              <LogOut size={18} /> Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
