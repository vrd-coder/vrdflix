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
  saveProgress
} from '../lib/storage'

import type {
  TmdbItem
} from '../lib/tmdb'

import PlayerSidebar
from '../components/PlayerSidebar'
import { normalizePlayerServer } from '../lib/playerServers'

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
    const storageKey = `server_tv_${id}`
    return normalizePlayerServer(localStorage.getItem(storageKey), storageKey)
  })

  const numId =
    Number(id)

  const currentSeason =
    Number(season) || 1

  const currentEpisode =
    Number(episode) || 1

  const tvServers = {
  'VRDFLIX':
    `https://www.vidstuck.cc/embed/tv/${id}/${currentSeason}/${currentEpisode}?branding=VRDFLIX&color=E50914`,

  'VRDFLIX 3':
    `https://embed.vidrift.net/embed/tv/${id}/${currentSeason}/${currentEpisode}?brand=VRDFLIX%203&brandColor=E50914`,

  'VRDFLIX 2':
    `https://player.vidmario.net/embed/tv/${id}/${currentSeason}/${currentEpisode}?autoplay=true&primarycolor=E50914&iconcolor=ffffff&autonext=true`,

  'VRDFLIX 4':
    `https://vidsrc.wtf/1/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`,

  'VRDFLIX 5':
    `https://vidup.to/tv/${id}/${currentSeason}/${currentEpisode}?autoPlay=true&theme=E50914&hideServer=true`,

  'VRDFLIX 6':
    `https://vidlink.pro/tv/${id}/${currentSeason}/${currentEpisode}?primaryColor=E50914&title=false&poster=false`,

  'VRDFLIX 7':
    `https://embedmaster.link/v2ayaano2q7odbq8rn/tv/${id}/${currentSeason}/${currentEpisode}`,

  'VRDFLIX 8':
    `https://player.vidzee.wtf/embed/tv/${id}/${currentSeason}/${currentEpisode}`,

  'VRDFLIX 9':
    `https://vidlux.xyz/embed/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`,

  'VRDFLIX 10':
    `https://nhdapi.com/embed/tv/${id}/${currentSeason}/${currentEpisode}?lang=Hindi&autoplay=true&autonext=true&primarycolor=E50914`,

  'VRDFLIX 11':
    `https://anyembed.com/embed/tmdb-tv-${id}-${currentSeason}-${currentEpisode}?theme=red`,

  'VRDFLIX 12':
    `https://vidsrc.wtf/2/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`,

  'VRDFLIX 13':
    `https://vidsrc.wtf/4/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`,

  'VRDFLIX 14':
    `https://nxsha.space/embed/tv/${id}/${currentSeason}/${currentEpisode}?color=netflix&brand=VRDFLIX%2014`,

  'VRDFLIX 15':
    `https://cinesrc.st/embed/tv/${id}?s=${currentSeason}&e=${currentEpisode}&color=%23e50914`,

  'VRDFLIX 16':
    `https://embed.cinelite.xyz/tv/${id}/${currentSeason}/${currentEpisode}?color=e50914&brand=VRDFLIX%2016`,

  'VRDFLIX 17':
    `https://embedo.cc/embed/tv/${id}/${currentSeason}/${currentEpisode}?color=e50914&brand=VRDFLIX%2017`,

  'VRDFLIX 18':
    `https://vidnest.fun/tv/${id}/${currentSeason}/${currentEpisode}`,

  'VRDFLIX 19':
    `https://f.rivo.st/embed/tv/${id}/${currentSeason}/${currentEpisode}`
}
  const embedUrl =
    tvServers[
      selectedServer as keyof typeof tvServers
    ]

  /* ─────────────────────────
     SAVE SERVER
  ───────────────────────── */

  useEffect(() => {
    localStorage.setItem(
      `server_tv_${id}`,
      selectedServer
    )
  }, [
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

    const handler = (
      event: MessageEvent
    ) => {
      try {
        if (
          (selectedServer === 'VRDFLIX 2' && event.origin !== 'https://player.vidmario.net') ||
          (selectedServer === 'VRDFLIX 3' && event.origin !== 'https://embed.vidrift.net')
        ) return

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
                'tv',

              title:
                show.title,

              poster:
                show.poster,

              backdrop:
                show.backdrop,

              progress:
                Math.round(progress ?? ((currentTime || 0) / duration) * 100),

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
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100dvh',
    border: 'none',
    background: '#000'
  }}
  allowFullScreen
  allow="fullscreen *; autoplay *; picture-in-picture *; encrypted-media *"
  title={show?.title || 'TV Show'}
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
          setSelectedServer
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
