import { useEffect } from 'react'

const TROLL_URL = 'https://youtube.com'

function isDevToolsShortcut(event: KeyboardEvent) {
  const key = event.key.toLowerCase()
  return (
    event.key === 'F12' ||
    ((event.ctrlKey || event.metaKey) && event.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
    ((event.ctrlKey || event.metaKey) && key === 'u')
  )
}

export default function DevToolsNotice() {
  useEffect(() => {
    const isWatchPage = () => /^\/(watch\/(movie|tv)|live-tv)/.test(window.location.pathname)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isWatchPage() || !isDevToolsShortcut(event)) return
      event.preventDefault()
      event.stopPropagation()
      window.location.replace(TROLL_URL)
    }

    const handleContextMenu = (event: MouseEvent) => {
      if (!isWatchPage()) return
      event.preventDefault()
    }

    window.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('contextmenu', handleContextMenu, true)

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('contextmenu', handleContextMenu, true)
    }
  }, [])

  return null
}
