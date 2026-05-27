import { useEffect, useState, useCallback } from 'react'

import Navbar from '../components/Navbar'
import Row from '../components/Row'
import Footer from '../components/Footer'
import InfoModal from '../components/InfoModal'

import { getHomeCatalog } from '../lib/tmdb'

import type { TmdbItem } from '../lib/tmdb'

interface Catalog {
  popularTv: TmdbItem[]
  topTv: TmdbItem[]
  topRatedTv: TmdbItem[]
  anime: TmdbItem[]
}

interface InfoTarget {
  id: number
  type: 'movie' | 'tv'
}

export default function TvShowsPage() {
  const [data, setData] =
    useState<Catalog | null>(null)

  const [info, setInfo] =
    useState<InfoTarget | null>(null)

  const [activeGenre, setActiveGenre] =
    useState('All')

  useEffect(() => {
    getHomeCatalog().then(setData)
  }, [])

  const openInfo = useCallback(
    (item: TmdbItem) =>
      setInfo({
        id: item.id,
        type: item.mediaType
      }),
    []
  )

  if (!data) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#0a0a0f'
        }}
      />
    )
  }

  const genres = [
    'All',
    'Popular',
    'Top Rated',
    'Anime'
  ]

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0f'
      }}
    >
      <Navbar onInfo={openInfo} />

      <div
        style={{
          paddingTop: '6rem'
        }}
      >
        <div
          style={{
            padding: '0 2rem'
          }}
        >
          <h1
            style={{
              fontSize: '4rem',
              fontWeight: 800,
              marginBottom: '1.5rem'
            }}
          >
            TV Shows
          </h1>

          <div
            style={{
              display: 'flex',
              gap: '0.8rem',
              overflowX: 'auto',
              paddingBottom: '1rem',
              marginBottom: '2rem'
            }}
          >
            {genres.map(genre => (
              <button
                key={genre}
                onClick={() =>
                  setActiveGenre(genre)
                }
                style={{
                  background:
                    activeGenre === genre
                      ? 'var(--red)'
                      : 'rgba(255,255,255,0.08)',

                  color: 'white',

                  border: 'none',

                  borderRadius: 999,

                  padding:
                    '0.65rem 1.2rem',

                  fontWeight: 600,

                  cursor: 'pointer',

                  whiteSpace: 'nowrap',

                  transition: '0.2s'
                }}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        {(activeGenre === 'All' ||
          activeGenre === 'Popular') && (
          <Row
            title="Popular TV Shows"
            items={data.popularTv.filter(
              item =>
                item.mediaType === 'tv'
            )}
            top10
            badge="HOT"
            onInfo={openInfo}
          />
        )}

        {(activeGenre === 'All' ||
          activeGenre === 'Top Rated') && (
          <Row
            title="Top Rated TV Shows"
            items={data.topRatedTv.filter(
              item =>
                item.mediaType === 'tv'
            )}
            onInfo={openInfo}
          />
        )}

        {(activeGenre === 'All' ||
          activeGenre === 'Anime') && (
          <Row
            title="Anime"
            items={data.anime.filter(
              item =>
                item.mediaType === 'tv'
            )}
            badge="HOT"
            onInfo={openInfo}
          />
        )}

        <Footer />
      </div>

      {info && (
        <InfoModal
          id={info.id}
          type={info.type}
          onClose={() => setInfo(null)}
        />
      )}
    </div>
  )
}