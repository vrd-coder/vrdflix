import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getFullDetails } from '../lib/tmdb'
import { saveProgress } from '../lib/storage'
import type { TmdbItem } from '../lib/tmdb'

export default function WatchTvPage() {
  const { id, season, episode } = useParams<{
    id: string
    season: string
    episode: string
  }>()

  const [show, setShow] = useState<TmdbItem | null>(null)

  const numId = Number(id)

  const currentSeason = Number(season) || 1
  const currentEpisode = Number(episode) || 1

  const embedUrl = `https://player.videasy.net/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914&overlay=true&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true`

  useEffect(() => {
    if (!id) return

    getFullDetails(numId, 'tv')
      .then(s => {
        setShow(s)
      })
      .catch(() => {})
  }, [id])

  useEffect(() => {
    if (!show) return

    const handler = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return

      try {
        const msg = JSON.parse(event.data)

       if (
  (msg?.type === 'PLAYER_EVENT' ||
    msg?.type === 'progress') &&
  msg.data
) {
          const {
  event: evType,
  currentTime,
  duration,
  progress,
  timestamp
} = msg.data

          if (
            (evType === 'timeupdate' ||
              evType === 'pause' ||
              evType === 'ended') &&
            duration > 0
          ) {
            saveProgress({
              id: numId,
              mediaType: 'tv',
              title: show.title,
              poster: show.poster,
              backdrop: show.backdrop,
              progress: Math.round(progress || 0),
              timestamp:
  currentTime ||
  timestamp ||
  0,
              duration,
              season: currentSeason,
              episode: currentEpisode
            })
          }
        }
      } catch {}
    }

    window.addEventListener('message', handler)

    return () =>
      window.removeEventListener('message', handler)
  }, [show, numId, currentSeason, currentEpisode])

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        background: '#000',
        overflow: 'hidden',
        zIndex: 9999
      }}
    >
<button
  onClick={() => window.history.back()}
  style={{
    position: 'absolute',
    top: 18,
    left: 18,

    zIndex: 10000,

    width: 48,
    height: 48,

    borderRadius: '50%',

    border: 'none',

    background:
      'rgba(0,0,0,0.55)',

    backdropFilter: 'blur(8px)',

    color: 'white',

    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',

    cursor: 'pointer',

    transition: '0.2s'
  }}

  onMouseEnter={e => {
    e.currentTarget.style.background =
      'rgba(229,9,20,0.9)'
  }}

  onMouseLeave={e => {
    e.currentTarget.style.background =
      'rgba(0,0,0,0.55)'
  }}
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth="2.5"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 19l-7-7 7-7"
    />
  </svg>
</button>



      <iframe
        src={embedUrl}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          border: 'none',
          background: '#000'
        }}
        allowFullScreen
        allow="autoplay; fullscreen; picture-in-picture"
        title={show?.title || 'TV Show'}
      />
    </div>
  )
}