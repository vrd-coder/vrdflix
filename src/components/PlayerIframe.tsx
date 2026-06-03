import { memo, type RefObject } from 'react'

interface Props {
  iframeRef: RefObject<HTMLIFrameElement>
  src: string
  title: string
  adShield: boolean
}

function PlayerIframe({ iframeRef, src, title, adShield }: Props) {
  return (
    <iframe
      ref={iframeRef}
      src={src}
      referrerPolicy={adShield ? 'no-referrer' : undefined}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100dvh',
        border: 'none',
        background: '#000'
      }}
      allowFullScreen
      allow="
        autoplay;
        fullscreen;
        picture-in-picture;
        encrypted-media;
      "
      title={title}
    />
  )
}

export default memo(
  PlayerIframe,
  (prev, next) =>
    prev.src === next.src &&
    prev.adShield === next.adShield
)
