import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { isInstalledAppContext } from '../lib/appContext'

const ANDROID_BRAVE_URL = 'https://play.google.com/store/apps/details?id=com.brave.browser&hl=en&pli=1'
const NOTICE_STORAGE_KEY = 'vrdflix-brave-notice-last-shown'
const NOTICE_REPEAT_AFTER = 24 * 60 * 60 * 1000

export default function BraveBrowserNotice() {
  const [visible, setVisible] = useState(false)
  const checkedThisMount = useRef(false)
  const inAppWebView = document.referrer.startsWith('android-app://com.vrdflix.app') && /;\s*wv\)/i.test(navigator.userAgent)
  const suppressedInInstalledApp = !inAppWebView && isInstalledAppContext()

  useEffect(() => {
    if (suppressedInInstalledApp) return

    if (!checkedThisMount.current) {
      const lastShown = Number(localStorage.getItem(NOTICE_STORAGE_KEY) || 0)
      if (lastShown && Date.now() - lastShown < NOTICE_REPEAT_AFTER) return
      localStorage.setItem(NOTICE_STORAGE_KEY, String(Date.now()))
      checkedThisMount.current = true
    }

    setVisible(true)
    const timer = window.setTimeout(() => setVisible(false), 5000)
    return () => window.clearTimeout(timer)
  }, [suppressedInInstalledApp])

  if (suppressedInInstalledApp || !visible) return null

  return (
    <aside role="status" style={{
      position: 'fixed', top: 70, left: '50%', transform: 'translateX(-50%)', zIndex: 90,
      width: 'max-content', maxWidth: 'calc(100vw - 24px)', boxSizing: 'border-box',
      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px 10px 15px',
      border: '1px solid var(--border, #27272a)', borderRadius: 12,
      background: 'rgba(17,17,22,0.96)', color: 'var(--fg, #f4f4f5)',
      boxShadow: '0 8px 30px rgba(0,0,0,0.4)', fontSize: 13,
    }}>
      <span>{inAppWebView ? 'Install Brave, then reopen VRDFLIX to use it in the app.' : 'For a better experience, use Brave Browser.'}</span>
      {inAppWebView
        ? <a href={ANDROID_BRAVE_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--red, #ef233c)', fontWeight: 700, whiteSpace: 'nowrap', textDecoration: 'none' }}>Get Brave</a>
        : <Link to="/download" style={{ color: 'var(--red, #ef233c)', fontWeight: 700, whiteSpace: 'nowrap', textDecoration: 'none' }}>Steps</Link>}
      <button type="button" aria-label="Dismiss Brave recommendation" onClick={() => setVisible(false)} style={{ display: 'grid', placeItems: 'center', padding: 3, border: 0, background: 'transparent', color: '#aaa', cursor: 'pointer' }}><X size={16} /></button>
    </aside>
  )
}
