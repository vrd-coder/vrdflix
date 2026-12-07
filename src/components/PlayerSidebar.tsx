import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  List,
  MonitorPlay,
  Search,
  Sparkles,
} from 'lucide-react'

interface Props {
  open: boolean
  setOpen: (v: boolean) => void
  selectedServer: string
  setSelectedServer: (v: string) => void
  isTv?: boolean
  seasons?: any[]
  currentSeason?: number
  currentEpisode?: number
  episodes?: any[]
  isAnime?: boolean
  animeLanguage?: 'sub' | 'dub'
  onAnimeLanguageChange?: (language: 'sub' | 'dub') => void
  animeEpisodeCount?: number
  animeNextAiringText?: string
  controlsVisible?: boolean
  onSeasonChange?: (season: number) => void
  onEpisodeChange?: (episode: number) => void
}

export default function PlayerSidebar({
  open,
  setOpen,
  selectedServer,
  setSelectedServer,
  isTv,
  seasons,
  currentSeason,
  currentEpisode,
  episodes,
  isAnime,
  animeLanguage = 'sub',
  onAnimeLanguageChange,
  animeEpisodeCount,
  animeNextAiringText,
  controlsVisible = true,
  onSeasonChange,
  onEpisodeChange,
}: Props) {
  const [serversOpen, setServersOpen] = useState(false)
  const [episodeQuery, setEpisodeQuery] = useState('')
  const [animeRangeStart, setAnimeRangeStart] = useState(() => {
    const episode = currentEpisode || 1
    return Math.floor((episode - 1) / 100) * 100 + 1
  })

  const servers = [
  ...(isAnime ? ['MEGAPLAY'] : []),

  'VRDFLIX 1',
  'VRDFLIX 2',

  'VRDFLIX 3',
  'MAIN 2',
  'MAIN 3',
  'MAIN 4',
  'VRDFLIX 5',
  'MAIN 6',

  'BACKUP',
  'NHD',
  'ANYSTREAM',

  'MULTILANGUAGE',
  'PREMIUM EMBEDS',
]
  const animeTotal =
    animeEpisodeCount ||
    seasons?.find(season => Number(season.season) === currentSeason)?.episodes ||
    episodes?.length ||
    1

  const animeRanges = useMemo(() => {
    const rangeCount = Math.max(1, Math.ceil(animeTotal / 100))
    return Array.from({ length: rangeCount }, (_, idx) => {
      const start = idx * 100 + 1
      const end = Math.min((idx + 1) * 100, animeTotal)
      return { start, end }
    })
  }, [animeTotal])

  const animeEpisodes = useMemo(() => {
    if (episodeQuery.trim()) {
      return Array.from({ length: animeTotal }, (_, idx) => idx + 1).filter(episode =>
        String(episode).includes(episodeQuery.trim())
      )
    }

    const range = animeRanges.find(item => item.start === animeRangeStart) || animeRanges[0]
    return Array.from({ length: Math.max(0, range.end - range.start + 1) }, (_, idx) => range.start + idx)
  }, [animeRangeStart, animeRanges, episodeQuery])

  const animeSeasons =
    isAnime
      ? (seasons || []).filter(season => season.showSeasonSelector)
      : seasons

  const filteredTvEpisodes = useMemo(() => {
    if (!episodeQuery.trim()) return episodes || []

    const query = episodeQuery.trim().toLowerCase()
    return (episodes || []).filter(ep => {
      const episodeNumber = String(ep.episode || ep.episode_number || '')
      const title = String(ep.title || ep.name || '').toLowerCase()
      return episodeNumber.includes(query) || title.includes(query)
    })
  }, [episodes, episodeQuery])

  useEffect(() => {
    if (!currentEpisode || episodeQuery.trim()) return
    setAnimeRangeStart(Math.floor((currentEpisode - 1) / 100) * 100 + 1)
  }, [currentEpisode, episodeQuery])

  return (
    <>
      <button
        className={`player-sidebar-toggle ${open ? 'is-open' : ''} ${!controlsVisible ? 'is-hidden' : ''}`}
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close player settings' : 'Open player settings'}
      >
        <ChevronRight size={25} />
      </button>

      <aside className={`player-sidebar ${open ? 'is-open' : ''}`}>
        <div className="player-sidebar-glow" />

        <div className="player-sidebar-content">
          <header className="player-sidebar-header">
            <div className="player-sidebar-kicker">
              <Sparkles size={16} />
              Player Control
            </div>
            <h2>Streaming Settings</h2>
            <p>Switch servers, jump episodes, and keep the player tuned without leaving the screen.</p>
          </header>

          <section className="player-sidebar-section">
            <div className="player-sidebar-label">
              <MonitorPlay size={15} />
              Streaming Server
            </div>

            <div className="server-select">
              <button
                className={`server-select-trigger ${serversOpen ? 'is-open' : ''}`}
                onClick={() => setServersOpen(!serversOpen)}
              >
                <span>{selectedServer}</span>
                <ChevronDown size={18} />
              </button>

              {serversOpen && (
                <div className="server-menu">
                  {servers.map(server => {
                    const active = selectedServer === server

                    return (
                      <button
                        key={server}
                        className={`server-menu-item ${active ? 'is-active' : ''}`}
                        onClick={() => {
                          setSelectedServer(server)
                          setServersOpen(false)
                        }}
                      >
                        <span>{server}</span>
                        {active && <Check size={17} />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          {isAnime && (
            <section className="player-sidebar-section">
              <div className="player-sidebar-label">
                <Clapperboard size={15} />
                Audio Version
              </div>
              <div className="anime-language-switch">
                {(['sub', 'dub'] as const).map(language => (
                  <button
                    key={language}
                    type="button"
                    className={animeLanguage === language ? 'is-active' : ''}
                    onClick={() => onAnimeLanguageChange?.(language)}
                  >
                    {language.toUpperCase()}
                  </button>
                ))}
              </div>
            </section>
          )}

          {isTv && (
            <section className="player-sidebar-section">
              <div className="player-sidebar-label">
                <Clapperboard size={15} />
                Episodes
              </div>

              {isAnime ? (
                <>
                  {animeSeasons && animeSeasons.length > 1 && (
                    <label className="season-select anime-season-select">
                      <select
                        value={currentSeason}
                        onChange={e => onSeasonChange?.(Number(e.target.value))}
                      >
                        {animeSeasons.map(s => (
                          <option key={s.season} value={s.season}>
                            Season {s.season}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={17} />
                    </label>
                  )}

                  <div className="anime-episode-toolbar">
                    <div className="anime-range-select">
                      <button type="button" onClick={() => setServersOpen(false)}>
                        <List size={16} />
                      </button>
                      <label>
                        <select
                          value={animeRangeStart}
                          onChange={e => setAnimeRangeStart(Number(e.target.value))}
                        >
                          {animeRanges.map(range => (
                            <option key={range.start} value={range.start}>
                              {String(range.start).padStart(3, '0')}-{String(range.end).padStart(3, '0')}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={15} />
                      </label>
                    </div>

                    <label className="sidebar-episode-search">
                      <Search size={16} />
                      <input
                        value={episodeQuery}
                        onChange={e => setEpisodeQuery(e.target.value)}
                        placeholder="Find episode number"
                        inputMode="numeric"
                      />
                    </label>
                  </div>

                  <div className="anime-episode-grid">
                    {animeEpisodes.map(episode => (
                      <button
                        key={episode}
                        type="button"
                        className={currentEpisode === episode ? 'is-active' : ''}
                        onClick={() => onEpisodeChange?.(episode)}
                      >
                        {episode}
                      </button>
                    ))}
                  </div>

                  {animeNextAiringText && (
                    <div className="anime-next-airing">
                      {animeNextAiringText}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <label className="season-select">
                    <select
                      value={currentSeason}
                      onChange={e => onSeasonChange?.(Number(e.target.value))}
                    >
                      {seasons?.map(s => (
                        <option key={s.season} value={s.season}>
                          Season {s.season}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={17} />
                  </label>

                  <label className="sidebar-episode-search tv-search">
                    <Search size={16} />
                    <input
                      value={episodeQuery}
                      onChange={e => setEpisodeQuery(e.target.value)}
                      placeholder="Search episode"
                    />
                  </label>

                  <div className="sidebar-episodes">
                    {filteredTvEpisodes.map(ep => {
                      const active = currentEpisode === ep.episode

                      return (
                        <button
                          key={ep.id}
                          className={`sidebar-episode-card ${active ? 'is-active' : ''}`}
                          onClick={() => onEpisodeChange?.(ep.episode)}
                        >
                          <div className="sidebar-episode-thumb">
                            {ep.still ? (
                              <img src={ep.still} alt={ep.title} />
                            ) : (
                              <Clapperboard size={22} />
                            )}
                            <span>{ep.episode}</span>
                          </div>

                          <div className="sidebar-episode-copy">
                            <strong>{ep.title}</strong>
                            <span>{ep.runtime || 45} min</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          )}

          <section className="player-sidebar-note">
            <div>Premium Streaming</div>
            <p>Server changes are saved, and watch progress keeps tracking across supported players.</p>
          </section>
        </div>
      </aside>
    </>
  )
}
