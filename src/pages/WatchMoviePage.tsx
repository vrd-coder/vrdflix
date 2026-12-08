import {
  useEffect,
  useRef,
  useState
} from 'react'

import {
  useParams,
  useNavigate
} from 'react-router-dom'

import {
  getFullDetails
} from '../lib/tmdb'

import {
  getProgress,
  getSettings,
  saveProgress
} from '../lib/storage'

import type {
  TmdbItem
} from '../lib/tmdb'

import PlayerSidebar from '../components/PlayerSidebar'
import PlayerFrameControls from '../components/PlayerFrameControls'
import PlayerIframe from '../components/PlayerIframe'
import { normalizePlayerServer } from '../lib/playerServers'

export default function WatchMoviePage() {
  const { id } =
    useParams<{
      id: string
    }>()

    const navigate = useNavigate()

  const [
    movie,
    setMovie
  ] = useState<TmdbItem | null>(
    null
  )

  const [
    sidebarOpen,
    setSidebarOpen
  ] = useState(false)

  const [
    playerControlsVisible,
    setPlayerControlsVisible
  ] = useState(true)

  const [
    playerAdShield,
    setPlayerAdShield
  ] = useState(() => getSettings().playerAdShield)

  const shellRef =
    useRef<HTMLDivElement>(null)

  const iframeRef =
    useRef<HTMLIFrameElement>(null)

  const [
    selectedServer,
    setSelectedServer
  ] = useState(() => {
    const storageKey = `server_movie_${id}`
    return normalizePlayerServer(localStorage.getItem(storageKey), storageKey)
  })

  const numId =
    Number(id)

  const movieServers = {
    'Scarlet':
      `https://nxsha.space/embed/movie/${id}?server=VidHindi&lang=hi&color=netflix&brand=Scarlet`,
    'Aurora':
      `https://www.vidstuck.cc/embed/movie/${id}?branding=Aurora&color=E50914`,
    'Titan':
      `https://player.vidmario.net/embed/movie/${id}?autoplay=true&primarycolor=E50914&iconcolor=ffffff`,
    'Orbit':
      `https://embed.vidrift.net/embed/movie/${id}?brand=Orbit&brandColor=E50914`,
    'Phantom':
      `https://vidsrc.wtf/1/movie/${id}?color=E50914`,
    'Ember':
      `https://vidup.to/movie/${id}?autoPlay=true&theme=E50914&hideServer=true`,
    'Flux':
      `https://vidlink.pro/movie/${id}?primaryColor=E50914&title=false&poster=false`,
    'Eclipse':
      `https://player.vidzee.wtf/embed/movie/${id}`,
    'Mirage':
      `https://vidlux.xyz/embed/movie/${id}?color=E50914`,
    'Comet':
      `https://vidsrc.wtf/2/movie/${id}?color=E50914`,
    'Zenith':
      `https://vidsrc.wtf/4/movie/${id}?color=E50914`,
    'Velvet':
      `https://cinesrc.st/embed/movie/${id}?color=%23e50914`,
    'Onyx':
      `https://embed.cinelite.xyz/movie/${id}?color=e50914&brand=Onyx`,
    'Solstice':
      `https://embedo.cc/embed/movie/${id}?color=e50914&brand=Solstice`,
    'Nebula':
      `https://vidnest.fun/movie/${id}`,
}

  const embedUrl =
    movieServers[
      selectedServer as keyof typeof movieServers
    ]

  const isVidsrcServer =
    selectedServer === 'Phantom' ||
    selectedServer === 'Comet' ||
    selectedServer === 'Zenith'

  useEffect(() => {
    const syncSettings = () => {
      setPlayerAdShield(
        getSettings().playerAdShield
      )
    }

    window.addEventListener(
      'storage',
      syncSettings
    )

    return () => {
      window.removeEventListener(
        'storage',
        syncSettings
      )
    }
  }, [])

  useEffect(() => {
    if (!isVidsrcServer) {
      setPlayerControlsVisible(true)
      return
    }

    let timer = 0

    const showControls = () => {
      setPlayerControlsVisible(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        setPlayerControlsVisible(false)
      }, 2600)
    }

    showControls()

    window.addEventListener('mousemove', showControls)
    window.addEventListener('touchstart', showControls)
    window.addEventListener('pointerdown', showControls)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('mousemove', showControls)
      window.removeEventListener('touchstart', showControls)
      window.removeEventListener('pointerdown', showControls)
    }
  }, [isVidsrcServer, embedUrl])

  useEffect(() => {
    localStorage.setItem(
      `server_movie_${id}`,
      selectedServer
    )
  }, [
    selectedServer,
    id
  ])

  useEffect(() => {
    if (!id) return

    getFullDetails(
      numId,
      'movie'
    )
      .then(m => {
        setMovie(m)
      })
      .catch(() => {})
  }, [
    id,
    numId
  ])

  useEffect(() => {
    if (!movie) return

    const handler = (
      event: MessageEvent
    ) => {
      try {
        if (
          (selectedServer === 'Scarlet' && event.origin !== 'https://nxsha.space') ||
          (selectedServer === 'Orbit' && event.origin !== 'https://embed.vidrift.net') ||
          (selectedServer === 'Titan' && event.origin !== 'https://player.vidmario.net')
        ) return

        const msg =
          typeof event.data ===
          'string'
            ? JSON.parse(
                event.data
              )
            : event.data

        /* ─────────────────────────
           VIDSRC / MEDIA_DATA
        ───────────────────────── */

        if (
          msg?.type ===
            'MEDIA_DATA' &&
          msg.data
        ) {
          const media =
            Object.values(
              msg.data
            )[0] as any

          if (!media) return

          saveProgress({
            id:
              Number(
                media.id
              ) || numId,

            mediaType:
              media.type ||
              'movie',

            title:
              media.title ||
              movie.title,

            poster:
              media.poster_path
                ? `https://image.tmdb.org/t/p/w500${media.poster_path}`
                : movie.poster,

            backdrop:
              media.backdrop_path
                ? `https://image.tmdb.org/t/p/original${media.backdrop_path}`
                : movie.backdrop,

            progress:
              Math.round(
                ((media.progress
                  ?.watched ||
                  0) /
                  (media.progress
                    ?.duration ||
                    1)) *
                  100
              ),

            timestamp:
              media.progress
                ?.watched ||
              0,

            duration:
              media.progress
                ?.duration ||
              0
          })
        }

        /* ─────────────────────────
           PLAYER_EVENT
        ───────────────────────── */

        const vidriftEvent =
          msg?.type === 'vidrift:progress' || msg?.type === 'vidrift:ended'
        const playerEventData = vidriftEvent ? msg : msg?.data
        const evType = msg?.type === 'vidrift:progress'
          ? 'timeupdate'
          : msg?.type === 'vidrift:ended'
            ? 'ended'
            : playerEventData?.event

        if (
          (msg?.type === 'PLAYER_EVENT' ||
            msg?.type === 'progress' ||
            vidriftEvent) &&
          playerEventData
        ) {
          const {
            currentTime,
            duration,
            progress,
            timestamp
          } = playerEventData

          if (
            (evType ===
              'timeupdate' ||
              evType ===
                'pause' ||
              evType ===
                'ended') &&
            duration > 0
          ) {
            saveProgress({
              id: numId,

              mediaType:
                'movie',

              title:
                movie.title,

              poster:
                movie.poster,

              backdrop:
                movie.backdrop,

              progress:
                Math.round(progress ?? ((currentTime || 0) / duration) * 100),

              timestamp:
                currentTime ||
                timestamp ||
                0,

              duration
            })
          }
        }
      } catch {}
    }

    window.addEventListener(
      'message',
      handler
    )

    return () =>
      window.removeEventListener(
        'message',
        handler
      )
  }, [
    movie,
    numId,
    selectedServer
  ])

  useEffect(() => {
    if (!movie) return

    const startedAt =
      Date.now()

    const initialProgress =
      getProgress(
        numId,
        'movie'
      )

    const initialTimestamp =
      initialProgress?.timestamp || 0

    const duration =
      movie.runtime
        ? movie.runtime * 60
        : initialProgress?.duration || 0

    const saveFallbackProgress = () => {
      const elapsed =
        Math.floor(
          (Date.now() - startedAt) /
            1000
        )

      const existing =
        getProgress(
          numId,
          'movie'
        )

      if (
        elapsed < 20 &&
        !existing
      ) {
        return
      }

      const timestamp =
        Math.max(
          existing?.timestamp || 0,
          initialTimestamp + elapsed
        )

      saveProgress({
        id: numId,
        mediaType: 'movie',
        title: movie.title,
        poster: movie.poster,
        backdrop: movie.backdrop,
        progress: duration
          ? Math.min(
              99,
              Math.max(
                2,
                Math.round(
                  (timestamp / duration) *
                    100
                )
              )
            )
          : Math.max(
              existing?.progress || 0,
              2
            ),
        timestamp,
        duration
      })
    }

    const timer =
      window.setInterval(
        saveFallbackProgress,
        15000
      )

    return () => {
      window.clearInterval(timer)
      saveFallbackProgress()
    }
  }, [
    movie,
    numId,
    selectedServer
  ])

  return (
    <div
      ref={shellRef}
      className={isVidsrcServer && !playerControlsVisible ? 'player-controls-idle' : ''}
      style={{
        position: 'fixed',

        inset: 0,

        width: '100vw',

        height: '100dvh',

        background:
          '#000',

        overflow:
          'hidden',

        zIndex: 9999
      }}
    >
      {/* Back Button */}

      <button
        className="player-back-button"
        onClick={() => {
          navigate('/')
        }}
        style={{
          position:
            'absolute',

          top: 18,

          left: 18,

          zIndex: 10000,

          width: 48,

          height: 48,

          borderRadius:
            '50%',

          border: 'none',

          background:
            'rgba(0,0,0,0.55)',

          backdropFilter:
            'blur(8px)',

          color: 'white',

          display: 'flex',

          alignItems:
            'center',

          justifyContent:
            'center',

          cursor:
            'pointer',

          transition:
            '0.2s'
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

      {/* Player */}

      <PlayerIframe
        iframeRef={iframeRef}
        src={embedUrl}
        adShield={playerAdShield}
        title={movie?.title || 'Movie'}
      />

      <PlayerFrameControls
        targetRef={shellRef}
        iframeRef={iframeRef}
        show={isVidsrcServer}
        visible={playerControlsVisible}
      />

      {isVidsrcServer && !playerControlsVisible && (
        <button
          type="button"
          className="player-wake-layer"
          aria-label="Show player controls"
          onClick={() => setPlayerControlsVisible(true)}
        />
      )}

      {/* Sidebar */}

      <PlayerSidebar
        open={sidebarOpen}
        setOpen={
          setSidebarOpen
        }
        selectedServer={
          selectedServer
        }
        setSelectedServer={
          setSelectedServer
        }
        controlsVisible={
          !isVidsrcServer || playerControlsVisible
        }
      />
    </div>
  )
}
