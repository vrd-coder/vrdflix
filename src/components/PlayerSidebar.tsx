import { useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  MonitorPlay,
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
  onSeasonChange,
  onEpisodeChange,
}: Props) {
  const [serversOpen, setServersOpen] = useState(false)

  const servers = [
    'MAIN 1',
    'MAIN 2',
    'MAIN 3',
    'MAIN 4',
    'MAIN 5',
    'MAIN 6',
    'MULTILANGUAGE',
    'PREMIUM EMBEDS',
  ]

  return (
    <>
      <button
        className={`player-sidebar-toggle ${open ? 'is-open' : ''}`}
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

          {isTv && (
            <section className="player-sidebar-section">
              <div className="player-sidebar-label">
                <Clapperboard size={15} />
                Episodes
              </div>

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

              <div className="sidebar-episodes">
                {episodes?.map(ep => {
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
