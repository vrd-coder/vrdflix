import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'

let posterObserver: IntersectionObserver | null = null
const posterCallbacks = new Map<Element, () => void>()

function watchPoster(image: HTMLImageElement, reveal: () => void) {
  if (!('IntersectionObserver' in window)) {
    reveal()
    return () => {}
  }
  posterObserver ??= new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      posterCallbacks.get(entry.target)?.()
      posterCallbacks.delete(entry.target)
      posterObserver?.unobserve(entry.target)
    }
  }, { rootMargin: '0px 0px 100px 0px', threshold: 0.03 })
  posterCallbacks.set(image, reveal)
  posterObserver.observe(image)
  return () => {
    posterCallbacks.delete(image)
    posterObserver?.unobserve(image)
    if (!posterCallbacks.size) {
      posterObserver?.disconnect()
      posterObserver = null
    }
  }
}

/** A title-art image that fades into view as the user scrolls to it. */
export default function PosterImage({ className = '', ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const imageRef = useRef<HTMLImageElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const image = imageRef.current
    if (!image) return
    return watchPoster(image, () => setVisible(true))
  }, [])

  return <img {...props} ref={imageRef} className={`${className} cinema-poster${visible ? ' cinema-poster-visible' : ''}`} />
}
