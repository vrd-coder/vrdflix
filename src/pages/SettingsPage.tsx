import { useEffect, useState } from 'react'
import { ArrowLeft, Bell, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
import Navbar from '../components/Navbar'
import AuthModal from '../components/AuthModal'
import { auth, db } from '../lib/firebase'
import { getSettings, saveSettings, type AppSettings } from '../lib/storage'
import '../notification-settings.css'

type NotificationPrefs = { releasesEnabled: boolean; sportsEnabled: boolean }
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined

function withTimeout<T>(promise: Promise<T>, message: string, ms = 20_000) {
  return new Promise<T>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error(message)), ms)
    promise.then(
      value => { window.clearTimeout(timeout); resolve(value) },
      error => { window.clearTimeout(timeout); reject(error) },
    )
  })
}

async function deviceIdFor(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const [settings, setSettings] = useState<AppSettings>(() => getSettings())
  const [user, setUser] = useState<User | null>(auth.currentUser)
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>({ releasesEnabled: true, sportsEnabled: true })
  const [deviceId, setDeviceId] = useState('')
  const [showAuth, setShowAuth] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushMessage, setPushMessage] = useState('')

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  useEffect(() => {
    if (!deviceId || !('serviceWorker' in navigator)) return
    let detach: (() => void) | undefined
    let active = true
    Promise.all([import('firebase/messaging'), navigator.serviceWorker.ready]).then(async ([messaging, registration]) => {
      if (!active) return
      if (!(await messaging.isSupported())) return
      detach = messaging.onMessage(messaging.getMessaging(), payload => {
        const title = payload.notification?.title || 'VRDFLIX notification'
        const options = { body: payload.notification?.body || '', icon: '/pwa-192.png', data: payload.fcmOptions }
        void registration.showNotification(title, options)
      })
    }).catch(() => {})
    return () => { active = false; detach?.() }
  }, [deviceId])

  useEffect(() => {
    let active = true
    setDeviceId('')
    setPushMessage('')
    if (!user) return
    const savedDevice = localStorage.getItem(`vrdflix_push_device_${user.uid}`)
    if (!savedDevice) return
    getDoc(doc(db, 'users', user.uid, 'notificationDevices', savedDevice))
      .then(snapshot => {
        if (!active || !snapshot.exists()) return
        const data = snapshot.data()
        setDeviceId(savedDevice)
        setNotificationPrefs({
          releasesEnabled: data.releasesEnabled !== false,
          sportsEnabled: data.sportsEnabled !== false,
        })
      })
      .catch(() => { if (active) setPushMessage('Could not load notification settings.') })
    return () => { active = false }
  }, [user])

  const setPlayerAdShield = (playerAdShield: boolean) => {
    setSettings(current => ({
      ...current,
      playerAdShield,
    }))
  }

  const enablePush = async () => {
    if (!user) { setShowAuth(true); return }
    if (import.meta.env.DEV) {
      setPushMessage('Push notifications are available from the deployed HTTPS site. This development server has service workers disabled.')
      return
    }
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setPushMessage('This browser does not support phone notifications. Try installing/opening VRDFLIX in a supported browser.')
      return
    }
    if (!VAPID_KEY) {
      setPushMessage('Web Push is not configured yet. Add the Firebase Web Push key to VITE_FIREBASE_VAPID_KEY, then rebuild the site.')
      return
    }
    setPushBusy(true)
    setPushMessage('Requesting notification permission…')
    try {
      const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
      if (permission !== 'granted') throw new Error(permission === 'denied' ? 'Notifications are blocked in this browser. Allow them in site settings first.' : 'Notification permission was not granted.')
      setPushMessage('Starting the notification service…')
      const registration = await withTimeout(
        navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready),
        'The notification service did not start. Reload VRDFLIX and try again.',
      )
      const { getMessaging, getToken, isSupported } = await import('firebase/messaging')
      if (!(await isSupported())) throw new Error('Push notifications are not supported in this browser.')
      setPushMessage('Registering this device with Firebase…')
      const token = await withTimeout(
        getToken(getMessaging(), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration }),
        'Firebase did not finish registering this device. Check the connection and try again.',
      )
      if (!token) throw new Error('Could not register this device for notifications.')
      const id = await deviceIdFor(token)
      const next = { releasesEnabled: true, sportsEnabled: true }
      setPushMessage('Saving this device…')
      await withTimeout(setDoc(doc(db, 'users', user.uid, 'notificationDevices', id), {
        token,
        ...next,
        updatedAt: new Date().toISOString(),
      }, { merge: true }), 'Could not save this device. Check Firestore access and try again.')
      localStorage.setItem(`vrdflix_push_device_${user.uid}`, id)
      setDeviceId(id)
      setNotificationPrefs(next)
      setPushMessage('Notifications enabled on this device.')
    } catch (cause) {
      setPushMessage(cause instanceof Error ? cause.message : 'Could not enable notifications.')
    } finally {
      setPushBusy(false)
    }
  }

  const updatePushPreference = async (key: keyof NotificationPrefs) => {
    if (!user || !deviceId) return
    const next = { ...notificationPrefs, [key]: !notificationPrefs[key] }
    setNotificationPrefs(next)
    try {
      await setDoc(doc(db, 'users', user.uid, 'notificationDevices', deviceId), next, { merge: true })
      setPushMessage('Notification preferences saved.')
    } catch {
      setNotificationPrefs(notificationPrefs)
      setPushMessage('Could not save notification preferences.')
    }
  }

  const disablePush = async () => {
    if (!user || !deviceId) return
    setPushBusy(true)
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notificationDevices', deviceId))
      localStorage.removeItem(`vrdflix_push_device_${user.uid}`)
      setDeviceId('')
      setPushMessage('Notifications turned off on this device.')
    } catch {
      setPushMessage('Could not turn notifications off.')
    } finally { setPushBusy(false) }
  }

  const sendTestNotification = async () => {
    if (!user || !deviceId) return
    setPushBusy(true)
    setPushMessage('Sending a test notification to this device…')
    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/test-notification', {
        method: 'POST',
        headers: { authorization: `Bearer ${idToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ deviceId }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not send a test notification.')
      setPushMessage('Test sent. Check this phone’s notification tray; keep this page open if the browser is in the foreground.')
    } catch (cause) {
      setPushMessage(cause instanceof Error ? cause.message : 'Could not send a test notification.')
    } finally { setPushBusy(false) }
  }

  return (
    <div className="settings-page">
      <Navbar />

      <main className="settings-shell">
        <button className="settings-back" type="button" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
          Back
        </button>

        <header className="settings-head">
          <span>Account</span>
          <h1>Settings</h1>
          <p>Control how playback behaves across VRDFLIX.</p>
        </header>

        <section className="settings-panel">
          <div className="notification-settings">
            <div className="settings-option">
              <div className="settings-option-icon"><Bell size={22} /></div>
              <div className="settings-option-copy">
                <h2>Release &amp; sports notifications</h2>
                <p>Get release-day alerts for English- and Hindi-language movies and series, plus a reminder about sports events 10 minutes before they start.</p>
              </div>
              <button type="button" className={`settings-toggle ${deviceId ? 'is-on' : ''}`} onClick={deviceId ? disablePush : enablePush} disabled={pushBusy}>
                <span />{pushBusy ? '...' : deviceId ? 'On' : 'Enable'}
              </button>
            </div>
            {deviceId && <div className="notification-preferences">
              <label><input type="checkbox" checked={notificationPrefs.releasesEnabled} onChange={() => updatePushPreference('releasesEnabled')} /> Movie and series releases</label>
              <label><input type="checkbox" checked={notificationPrefs.sportsEnabled} onChange={() => updatePushPreference('sportsEnabled')} /> Sports events (10 minutes before)</label>
              <button type="button" className="notification-test-button" onClick={sendTestNotification} disabled={pushBusy}>Send test notification</button>
            </div>}
            {!user && <p className="notification-hint">Sign in to save notification settings to your account.</p>}
            {pushMessage && <p className="notification-hint" role="status">{pushMessage}</p>}
            <div className="settings-note"><strong>Note:</strong> Allow notifications when your browser asks. Sports reminders need an external scheduler because Vercel Hobby cannot run this job every minute.</div>
          </div>
          <div className="settings-option">
            <div className="settings-option-icon">
              <ShieldCheck size={22} />
            </div>
            <div className="settings-option-copy">
              <h2>Player Ad Shield</h2>
              <p>Reduces referrer sharing for embedded players. Keep it off for maximum playback compatibility.</p>
            </div>
            <button
              type="button"
              className={`settings-toggle ${settings.playerAdShield ? 'is-on' : ''}`}
              onClick={() => setPlayerAdShield(!settings.playerAdShield)}
              aria-pressed={settings.playerAdShield}
            >
              <span />
              {settings.playerAdShield ? 'On' : 'Off'}
            </button>
          </div>

          <div className="settings-note">
            <strong>Important for anime:</strong> MegaPlay and some anime providers require the normal website referrer to verify embedded playback. Leave Player Ad Shield off if anime episodes do not load.
          </div>
        </section>
      </main>
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={() => setShowAuth(false)} />}
    </div>
  )
}
