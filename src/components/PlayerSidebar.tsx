import { useState } from 'react'

import {
  ChevronRight,
  Sparkles
} from 'lucide-react'

interface Props {
  open: boolean

  setOpen: (v: boolean) => void

  selectedServer: string

  setSelectedServer: (
    v: string
  ) => void

  isTv?: boolean

  seasons?: any[]

  currentSeason?: number

  currentEpisode?: number

  episodes?: any[]

  onSeasonChange?: (
    season: number
  ) => void

  onEpisodeChange?: (
    episode: number
  ) => void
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

  onEpisodeChange
}: Props) {
  const [serversOpen,
    setServersOpen] =
    useState(false)

  const servers = [
    'MAIN 1',
    'MAIN 2',
    'MAIN 3',
    'MAIN 4',
    'MAIN 5',
    'MAIN 6',
    'MULTILANGUAGE',
    'PREMIUM EMBEDS'
  ]

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() =>
          setOpen(!open)
        }
        style={{
          position: 'absolute',

          top: '50%',

          right: open ? 380 : 0,

          transform:
            'translateY(-50%)',

          zIndex: 10001,

          width: 46,

          height: 90,

          border: 'none',

          borderRadius:
            '18px 0 0 18px',

          background:
            'linear-gradient(to bottom, rgba(28,28,32,0.96), rgba(10,10,12,0.96))',

          backdropFilter:
            'blur(30px)',

          boxShadow:
            '0 0 30px rgba(229,9,20,0.18)',

          color: 'white',

          cursor: 'pointer',

          display: 'flex',

          alignItems:
            'center',

          justifyContent:
            'center',

          transition:
            'all 0.28s ease'
        }}
      >
        <ChevronRight
          size={24}
          style={{
            transform: open
              ? 'rotate(180deg)'
              : 'rotate(0deg)',

            transition: '0.25s'
          }}
        />
      </button>

      {/* Sidebar */}
      <div
        style={{
          position: 'absolute',

          top: 0,

          right: 0,

          width: 380,

          height: '100%',

          background:
            'linear-gradient(to bottom, rgba(18,18,20,0.98), rgba(8,8,10,0.99))',

          backdropFilter:
            'blur(45px)',

          borderLeft:
            '1px solid rgba(229,9,20,0.16)',

          zIndex: 10000,

          transform: open
            ? 'translateX(0)'
            : 'translateX(100%)',

          transition:
            'transform 0.3s ease',

          overflowY: 'auto',

          boxShadow:
            '-30px 0 100px rgba(0,0,0,0.82)'
        }}
      >
        <div
          style={{
            padding: '1.35rem'
          }}
        >
          {/* Header */}
          <div
            style={{
              marginBottom: '1.8rem'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems:
                  'center',
                gap: '0.55rem',

                marginBottom: 8
              }}
            >
              <Sparkles
                size={18}
                color="#E50914"
              />

              <div
                style={{
                  color: 'white',

                  fontSize:
                    '1.2rem',

                  fontWeight: 800
                }}
              >
                Player Settings
              </div>
            </div>

            <div
              style={{
                color: '#8b8b92',

                fontSize:
                  '0.84rem',

                lineHeight: 1.5
              }}
            >
              Premium multi-server
              streaming experience
            </div>
          </div>

          {/* Server Selection */}
          <div
            style={{
              marginBottom: '1.9rem'
            }}
          >
            <div
              style={{
                color: '#9a9aa0',

                fontSize:
                  '0.72rem',

                textTransform:
                  'uppercase',

                letterSpacing:
                  '0.11em',

                marginBottom:
                  '0.8rem'
              }}
            >
              Streaming Server
            </div>

            <div
              style={{
                position:
                  'relative'
              }}
            >
              <button
                onClick={() =>
                  setServersOpen(
                    !serversOpen
                  )
                }
                style={{
                  width: '100%',

                  padding:
                    '1rem 1rem',

                  borderRadius: 18,

                  border:
                    '1px solid rgba(229,9,20,0.15)',

                  background:
                    'rgba(255,255,255,0.035)',

                  color: 'white',

                  display: 'flex',

                  alignItems:
                    'center',

                  justifyContent:
                    'space-between',

                  cursor: 'pointer',

                  fontWeight: 700,

                  fontSize:
                    '0.94rem',

                  backdropFilter:
                    'blur(18px)'
                }}
              >
                {selectedServer}

                <span
                  style={{
                    color:
                      '#E50914'
                  }}
                >
                  ▼
                </span>
              </button>

              {serversOpen && (
                <div
                  style={{
                    position:
                      'absolute',

                    top: '110%',

                    left: 0,

                    right: 0,

                    background:
                      'rgba(12,12,14,0.98)',

                    border:
                      '1px solid rgba(229,9,20,0.14)',

                    borderRadius: 18,

                    overflow:
                      'hidden',

                    zIndex: 99999,

                    backdropFilter:
                      'blur(24px)',

                    boxShadow:
                      '0 10px 40px rgba(0,0,0,0.5)'
                  }}
                >
                  {servers.map(
                    server => (
                      <button
                        key={
                          server
                        }
                        onClick={() => {
                          setSelectedServer(
                            server
                          )

                          setServersOpen(
                            false
                          )
                        }}
                        style={{
                          width:
                            '100%',

                          padding:
                            '1rem',

                          border:
                            'none',

                          background:
                            selectedServer ===
                            server
                              ? 'linear-gradient(to right, rgba(229,9,20,0.24), rgba(229,9,20,0.06))'
                              : 'transparent',

                          color:
                            'white',

                          textAlign:
                            'left',

                          cursor:
                            'pointer',

                          fontWeight: 600,

                          fontSize:
                            '0.92rem',

                          transition:
                            '0.2s'
                        }}
                      >
                        {server}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {/* TV Navigation */}
          {isTv && (
            <div
              style={{
                marginBottom:
                  '1.9rem'
              }}
            >
              <div
                style={{
                  color: '#9a9aa0',

                  fontSize:
                    '0.72rem',

                  textTransform:
                    'uppercase',

                  letterSpacing:
                    '0.11em',

                  marginBottom:
                    '0.8rem'
                }}
              >
                Episodes
              </div>

              <select
                value={
                  currentSeason
                }
                onChange={e =>
                  onSeasonChange?.(
                    Number(
                      e.target
                        .value
                    )
                  )
                }
                style={{
                  width: '100%',

                  padding:
                    '1rem',

                  borderRadius: 18,

                  border:
                    '1px solid rgba(229,9,20,0.12)',

                  background:
                    'rgba(255,255,255,0.035)',

                  color: 'white',

                  marginBottom:
                    '1rem',

                  outline:
                    'none'
                }}
              >
                {seasons?.map(
                  s => (
                    <option
                      key={
                        s.season
                      }
                      value={
                        s.season
                      }
                    >
                      Season{' '}
                      {
                        s.season
                      }
                    </option>
                  )
                )}
              </select>

              <div
                style={{
                  display:
                    'flex',

                  flexDirection:
                    'column',

                  gap: '0.75rem',

                  maxHeight: 430,

                  overflowY:
                    'auto',

                  paddingRight: 2
                }}
              >
                {episodes?.map(
                  ep => {
                    const active =
                      currentEpisode ===
                      ep.episode

                    return (
                      <button
                        key={
                          ep.id
                        }
                        onClick={() =>
                          onEpisodeChange?.(
                            ep.episode
                          )
                        }
                        style={{
                          display:
                            'flex',

                          alignItems:
                            'center',

                          gap: '0.85rem',

                          width:
                            '100%',

                          border:
                            active
                              ? '1px solid rgba(229,9,20,0.65)'
                              : '1px solid rgba(255,255,255,0.05)',

                          background:
                            active
                              ? 'linear-gradient(to right, rgba(229,9,20,0.18), rgba(229,9,20,0.04))'
                              : 'rgba(255,255,255,0.03)',

                          borderRadius: 18,

                          padding:
                            '0.75rem',

                          cursor:
                            'pointer',

                          transition:
                            '0.22s'
                        }}
                      >
                        <img
                          src={
                            ep.still
                          }
                          alt={
                            ep.title
                          }
                          style={{
                            width: 96,

                            height: 56,

                            objectFit:
                              'cover',

                            borderRadius: 12
                          }}
                        />

                        <div
                          style={{
                            textAlign:
                              'left'
                          }}
                        >
                          <div
                            style={{
                              color:
                                'white',

                              fontWeight: 700,

                              fontSize:
                                '0.87rem',

                              marginBottom: 4
                            }}
                          >
                            {
                              ep.episode
                            }
                            .{' '}
                            {
                              ep.title
                            }
                          </div>

                          <div
                            style={{
                              color:
                                '#8a8a92',

                              fontSize:
                                '0.74rem'
                            }}
                          >
                            {ep.runtime ||
                              45}{' '}
                            min
                          </div>
                        </div>
                      </button>
                    )
                  }
                )}
              </div>
            </div>
          )}

          {/* Info Card */}
          <div
            style={{
              background:
                'linear-gradient(to bottom right, rgba(229,9,20,0.08), rgba(255,255,255,0.02))',

              border:
                '1px solid rgba(229,9,20,0.1)',

              borderRadius: 22,

              padding: '1rem'
            }}
          >
            <div
              style={{
                color: 'white',

                fontWeight: 700,

                marginBottom: 8
              }}
            >
              Premium Streaming
            </div>

            <div
              style={{
                color: '#a0a0a8',

                fontSize:
                  '0.84rem',

                lineHeight: 1.7
              }}
            >
              Instantly switch
              between multiple
              premium streaming
              providers without
              losing watch progress.
            </div>
          </div>
        </div>
      </div>
    </>
  )
}