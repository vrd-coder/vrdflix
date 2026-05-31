import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
/// <reference types="vite-plugin-pwa/client" />

if (import.meta.env.PROD) {
  import('virtual:pwa-register')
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
