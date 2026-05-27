import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Save, LogOut, ArrowLeft, Film, Tv, Clock } from 'lucide-react'
import Navbar from '../components/Navbar'
import AuthModal from '../components/AuthModal'
import { getUser, setUser, clearUser, getWatchlist, getWatchHistory } from '../lib/storage'

const AVATAR_COLORS = ['#e50914','#ff6b35','#4ade80','#60a5fa','#a78bfa','#f472b6','#fbbf24','#34d399']

export default function ProfilePage() {
  const navigate = useNavigate()
  const [user, setUserState] = useState(getUser())
  const [showAuth, setShowAuth] = useState(false)
  const [authVersion, setAuthVersion] = useState(0)
  const [name, setName] = useState(user?.name || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [avatar, setAvatar] = useState(user?.avatar || AVATAR_COLORS[0])
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '')
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const watchlist = getWatchlist()
  const history = getWatchHistory()
  const moviesWatched = history.filter(h => h.mediaType === 'movie').length
  const showsWatched = history.filter(h => h.mediaType === 'tv').length
  const totalHours = Math.round(history.reduce((acc, h) => acc + (h.timestamp / 3600), 0))

  useEffect(() => {
    const u = getUser()
    setUserState(u)
    if (u) { setName(u.name); setBio(u.bio || ''); setAvatar(u.avatar); setProfilePhoto(u.profilePhoto || '') }
  }, [authVersion])

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => setProfilePhoto(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    if (!user) return
    const updated = { ...user, name, bio, avatar, profilePhoto }
    setUser(updated)
    setUserState(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleLogout = () => { clearUser(); navigate('/') }

  if (!user) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar onAuthClick={() => setShowAuth(true)} authVersion={authVersion} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', gap: '1.5rem', textAlign: 'center', padding: '2rem' }}>
        <div style={{ fontSize: '4rem' }}></div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Sign in to view your profile</h2>
        <button onClick={() => setShowAuth(true)}
          style={{ background: 'var(--red)', color: 'white', border: 'none', borderRadius: 8, padding: '0.7rem 2rem', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' }}>
          Sign In
        </button>
      </div>
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={() => { setShowAuth(false); setAuthVersion(v => v + 1) }} />}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar onAuthClick={() => setShowAuth(true)} authVersion={authVersion} />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: 'clamp(1.5rem, 4vw, 3rem)', paddingTop: '5rem' }}>
        {/* Back */}
        <button onClick={() => navigate(-1)}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--fg2)', cursor: 'pointer', fontFamily: "'Outfit'", fontSize: '0.875rem', marginBottom: '2rem', transition: 'color 0.2s' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--fg)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg2)')}>
          <ArrowLeft size={17} /> Back
        </button>

        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '2rem' }}>My Profile</h1>

        {/* Profile card */}
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', marginBottom: '1.5rem' }}>
          {/* Avatar area */}
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              {profilePhoto ? (
                <img src={profilePhoto} style={{ width: 90, height: 90, borderRadius: 16, objectFit: 'cover', border: '3px solid var(--red)' }} />
              ) : (
                <div style={{ width: 90, height: 90, borderRadius: 16, background: avatar, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '2.5rem', color: 'white', border: '3px solid transparent' }}>
                  {name.charAt(0).toUpperCase() || '?'}
                </div>
              )}
              <button onClick={() => fileRef.current?.click()}
                style={{ position: 'absolute', bottom: -6, right: -6, width: 28, height: 28, borderRadius: '50%', background: 'var(--red)', border: '2px solid var(--bg2)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Camera size={13} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} />
            </div>

            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: 2 }}>{user.name}</div>
              <div style={{ color: 'var(--fg2)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>{user.email}</div>
              {user.joinedAt && <div style={{ color: 'var(--fg3)', fontSize: '0.78rem' }}>Member since {new Date(user.joinedAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>}
            </div>
          </div>

          {/* Edit fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--fg2)', display: 'block', marginBottom: 6 }}>Display Name</label>
              <input value={name} onChange={e => setName(e.target.value)}
                style={{ width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.65rem 0.875rem', color: 'var(--fg)', fontFamily: "'Outfit'", fontSize: '0.9rem', outline: 'none', transition: 'border-color 0.2s' }}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--red)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')} />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--fg2)', display: 'block', marginBottom: 6 }}>Bio</label>
              <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3}
                placeholder="Tell us about yourself..."
                style={{ width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.65rem 0.875rem', color: 'var(--fg)', fontFamily: "'Outfit'", fontSize: '0.9rem', outline: 'none', resize: 'none', transition: 'border-color 0.2s' }}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--red)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')} />
            </div>

            {/* Avatar color picker */}
            {!profilePhoto && (
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--fg2)', display: 'block', marginBottom: 8 }}>Avatar Color</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {AVATAR_COLORS.map(c => (
                    <button key={c} onClick={() => setAvatar(c)}
                      style={{ width: 32, height: 32, borderRadius: 8, background: c, border: avatar === c ? '3px solid white' : '3px solid transparent', cursor: 'pointer', outline: 'none', transition: 'border-color 0.15s' }} />
                  ))}
                  {profilePhoto && (
                    <button onClick={() => setProfilePhoto('')}
                      style={{ fontSize: '0.72rem', color: 'var(--fg3)', background: 'none', border: '1px solid var(--border)', borderRadius: 6, padding: '0 8px', cursor: 'pointer', fontFamily: "'Outfit'" }}>
                      Remove photo
                    </button>
                  )}
                </div>
              </div>
            )}
            {profilePhoto && (
              <button onClick={() => setProfilePhoto('')}
                style={{ alignSelf: 'flex-start', fontSize: '0.78rem', color: '#f87171', background: 'none', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 6, padding: '4px 12px', cursor: 'pointer', fontFamily: "'Outfit'" }}>
                Remove profile photo
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button onClick={handleSave}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: saved ? '#4ade80' : 'var(--red)', color: 'white', border: 'none', borderRadius: 8, padding: '0.65rem 1.5rem', fontFamily: "'Outfit'", fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', transition: 'background 0.2s' }}>
              <Save size={15} /> {saved ? 'Saved!' : 'Save Changes'}
            </button>
            <button onClick={handleLogout}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(248,113,113,0.1)', color: '#f87171', border: '1px solid rgba(248,113,113,0.25)', borderRadius: 8, padding: '0.65rem 1.25rem', fontFamily: "'Outfit'", fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer' }}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {[
            { icon: <Film size={20} />, label: 'Movies Watched', value: moviesWatched },
            { icon: <Tv size={20} />, label: 'Shows Watched', value: showsWatched },
            { icon: <Clock size={20} />, label: 'Hours Watched', value: totalHours },
            { icon: <span style={{ fontSize: '1.25rem' }}>🔖</span>, label: 'In My List', value: watchlist.length },
          ].map(stat => (
            <div key={stat.label} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 12, padding: '1.25rem', textAlign: 'center' }}>
              <div style={{ color: 'var(--red)', marginBottom: '0.5rem', display: 'flex', justifyContent: 'center' }}>{stat.icon}</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1 }}>{stat.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--fg2)', marginTop: 4 }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={() => { setShowAuth(false); setAuthVersion(v => v + 1) }} />}
    </div>
  )
}
