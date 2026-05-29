import { useState } from 'react'

import {
  X,
  Eye,
  EyeOff
} from 'lucide-react'

import { setUser } from '../lib/storage'

import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth'

import {
  auth,
  googleProvider
} from '../lib/firebase'

import {
  getCloudWatchlist,
  getCloudHistory,
  getCloudServers, 
  getCloudSearchHistory
} from '../lib/cloud'

interface Props {
  onClose: () => void
  onSuccess: () => void
}

function Logo() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center'
      }}
    >
      <img
        src="/logo.png"
        alt="VRDFLIX"
        style={{
          height: 52,
          width: 'auto',
          objectFit: 'contain'
        }}
        onError={e => {
          e.currentTarget.style.display =
            'none'

          const n =
            e.currentTarget
              .nextElementSibling as HTMLElement

          if (n)
            n.style.display = 'flex'
        }}
      />

      <div
        style={{
          display: 'none',
          alignItems: 'baseline',
          gap: 1
        }}
      >
        <span
          style={{
            fontFamily:
              "'Bebas Neue'",
            fontSize: '1.6rem',
            color: 'var(--red)'
          }}
        >
          VRD
        </span>

        <span
          style={{
            fontFamily:
              "'Bebas Neue'",
            fontSize: '1.6rem',
            color: 'var(--fg)',
            letterSpacing: '3px'
          }}
        >
          FLIX
        </span>
      </div>
    </div>
  )
}

export default function AuthModal({
  onClose,
  onSuccess
}: Props) {
  const [mode, setMode] =
    useState<'login' | 'signup'>(
      'login'
    )

  const [name, setName] =
    useState('')

  const [email, setEmail] =
    useState('')

  const [password, setPassword] =
    useState('')

  const [showPw, setShowPw] =
    useState(false)

  const [error, setError] =
    useState('')

  const avatarColors = [
    '#e50914',
    '#ff6b35',
    '#4ade80',
    '#60a5fa',
    '#a78bfa',
    '#f472b6'
  ]

  const avatarColor =
    avatarColors[
      email.length %
        avatarColors.length
    ]

  const submit = async () => {
    try {
      setError('')

      if (!email || !password) {
        setError(
          'Please fill all fields'
        )
        return
      }

      if (
        mode === 'signup' &&
        !name
      ) {
        setError(
          'Please enter your name'
        )
        return
      }

      if (password.length < 6) {
        setError(
          'Password must be at least 6 characters'
        )
        return
      }

      if (mode === 'login') {
        const cred =
          await signInWithEmailAndPassword(
            auth,
            email,
            password
          )

        const watchlist =
          await getCloudWatchlist(
            cred.user.uid
          )

       const history =
  await getCloudHistory(
    cred.user.uid
  )

const servers =
  await getCloudServers(
    cred.user.uid
  )

const searches =
  await getCloudSearchHistory(
    cred.user.uid
  )

if (watchlist.length) {
  localStorage.setItem(
    'vrdflix_watchlist',
    JSON.stringify(watchlist)
  )
}

if (history.length) {
  localStorage.setItem(
    'vrdflix_history',
    JSON.stringify(history)
  )
}

if (searches.length) {
  localStorage.setItem(
    'vrdflix_searches',
    JSON.stringify(searches)
  )
}

Object.entries(
  servers || {}
).forEach(
  ([key, value]) => {
    localStorage.setItem(
      key,
      String(value)
    )
  }
)

        setUser({
          name:
            cred.user.displayName ||
            'User',

          email:
            cred.user.email || '',

          avatar:
            avatarColor,

          profilePhoto:
            cred.user.photoURL ||
            ''
        })
      } else {
        const cred =
          await createUserWithEmailAndPassword(
            auth,
            email,
            password
          )

        await updateProfile(
          cred.user,
          {
            displayName: name
          }
        )

        setUser({
          name,
          email,
          avatar:
            avatarColor,

          profilePhoto:
            cred.user.photoURL ||
             '',

          joinedAt:
            Date.now()
        })
      }

      onSuccess()
    } catch (err: any) {
      if (
        err.code ===
        'auth/user-not-found'
      ) {
        setError(
          'Account does not exist. Please sign up first.'
        )
      } else if (
        err.code ===
        'auth/wrong-password'
      ) {
        setError(
          'Incorrect password.'
        )
      } else if (
        err.code ===
        'auth/email-already-in-use'
      ) {
        setError(
          'Account already exists. Please sign in.'
        )
      } else if (
        err.code ===
        'auth/invalid-email'
      ) {
        setError(
          'Invalid email address.'
        )
      } else {
        setError(
          'Something went wrong.'
        )
      }
    }
  }

  return (
    <div
      onClick={e => {
        if (
          e.target === e.currentTarget
        )
          onClose()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 300,
        background:
          'rgba(0,0,0,0.85)',
        backdropFilter:
          'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent:
          'center',
        padding: '1rem'
      }}
    >
      <div
        className="fade-up"
        style={{
          width: '100%',
          maxWidth: 460,
          background:
            'rgba(20,20,28,0.98)',
          border:
            '1px solid var(--border)',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow:
            '0 24px 80px rgba(0,0,0,0.8)'
        }}
      >
        <div
          style={{
            padding:
              '1.5rem 1.5rem 0',
            display: 'flex',
            justifyContent:
              'space-between',
            alignItems: 'center'
          }}
        >
          <Logo />

          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color:
                'var(--fg2)',
              cursor: 'pointer'
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div
          style={{
            padding:
              '1.25rem 1.5rem 1.5rem'
          }}
        >
          <h2
            style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              marginBottom:
                '0.25rem'
            }}
          >
            {mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </h2>

          <p
            style={{
              color: 'var(--fg2)',
              fontSize: '0.85rem',
              marginBottom:
                '1.5rem'
            }}
          >
            {mode === 'login'
              ? 'Welcome back! Sign in to continue.'
              : 'Join VRDFLIX and start streaming.'}
          </p>

          <div
            style={{
              display: 'flex',
              background:
                'var(--bg3)',
              borderRadius: 10,
              padding: 4,
              marginBottom:
                '1.25rem'
            }}
          >
            {(
              [
                'login',
                'signup'
              ] as const
            ).map(m => (
              <button
                key={m}
                onClick={() => {
                  setMode(m)
                  setError('')
                }}
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  borderRadius: 8,
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily:
                    "'Outfit'",
                  fontWeight: 600,
                  fontSize:
                    '0.875rem',
                  transition:
                    'all 0.2s',

                  background:
                    mode === m
                      ? 'var(--fg)'
                      : 'transparent',

                  color:
                    mode === m
                      ? 'var(--bg)'
                      : 'var(--fg2)'
                }}
              >
                {m === 'login'
                  ? 'Sign In'
                  : 'Sign Up'}
              </button>
            ))}
          </div>

          <button
            onClick={async () => {
              try {
                const result =
                  await signInWithPopup(
                    auth,
                    googleProvider
                  )

                const user =
                  result.user

                const watchlist =
                  await getCloudWatchlist(
                    user.uid
                  )

               const history =
  await getCloudHistory(
    user.uid
  )

const servers =
  await getCloudServers(
    user.uid
  )

const searches =
  await getCloudSearchHistory(
    user.uid
  )

if (watchlist.length) {
  localStorage.setItem(
    'vrdflix_watchlist',
    JSON.stringify(watchlist)
  )
}

if (history.length) {
  localStorage.setItem(
    'vrdflix_history',
    JSON.stringify(history)
  )
}

if (searches.length) {
  localStorage.setItem(
    'vrdflix_searches',
    JSON.stringify(searches)
  )
}

Object.entries(
  servers || {}
).forEach(
  ([key, value]) => {
    localStorage.setItem(
      key,
      String(value)
    )
  }
)

                setUser({
                  name:
                    user.displayName ||
                    'User',

                  email:
                    user.email || '',

                  avatar:
                    avatarColor,

                  profilePhoto:
                    user.photoURL ||
                    '',

                  joinedAt:
                    Date.now()
                })

                onSuccess()
              } catch (err: any) {
                if (
                  err.code ===
                  'auth/popup-closed-by-user'
                ) {
                  setError(
                    'Google sign in cancelled.'
                  )
                } else {
                  setError(
                    'Google sign in failed.'
                  )
                }
              }
            }}
            style={{
              width: '100%',
              background: 'white',
              color: '#111',
              border: 'none',
              borderRadius: 8,
              padding: '0.75rem',
              fontFamily:
                "'Outfit'",
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              marginBottom:
                '1rem'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems:
                  'center',
                justifyContent:
                  'center',
                gap: '0.7rem'
              }}
            >
              <img
                src="https://www.google.com/favicon.ico"
                alt="Google"
                style={{
                  width: 18,
                  height: 18
                }}
              />

              <span>
                Continue with Google
              </span>
            </div>
          </button>

          <div
            style={{
              display: 'flex',
              flexDirection:
                'column',
              gap: '0.75rem'
            }}
          >
            {mode === 'signup' && (
              <div>
                <label
                  style={{
                    fontSize:
                      '0.78rem',
                    fontWeight: 600,
                    color:
                      'var(--fg2)',
                    display:
                      'block',
                    marginBottom: 4
                  }}
                >
                  Name
                </label>

                <input
                  value={name}
                  onChange={e =>
                    setName(
                      e.target.value
                    )
                  }
                  placeholder="Your name"
                  style={{
                    width: '100%',
                    background:
                      'var(--bg3)',
                    border:
                      '1px solid var(--border)',
                    borderRadius: 8,
                    padding:
                      '0.65rem 0.875rem',
                    color:
                      'var(--fg)',
                    fontFamily:
                      "'Outfit'",
                    fontSize:
                      '0.9rem',
                    outline:
                      'none'
                  }}
                />
              </div>
            )}

            <div>
              <label
                style={{
                  fontSize:
                    '0.78rem',
                  fontWeight: 600,
                  color:
                    'var(--fg2)',
                  display: 'block',
                  marginBottom: 4
                }}
              >
                Email
              </label>

              <input
                value={email}
                onChange={e =>
                  setEmail(
                    e.target.value
                  )
                }
                type="email"
                placeholder="you@email.com"
                style={{
                  width: '100%',
                  background:
                    'var(--bg3)',
                  border:
                    '1px solid var(--border)',
                  borderRadius: 8,
                  padding:
                    '0.65rem 0.875rem',
                  color:
                    'var(--fg)',
                  fontFamily:
                    "'Outfit'",
                  fontSize:
                    '0.9rem',
                  outline:
                    'none'
                }}
              />
            </div>

            <div>
              <label
                style={{
                  fontSize:
                    '0.78rem',
                  fontWeight: 600,
                  color:
                    'var(--fg2)',
                  display: 'block',
                  marginBottom: 4
                }}
              >
                Password
              </label>

              <div
                style={{
                  position:
                    'relative'
                }}
              >
                <input
                  value={password}
                  onChange={e =>
                    setPassword(
                      e.target.value
                    )
                  }
                  type={
                    showPw
                      ? 'text'
                      : 'password'
                  }
                  placeholder="••••••••"
                  onKeyDown={e =>
                    e.key ===
                      'Enter' &&
                    submit()
                  }
                  style={{
                    width: '100%',
                    background:
                      'var(--bg3)',
                    border:
                      '1px solid var(--border)',
                    borderRadius: 8,
                    padding:
                      '0.65rem 2.5rem 0.65rem 0.875rem',
                    color:
                      'var(--fg)',
                    fontFamily:
                      "'Outfit'",
                    fontSize:
                      '0.9rem',
                    outline:
                      'none'
                  }}
                />

                <button
                  onClick={() =>
                    setShowPw(
                      v => !v
                    )
                  }
                  style={{
                    position:
                      'absolute',
                    right: 10,
                    top: '50%',
                    transform:
                      'translateY(-50%)',
                    background:
                      'none',
                    border:
                      'none',
                    color:
                      'var(--fg3)',
                    cursor:
                      'pointer'
                  }}
                >
                  {showPw ? (
                    <EyeOff
                      size={16}
                    />
                  ) : (
                    <Eye
                      size={16}
                    />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                style={{
                  color:
                    '#f87171',
                  fontSize:
                    '0.8rem',
                  background:
                    'rgba(248,113,113,0.1)',
                  padding:
                    '0.5rem 0.75rem',
                  borderRadius: 6
                }}
              >
                {error}
              </p>
            )}

            <button
              onClick={submit}
              style={{
                background:
                  'var(--red)',
                color: 'white',
                border: 'none',
                borderRadius: 8,
                padding:
                  '0.75rem',
                fontFamily:
                  "'Outfit'",
                fontWeight: 700,
                fontSize:
                  '0.95rem',
                cursor: 'pointer',
                marginTop:
                  '0.25rem',
                transition:
                  'background 0.15s'
              }}
              onMouseEnter={e =>
                (e.currentTarget.style.background =
                  'var(--red2)')
              }
              onMouseLeave={e =>
                (e.currentTarget.style.background =
                  'var(--red)')
              }
            >
              {mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}