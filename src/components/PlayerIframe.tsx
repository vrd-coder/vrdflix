import { memo, useEffect, useRef, type RefObject } from 'react'

interface Props {
  iframeRef: RefObject<HTMLIFrameElement | null>
  src: string
  title: string
  adShield: boolean
}

function PlayerIframe({ iframeRef, src, title, adShield }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<ShadowRoot | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    if (!shadowRef.current) {
      shadowRef.current = host.attachShadow({ mode: 'closed' })
    }

    const shadow = shadowRef.current
    shadow.innerHTML = ''

    const iframe = document.createElement('iframe')
    iframe.src = src
    if (adShield) {
      iframe.referrerPolicy = 'no-referrer'
    }
    iframe.style.position = 'absolute'
    iframe.style.inset = '0'
    iframe.style.width = '100%'
    iframe.style.height = '100dvh'
    iframe.style.border = 'none'
    iframe.style.background = '#000'
    iframe.allowFullscreen = true
    iframe.allow = 'fullscreen *; autoplay *; picture-in-picture *; encrypted-media *'
    iframe.title = title

    // Parent page ke iframeRef ko sync rakhein
    if (iframeRef && 'current' in iframeRef) {
      ;(iframeRef as { current: HTMLIFrameElement | null }).current = iframe
    }

    shadow.appendChild(iframe)

    return () => {
      if (iframeRef && 'current' in iframeRef) {
        ;(iframeRef as { current: HTMLIFrameElement | null }).current = null
      }
    }
  }, [src, title, adShield, iframeRef])

  return (
    <div
      ref={hostRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100dvh',
        background: '#000'
      }}
    />
  )
}

export default memo(
  PlayerIframe,
  (prev, next) =>
    prev.src === next.src &&
    prev.adShield === next.adShield
)
