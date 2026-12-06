import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
/// <reference types="vite-plugin-pwa/client" />

// A cached page can outlive the deployment that produced its hashed chunks.
// Refresh the service worker and page once so Vite can load the current files.
const preloadRecoveryKey = 'vrdflix:preload-recovery'
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  const now = Date.now()
  const previousAttempt = Number(sessionStorage.getItem(preloadRecoveryKey) || 0)
  if (previousAttempt && now - previousAttempt < 60_000) return

  sessionStorage.setItem(preloadRecoveryKey, String(now))
  const refreshPage = async () => {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map(registration => registration.update().catch(() => undefined)))
    }
    window.location.reload()
  }
  void refreshPage().catch(() => window.location.reload())
})

if (import.meta.env.PROD) {
  void import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({
      immediate: true,
      onRegisterError(error) {
        console.error('Could not register the VRDFLIX service worker:', error)
      },
    })
  }).catch(error => {
    console.error('Could not load the VRDFLIX service worker registration:', error)
  })
} else if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => {
    registrations.forEach(registration => registration.unregister())
  })

  caches.keys().then(keys => {
    keys.forEach(key => caches.delete(key))
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
