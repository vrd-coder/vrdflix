import { useEffect, useRef, useState } from 'react'

const TROLL_URL = 'https://www.youtube.com/watch?v=jy4qYmf3TxA'

function isWatchPage() {
  return /^\/watch\/(movie|tv)\//.test(window.location.pathname)
}

function isLocalhost() {
  return ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
}

function isDevToolsShortcut(event: KeyboardEvent) {
  const key = event.key.toLowerCase()
  return (
    event.key === 'F12' ||
    (event.ctrlKey && event.shiftKey && ['i', 'j', 'c'].includes(key)) ||
    (event.metaKey && event.altKey && ['i', 'j', 'c'].includes(key))
  )
}

export default function DevToolsNotice() {
  const [visible, setVisible] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isDevToolsShortcut(event)) return

      const localTestEnabled = new URLSearchParams(window.location.search).get('devtools-troll') === '1'
      if (isWatchPage() && (!isLocalhost() || localTestEnabled)) {
        window.location.replace(TROLL_URL)
        return
      }

      setVisible(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setVisible(false), 3600)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.clearTimeout(timer.current)
    }
  }, [])

  if (!visible) return null

  return (
    <div className="devtools-notice" role="status" aria-live="polite">
      DevTools spotted 😄 A website can’t disable your browser’s developer tools.
    </div>
  )
}
