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
  getFullDetails,
  getSeasonDetails
} from '../lib/tmdb'

import {
  getProgress,
  getSettings,
  saveProgress
} from '../lib/storage'

import {
  getMegaplayEmbedUrl,
  getAnimeSeasonList,
  getAnimeStreamInfo,
  isAnimeSeries,
  type AnimeSeasonInfo,
  type AnimeStreamInfo
} from '../lib/anime'

import type {
  TmdbItem
} from '../lib/tmdb'

import PlayerSidebar
from '../components/PlayerSidebar'

import PlayerFrameControls from '../components/PlayerFrameControls'
import PlayerIframe from '../components/PlayerIframe'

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

  const [
    animeLanguage,
    setAnimeLanguage
  ] = useState<'sub' | 'dub'>(() => {
    return (
      localStorage.getItem(
        `anime_language_${id}`
      ) as 'sub' | 'dub'
    ) || 'sub'
  })

  const [
    animeInfo,
    setAnimeInfo
  ] = useState<AnimeStreamInfo | null>(null)

  const [
    animeSeasons,
    setAnimeSeasons
  ] = useState<AnimeSeasonInfo[]>([])

  const [
    megaplayEmbedUrl,
    setMegaplayEmbedUrl
  ] = useState('')

  const [
    megaplayLoading,
    setMegaplayLoading
  ] = useState(false)

  const numId =
    Number(id)

  const currentSeason =
    Number(season) || 1

  const currentEpisode =
    Number(episode) || 1

  const isAnime =
    Boolean(animeInfo) ||
    animeSeasons.length > 0 ||
    isAnimeSeries(show)

  const currentAnimeSeason =
    animeSeasons.find(
      item =>
        item.season === currentSeason
    ) ||
    animeInfo

  const megaplayFallbackUrl =
    currentAnimeSeason?.malId
      ? `https://megaplay.buzz/stream/mal/${currentAnimeSeason.malId}/${currentEpisode}/${animeLanguage}`
      : currentAnimeSeason?.anilistId
        ? `https://megaplay.buzz/stream/ani/${currentAnimeSeason.anilistId}/${currentEpisode}/${animeLanguage}`
        : ''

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
      `https://vidsrc.wtf/4/tv/${id}/${currentSeason}/${currentEpisode}?color=E50914`,

    MEGAPLAY:
      megaplayFallbackUrl ||
      megaplayEmbedUrl ||
      (megaplayLoading
        ? 'about:blank'
        : 'about:blank')
  }

  const embedUrl =
    tvServers[
      selectedServer as keyof typeof tvServers
    ]

  const isVidsrcServer =
    selectedServer === 'MAIN 2' ||
    selectedServer === 'MULTILANGUAGE'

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

  const displaySeasons =
    animeSeasons.length > 0
      ? animeSeasons.map(item => ({
          season: item.season,
          name: item.title || `Season ${item.season}`,
          episodes: item.episodes,
          showSeasonSelector: item.showSeasonSelector
        }))
      : (show as any)?.seasons

  const currentSeasonAnimeEpisodes =
    displaySeasons?.find(
      (item: any) =>
        Number(item.season) ===
        currentSeason
    )?.episodes

  const animeEpisodeCount =
    currentSeasonAnimeEpisodes ||
    currentAnimeSeason?.episodes ||
    episodes.length

  const animeNextAiringText =
    currentAnimeSeason?.nextAiringAt
      ? `Next episode scheduled for ${new Date(
          currentAnimeSeason.nextAiringAt * 1000
        ).toLocaleString(undefined, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short',
        })}`
      : ''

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

  useEffect(() => {
    localStorage.setItem(
      `anime_language_${id}`,
      animeLanguage
    )
  }, [animeLanguage, id])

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

  useEffect(() => {
    let cancelled = false

    if (!show) {
      setAnimeInfo(null)
      setAnimeSeasons([])
      setMegaplayEmbedUrl('')
      setMegaplayLoading(false)
      return
    }

    Promise.all([
      getAnimeStreamInfo(show.title),
      getAnimeSeasonList(show.title)
    ])
      .then(([info, seasons]) => {
        if (!cancelled) {
          setAnimeInfo(info)
          setAnimeSeasons(seasons)

          if (
            (info || seasons.length > 0) &&
            !serverPreferenceLocked &&
            selectedServer !== 'MEGAPLAY'
          ) {
            setSelectedServer('MEGAPLAY')
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAnimeInfo(null)
          setAnimeSeasons([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [
    show,
    selectedServer,
    serverPreferenceLocked
  ])

  useEffect(() => {
    let cancelled = false

    setMegaplayEmbedUrl('')

    if (!show || !currentAnimeSeason) {
      setMegaplayLoading(false)
      return
    }

    if (megaplayFallbackUrl) {
      setMegaplayLoading(false)
      return
    }

    setMegaplayLoading(true)

    getMegaplayEmbedUrl({
      title: show.title,
      episode: currentEpisode,
      language: animeLanguage,
      malId: currentAnimeSeason?.malId,
      anilistId: currentAnimeSeason?.anilistId,
    })
      .then(url => {
        if (!cancelled) {
          setMegaplayEmbedUrl(url)
          setMegaplayLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMegaplayEmbedUrl('')
          setMegaplayLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [
    show,
    currentAnimeSeason,
    currentEpisode,
    animeLanguage,
    megaplayFallbackUrl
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

        if (
          (msg?.event === 'time' ||
            msg?.type === 'watching-log' ||
            msg?.event === 'complete') &&
          selectedServer === 'MEGAPLAY'
        ) {
          const watched =
            msg.time ||
            msg.currentTime ||
            0
          const duration =
            msg.duration ||
            0

          if (duration > 0) {
            saveProgress({
              id: numId,
              mediaType: 'tv',
              title: show.title,
              poster: show.poster,
              backdrop: show.backdrop,
              progress:
                msg.percent ||
                Math.round(
                  (watched / duration) *
                    100
                ),
              timestamp: watched,
              duration,
              season: currentSeason,
              episode: currentEpisode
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

      if (
        elapsed < 20 &&
        !existing
      ) {
        return
      }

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

      <PlayerIframe
        iframeRef={iframeRef}
        src={embedUrl}
        adShield={playerAdShield}
        title={show?.title || 'TV Show'}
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
          handleSelectServer
        }
        isTv={true}
        seasons={
          displaySeasons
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
        isAnime={
          isAnime
        }
        animeLanguage={
          animeLanguage
        }
        onAnimeLanguageChange={
          setAnimeLanguage
        }
        animeEpisodeCount={
          animeEpisodeCount
        }
        animeNextAiringText={
          animeNextAiringText
        }
        controlsVisible={
          !isVidsrcServer || playerControlsVisible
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
