import { useEffect } from 'react'

const TROLL_URL = 'https://www.youtube.com/watch?v=jy4qYmf3TxA'

function isDevToolsShortcut(event: KeyboardEvent) {
  const key = event.key.toLowerCase()
  return (
    event.key === 'F12' ||
    ((event.ctrlKey || event.metaKey) && event.shiftKey && ['i', 'j', 'c'].includes(key)) ||
    ((event.ctrlKey || event.metaKey) && key === 'u')
  )
}

export default function DevToolsNotice() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isDevToolsShortcut(event)) return
      event.preventDefault()
      event.stopPropagation()
    }

    window.addEventListener('keydown', handleKeyDown, true)

    let redirected = false
    const isWatchPage = () => /^\/watch\/(movie|tv)\//.test(window.location.pathname)
    const localTestAllowed = () => {
      const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
      return !isLocalhost || new URLSearchParams(window.location.search).get('devtools-troll') === '1'
    }
    const redirect = () => {
      if (redirected) return
      redirected = true
      window.location.replace(TROLL_URL)
    }

    const detectDockedDevTools = () => {
      if (redirected || !isWatchPage() || !localTestAllowed()) return

      const widthGap = window.outerWidth - window.innerWidth
      const heightGap = window.outerHeight - window.innerHeight
      if (widthGap > 220 || heightGap > 220) redirect()
    }

    const consoleProbe = new Image()
    Object.defineProperty(consoleProbe, 'id', {
      get() {
        redirect()
        return ''
      },
    })

    const detectUndockedDevTools = () => {
      if (redirected || !isWatchPage() || !localTestAllowed()) return
      console.log(consoleProbe)
    }

    detectDockedDevTools()
    const dimensionDetector = window.setInterval(detectDockedDevTools, 350)
    const consoleDetector = window.setInterval(detectUndockedDevTools, 500)
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.clearInterval(dimensionDetector)
      window.clearInterval(consoleDetector)
    }
  }, [])

  return null
}
