import { useState, useEffect, useCallback, useRef } from 'react'
import { Play, Info } from 'lucide-react'
import type { TmdbItem } from '../lib/tmdb'

interface Props {
  items: TmdbItem[]
  onInfo?: (item: TmdbItem) => void
}

export default function Hero({ items, onInfo }: Props) {
  const [current, setCurrent] = useState(0)
  const [visible, setVisible] = useState(true)
  const [playTrailer, setPlayTrailer] = useState(false)
  const slideTimer = useRef<number | null>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const item = items[current]
  const slideCount = Math.min(items.length, 5)

  const transitionTo = useCallback((next: number | ((current: number) => number)) => {
    if (slideTimer.current !== null) window.clearTimeout(slideTimer.current)
    setVisible(false)
    setPlayTrailer(false)
    slideTimer.current = window.setTimeout(() => {
      setCurrent(current => typeof next === 'function' ? next(current) : next)
      setVisible(true)
      slideTimer.current = null
    }, 300)
  }, [])

  useEffect(() => {
    if (slideCount <= 1) return
    const t = window.setInterval(() => {
      transitionTo(current => (current + 1) % slideCount)
    }, 12000)

    return () => {
      window.clearInterval(t)
      if (slideTimer.current !== null) {
        window.clearTimeout(slideTimer.current)
        slideTimer.current = null
      }
    }
  }, [slideCount, transitionTo])

  useEffect(() => {
    setCurrent(current => Math.min(current, Math.max(slideCount - 1, 0)))
  }, [slideCount])

  useEffect(() => {
    setPlayTrailer(false)
  }, [current])

  if (!item) {
    return (
      <div
        style={{
          height: '90vh',
          background: 'var(--bg)'
        }}
      />
    )
  }

  return (
    <section
      onTouchStart={event => { const touch = event.touches[0]; touchStart.current = { x: touch.clientX, y: touch.clientY } }}
      onTouchEnd={event => {
        if (!touchStart.current || slideCount < 2) return
        const dx = event.changedTouches[0].clientX - touchStart.current.x
        const dy = event.changedTouches[0].clientY - touchStart.current.y
        touchStart.current = null
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) transitionTo(current => (current + (dx < 0 ? 1 : slideCount - 1)) % slideCount)
      }}
      style={{
        position: 'relative',
        height: '90vh',
        minHeight: 580,
        overflow: 'hidden'
      }}
    >
      {/* Backdrop or Trailer */}
      {playTrailer && item.trailerKey ? (
        <iframe
         src={`https://www.youtube-nocookie.com/embed/${item.trailerKey}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0&playsinline=1&iv_load_policy=3`}
          style={{
            position: 'absolute',
  top: '50%',
  left: '50%',
  width: '120vw',
  height: '120vh',
  transform: 'translate(-50%, -50%)',
  border: 'none',
  pointerEvents: 'none'
          }}
          allow="autoplay; fullscreen"
        />
      ) : (
        <img
          key={item.id}
          src={item.backdrop || item.poster}
          alt={item.title}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 20%',
            transition: 'opacity 0.5s ease',
            opacity: visible ? 1 : 0
          }}
        />
      )}

      {/* Gradients */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(10,10,15,0.95) 0%, rgba(10,10,15,0.5) 45%, rgba(10,10,15,0.05) 100%)'
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(0deg, rgba(10,10,15,1) 0%, rgba(10,10,15,0.3) 35%, transparent 70%)'
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 120,
          background:
            'linear-gradient(180deg, rgba(10,10,15,0.8) 0%, transparent 100%)'
        }}
      />

      {/* Content */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: 'clamp(1.5rem, 4vw, 4rem)',
          paddingBottom: 'clamp(4rem, 8vw, 8rem)',
          maxWidth: 700,
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.5s ease'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'var(--red)',
            color: 'white',
            padding: '3px 10px',
            borderRadius: 4,
            fontSize: '0.7rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            marginBottom: '1rem'
          }}
        >
          {item.mediaType === 'tv'
            ? 'Featured Series'
            : 'Featured Film'}
        </div>

        {item.logo ? (
          <img src={item.logo} alt={item.title} className="home-hero-logo" />
        ) : (
          <h1
            style={{
              fontFamily: "'Bebas Neue'",
              fontSize: 'clamp(3rem, 8vw, 6rem)',
              lineHeight: 0.95,
              letterSpacing: '0.02em',
              textShadow: '0 4px 32px rgba(0,0,0,0.9)',
              marginBottom: '1rem'
            }}
          >
            {item.title.toUpperCase()}
          </h1>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '0.875rem',
            flexWrap: 'wrap'
          }}
        >
          <span
            style={{
              color: '#4ade80',
              fontWeight: 700,
              fontSize: '0.875rem'
            }}
          >
            {item.meta}
          </span>

          {item.year > 0 && (
            <span
              style={{
                color: 'var(--fg2)',
                fontSize: '0.875rem'
              }}
            >
              {item.year}
            </span>
          )}

          {item.rating && <span
            style={{
              border: '1px solid var(--fg3)',
              color: 'var(--fg2)',
              padding: '1px 6px',
              fontSize: '0.7rem',
              borderRadius: 3
            }}
          >
            {item.rating}
          </span>}

          {item.genres?.slice(0, 2).map(g => (
            <span
              key={g}
              style={{
                color: 'var(--fg2)',
                fontSize: '0.8rem'
              }}
            >
              • {g}
            </span>
          ))}
        </div>

        <p
          style={{
            color: 'rgba(240,240,248,0.85)',
            fontSize: '0.95rem',
            lineHeight: 1.6,
            marginBottom: '1.75rem',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            textShadow: '0 2px 12px rgba(0,0,0,0.8)'
          }}
        >
          {item.overview}
        </p>

        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap',
            alignItems: 'center'
          }}
        >
          <button
            onClick={() => onInfo?.(item)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'var(--fg)',
              color: 'var(--bg)',
              border: 'none',
              borderRadius: 8,
              padding: '0.7rem 1.75rem',
              fontFamily: "'Outfit'",
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer'
            }}
          >
            <Play
              size={18}
              style={{ fill: 'currentColor' }}
            />
            Play
          </button>

          {item.trailerKey && (
            <button
              onClick={() => setPlayTrailer(v => !v)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(255,255,255,0.12)',
                color: 'var(--fg)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 8,
                padding: '0.7rem 1.4rem',
                fontFamily: "'Outfit'",
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              <Play size={17} />
              {playTrailer
                ? 'Stop Trailer'
                : 'Watch Trailer'}
            </button>
          )}

          <button
            onClick={() => onInfo?.(item)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'rgba(255,255,255,0.08)',
              color: 'var(--fg)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 8,
              padding: '0.7rem 1.2rem',
              fontFamily: "'Outfit'",
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer'
            }}
          >
            <Info size={17} />
            More Info
          </button>
        </div>
      </div>

      {/* Dots */}
      <div
        style={{
          position: 'absolute',
          bottom: 'clamp(1.5rem, 4vw, 4rem)',
          right: 'clamp(1.5rem, 4vw, 4rem)',
          display: 'flex',
          gap: 2,
          zIndex: 10
        }}
      >
        {items.slice(0, 5).map((slide, i) => (
          <button
            key={i}
            className="hero-slide-dot"
            type="button"
            aria-label={`Show featured title ${i + 1}: ${slide.title}`}
            aria-pressed={i === current}
            title={`Show ${slide.title}`}
            onClick={() => transitionTo(i)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
              height: 30,
              padding: 0,
              border: 'none',
              cursor: 'pointer',
              background: 'transparent',
              WebkitTapHighlightColor: 'transparent'
            }}
          >
            <span style={{
              display: 'block',
              width: i === current ? 20 : 6,
              height: 6,
              borderRadius: 3,
              background: i === current ? 'var(--red)' : 'rgba(255,255,255,0.45)',
              boxShadow: i === current ? '0 0 12px rgba(229,9,20,0.65)' : 'none',
              transition: 'all 0.25s ease',
            }} />
          </button>
        ))}
      </div>
    </section>
  )
}
