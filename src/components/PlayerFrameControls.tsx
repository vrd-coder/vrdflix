import { Maximize2, PictureInPicture2 } from 'lucide-react'
import { useEffect } from 'react'
import type { RefObject } from 'react'

interface Props {
  targetRef: RefObject<HTMLDivElement>
  iframeRef: RefObject<HTMLIFrameElement>
  show: boolean
  visible?: boolean
}

export default function PlayerFrameControls({ targetRef, iframeRef, show, visible = true }: Props) {
  const requestFullscreen = () => {
    const target = targetRef.current
    if (!target) return

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
      return
    }

    target.requestFullscreen?.().catch(() => {})
  }

  useEffect(() => {
    if (!show) return

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable

      if (isTyping || event.key.toLowerCase() !== 'f') return

      event.preventDefault()
      requestFullscreen()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [show])

  if (!show) return null

  const requestPip = async () => {
    const frame = iframeRef.current
    if (!frame) return

    try {
      const pip = (window as any).documentPictureInPicture
      if (pip?.requestWindow) {
        const pipWindow = await pip.requestWindow({
          width: 480,
          height: 270,
        })
        const clone = frame.cloneNode(true) as HTMLIFrameElement
        clone.style.width = '100%'
        clone.style.height = '100%'
        clone.style.border = '0'
        pipWindow.document.body.style.margin = '0'
        pipWindow.document.body.style.background = '#000'
        pipWindow.document.body.append(clone)
        return
      }
    } catch {}

    const width = 480
    const height = 270
    const left = Math.max(0, window.screenX + window.innerWidth - width - 24)
    const top = Math.max(0, window.screenY + window.innerHeight - height - 72)
    window.open(
      frame.src,
      'vrdflix-pip',
      `popup=yes,width=${width},height=${height},left=${left},top=${top}`
    )
  }

  return (
    <div className={`player-frame-controls ${!visible ? 'is-hidden' : ''}`}>
      <button type="button" onClick={requestPip} title="Picture in picture" aria-label="Picture in picture">
        <PictureInPicture2 size={18} />
      </button>
      <button type="button" onClick={requestFullscreen} title="Fullscreen" aria-label="Fullscreen">
        <Maximize2 size={18} />
      </button>
    </div>
  )
}
