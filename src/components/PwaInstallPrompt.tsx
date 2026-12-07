import { useEffect, useState } from 'react'

const DISMISS_KEY = 'vrdflix:app-prompt-dismissed-at'
const DISMISS_FOR_MS = 14 * 24 * 60 * 60 * 1000
const APK_DOWNLOAD_URL = 'https://github.com/vrd-coder/vrdflix/releases/latest/download/VRDFLIX.apk'

type PromptPlatform = 'android' | 'ios'

function isInstalledApp() {
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  const twaReferrer = document.referrer.startsWith('android-app://com.vrdflix.app')
  return standalone || iosStandalone || twaReferrer
}

function wasRecentlyDismissed() {
  try {
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY))
    return dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_FOR_MS
  } catch {
    return false
  }
}

export default function PwaInstallPrompt() {
  const [platform, setPlatform] = useState<PromptPlatform | null>(null)

  useEffect(() => {
    if (isInstalledApp() || wasRecentlyDismissed()) return

    const userAgent = navigator.userAgent
    const isAndroid = /Android/i.test(userAgent)
    const isIOS = /iPhone|iPad|iPod/i.test(userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

    if (!isAndroid && !isIOS) return

    const timer = window.setTimeout(() => {
      // Android visitors get the APK download offer; iOS visitors get PWA guidance.
      setPlatform(isAndroid ? 'android' : 'ios')
    }, 1200)

    return () => window.clearTimeout(timer)
  }, [])

  if (!platform) return null

  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {
      // The prompt still closes when storage is unavailable.
    }
    setPlatform(null)
  }

  const isAndroid = platform === 'android'

  return (
    <div
      role="presentation"
      onClick={close}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'grid',
        placeItems: 'center',
        padding: '1rem',
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <section
        aria-labelledby="app-install-title"
        aria-modal="true"
        role="dialog"
        onClick={event => event.stopPropagation()}
        style={{
          position: 'relative',
          width: 'min(100%, 420px)',
          padding: '1.5rem',
          borderRadius: 20,
          border: '1px solid rgba(255,255,255,0.12)',
          background: '#111116',
          color: '#fff',
          boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
          fontFamily: 'inherit',
        }}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            width: 36,
            height: 36,
            border: 0,
            borderRadius: 10,
            color: '#ddd',
            background: 'rgba(255,255,255,0.08)',
            fontSize: 20,
            cursor: 'pointer',
          }}
        >
          ×
        </button>

        <div style={{ color: 'var(--red, #ef233c)', fontWeight: 800, letterSpacing: '0.08em', fontSize: 12 }}>
          VRDFLIX APP
        </div>
        <h2 id="app-install-title" style={{ margin: '0.55rem 2rem 0.5rem 0', fontSize: 22 }}>
          {isAndroid ? 'Get VRDFLIX for Android' : 'Add VRDFLIX to your Home Screen'}
        </h2>
        <p style={{ margin: 0, color: '#b8b8c2', lineHeight: 1.55, fontSize: 14 }}>
          {isAndroid
            ? 'Download the Android app and open VRDFLIX from your app list.'
            : 'In Safari, tap Share, then choose “Add to Home Screen” to use VRDFLIX as a web app.'}
        </p>

        {isAndroid ? (
          <a
            href={APK_DOWNLOAD_URL}
            onClick={close}
            style={{
              display: 'block',
              marginTop: 20,
              padding: '13px 16px',
              borderRadius: 12,
              color: '#fff',
              background: 'var(--red, #ef233c)',
              textAlign: 'center',
              textDecoration: 'none',
              fontWeight: 750,
            }}
          >
            Download Android APK
          </a>
        ) : (
          <button
            type="button"
            onClick={close}
            style={{
              width: '100%',
              marginTop: 20,
              padding: '13px 16px',
              border: 0,
              borderRadius: 12,
              color: '#fff',
              background: 'var(--red, #ef233c)',
              fontWeight: 750,
              cursor: 'pointer',
            }}
          >
            Got it
          </button>
        )}

        <button
          type="button"
          onClick={close}
          style={{
            width: '100%',
            marginTop: 10,
            padding: '10px 16px',
            border: 0,
            color: '#aaaab4',
            background: 'transparent',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Maybe later
        </button>
      </section>
    </div>
  )
}
