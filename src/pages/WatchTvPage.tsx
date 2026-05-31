import {
  useEffect,
  useState
} from 'react'

import {
  useParams,
  useNavigate
} from 'react-router-dom'

import {
  getFullDetails,
  getSeasonDetails
} from '../lib/tmdb'

import {
  getProgress,
  saveProgress
} from '../lib/storage'

import type {
  TmdbItem
} from '../lib/tmdb'

import PlayerSidebar
from '../components/PlayerSidebar'

export default function WatchTvPage() {
  const {
    id,
    season,
    episode
  } = useParams<{
    id: string
    season: string
    episode: string
  }>()

  const navigate =
    useNavigate()

  const [
    show,
    setShow
  ] = useState<TmdbItem | null>(
    null
  )

  const [
    episodes,
    setEpisodes
  ] = useState<any[]>([])

  const [
    sidebarOpen,
    setSidebarOpen
  ] = useState(false)

  const [
    selectedServer,
    setSelectedServer
  ] = useState(() => {
    return (
      localStorage.getItem(
        `server_tv_${id}`
      ) || 'MAIN 1'
    )
  })

  const [
    serverPreferenceLocked,
    setServerPreferenceLocked
  ] = useState(() =>
    Boolean(
      localStorage.getItem(
        `server_tv_${id}`
      )
    )
  )

  const numId =
    Number(id)

  const currentSeason =
    Number(season) || 1

  const currentEpisode =
    Number(episode) || 1

  const handleSelectServer = (
    server: string
  ) => {
    setServerPreferenceLocked(true)
    setSelectedServer(server)
  }

  useEffect(() => {
    const savedServer =
      localStorage.getItem(
        `server_tv_${id}`
      )

    setServerPreferenceLocked(
      Boolean(savedServer)
    )
    setSelectedServer(
      savedServer || 'MAIN 1'
    )
  }, [id])

  const tvServers = {
    'MAIN 1':
      `https://player.videasy.net/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914&overlay=true&autoplayNextEpisode=true`,

    'MAIN 2':
      `https://vidsrc.wtf/1/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`,

    'MAIN 3':
      `https://vidup.to/tv/${id}/${currentSeason}/${currentEpisode}?autoPlay=true&theme=E50914&hideServer=true`,

    'MAIN 4':
      `https://vidlink.pro/tv/${id}/${currentSeason}/${currentEpisode}?primaryColor=E50914&title=false&poster=false`,

    'MAIN 5':
      `https://vidrock.ru/tv/${id}/${currentSeason}/${currentEpisode}?autoplay=true&autonext=true&episodeselector=false&theme=E50914&download=false`,

    'MAIN 6':
      `https://player.vidzee.wtf/embed/tv/${id}/${currentSeason}/${currentEpisode}`,

    MULTILANGUAGE:
      `https://vidsrc.wtf/2/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`,

    'PREMIUM EMBEDS':
      `https://vidsrc.wtf/4/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`
  }

  const embedUrl =
    tvServers[
      selectedServer as keyof typeof tvServers
    ]

  /* ─────────────────────────
     SAVE SERVER
  ───────────────────────── */

  useEffect(() => {
    if (
      !serverPreferenceLocked &&
      selectedServer === 'MAIN 1'
    ) {
      return
    }

    localStorage.setItem(
      `server_tv_${id}`,
      selectedServer
    )
  }, [
    serverPreferenceLocked,
    selectedServer,
    id
  ])

  /* ─────────────────────────
     LOAD EPISODES
  ───────────────────────── */

  useEffect(() => {
    getSeasonDetails(
      numId,
      currentSeason
    )
      .then(setEpisodes)
      .catch(() => {})
  }, [
    numId,
    currentSeason
  ])

  /* ─────────────────────────
     LOAD SHOW
  ───────────────────────── */

  useEffect(() => {
    if (!id) return

    getFullDetails(
      numId,
      'tv'
    )
      .then(s => {
        setShow(s)
      })
      .catch(() => {})
  }, [
    id,
    numId
  ])

  /* ─────────────────────────
     PLAYER EVENTS
  ───────────────────────── */

  useEffect(() => {
    if (!show) return

    const isIndianShow =
      show.originalLanguage === 'hi' ||
      show.originCountry?.includes('IN')

    if (
      isIndianShow &&
      !serverPreferenceLocked &&
      selectedServer !== 'MULTILANGUAGE'
    ) {
      setSelectedServer('MULTILANGUAGE')
      return
    }

    const handler = (
      event: MessageEvent
    ) => {
      try {
        const msg =
          typeof event.data ===
          'string'
            ? JSON.parse(
                event.data
              )
            : event.data

        /* ─────────────────────
           MEDIA_DATA
        ───────────────────── */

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
              'tv',

            title:
              media.title ||
              show.title,

            poster:
              media.poster_path
                ? `https://image.tmdb.org/t/p/w500${media.poster_path}`
                : show.poster,

            backdrop:
              media.backdrop_path
                ? `https://image.tmdb.org/t/p/original${media.backdrop_path}`
                : show.backdrop,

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
              0,

            season:
              media.last_season_watched
                ? Number(
                    media.last_season_watched
                  )
                : currentSeason,

            episode:
              media.last_episode_watched
                ? Number(
                    media.last_episode_watched
                  )
                : currentEpisode
          })
        }

        /* ─────────────────────
           PLAYER_EVENT
        ───────────────────── */

        if (
          (msg?.type ===
            'PLAYER_EVENT' ||
            msg?.type ===
              'progress') &&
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
                'tv',

              title:
                show.title,

              poster:
                show.poster,

              backdrop:
                show.backdrop,

              progress:
                Math.round(
                  progress || 0
                ),

              timestamp:
                currentTime ||
                timestamp ||
                0,

              duration,

              season:
                currentSeason,

              episode:
                currentEpisode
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
    show,
    numId,
    currentSeason,
    currentEpisode,
    serverPreferenceLocked,
    selectedServer
  ])

  useEffect(() => {
    if (!show) return

    const startedAt =
      Date.now()

    const initialProgress =
      getProgress(
        numId,
        'tv'
      )

    const currentEpisodeData =
      episodes.find(
        ep =>
          Number(
            ep.episode ||
              ep.episode_number
          ) === currentEpisode
      )

    const initialTimestamp =
      initialProgress?.season ===
        currentSeason &&
      initialProgress?.episode ===
        currentEpisode
        ? initialProgress.timestamp
        : 0

    const duration =
      (currentEpisodeData?.runtime
        ? currentEpisodeData.runtime * 60
        : 0) ||
      initialProgress?.duration ||
      0

    const saveFallbackProgress = () => {
      const elapsed =
        Math.floor(
          (Date.now() - startedAt) /
            1000
        )

      const existing =
        getProgress(
          numId,
          'tv'
        )

      const sameEpisode =
        existing?.season ===
          currentSeason &&
        existing?.episode ===
          currentEpisode

      const timestamp =
        Math.max(
          sameEpisode
            ? existing?.timestamp || 0
            : 0,
          initialTimestamp + elapsed
        )

      saveProgress({
        id: numId,
        mediaType: 'tv',
        title: show.title,
        poster: show.poster,
        backdrop: show.backdrop,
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
          : sameEpisode
            ? Math.max(
                existing?.progress || 0,
                2
              )
            : 2,
        timestamp,
        duration,
        season: currentSeason,
        episode: currentEpisode
      })
    }

    const timer =
      window.setInterval(
        saveFallbackProgress,
        15000
      )

    saveFallbackProgress()

    return () => {
      window.clearInterval(timer)
      saveFallbackProgress()
    }
  }, [
    show,
    episodes,
    numId,
    currentSeason,
    currentEpisode,
    selectedServer
  ])

  return (
    <div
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
        onClick={() => {
          window.location.href =
            '/'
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
            'pointer'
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

      <iframe
        src={embedUrl}
        style={{
          position:
            'absolute',

          inset: 0,

          width: '100%',

          height: '100dvh',

          border: 'none',

          background:
            '#000'
        }}
        allowFullScreen
        allow="
          autoplay;
          fullscreen;
          picture-in-picture;
          encrypted-media;
          
        "
        title={
          show?.title ||
          'TV Show'
        }
      />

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
          handleSelectServer
        }
        isTv={true}
        seasons={
          (show as any)
            ?.seasons
        }
        currentSeason={
          currentSeason
        }
        currentEpisode={
          currentEpisode
        }
        episodes={
          episodes
        }
        onSeasonChange={season => {
          navigate(
            `/watch/tv/${id}/${season}/1`
          )
        }}
        onEpisodeChange={episode => {
          navigate(
            `/watch/tv/${id}/${currentSeason}/${episode}`
          )
        }}
      />
    </div>
  )
}
