import { useEffect, useState, useCallback } from 'react'

import Navbar from '../components/Navbar'
import Row from '../components/Row'
import Footer from '../components/Footer'
import InfoModal from '../components/InfoModal'

import { getHomeCatalog } from '../lib/tmdb'

import type { TmdbItem } from '../lib/tmdb'

interface Catalog {
  trending: TmdbItem[]
  popularMovies: TmdbItem[]
  topRated: TmdbItem[]
  action: TmdbItem[]
  comedy: TmdbItem[]
  drama: TmdbItem[]
  horror: TmdbItem[]
  scifi: TmdbItem[]
}

interface InfoTarget {
  id: number
  type: 'movie' | 'tv'
}

export default function MoviesPage() {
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
    'Action',
    'Comedy',
    'Drama',
    'Horror',
    'Sci-Fi'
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
        {/* Header */}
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
            Movies
          </h1>

          {/* Genre Chips */}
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
          activeGenre === 'Trending') && (
          <Row
            title="Trending Movies"
            items={data.trending.filter(
              item =>
                item.mediaType === 'movie'
            )}
            top10
            badge="HOT"
            onInfo={openInfo}
          />
        )}

        {(activeGenre === 'All' ||
          activeGenre === 'Action') && (
          <Row
            title="Action Movies"
            items={data.action.filter(
              item =>
                item.mediaType === 'movie'
            )}
            onInfo={openInfo}
          />
        )}

        {(activeGenre === 'All' ||
          activeGenre === 'Comedy') && (
          <Row
            title="Comedy Movies"
            items={data.comedy.filter(
              item =>
                item.mediaType === 'movie'
            )}
            onInfo={openInfo}
          />
        )}

        {(activeGenre === 'All' ||
          activeGenre === 'Drama') && (
          <Row
            title="Drama Movies"
            items={data.drama.filter(
              item =>
                item.mediaType === 'movie'
            )}
            onInfo={openInfo}
          />
        )}

        {(activeGenre === 'All' ||
          activeGenre === 'Horror') && (
          <Row
            title="Horror Movies"
            items={data.horror.filter(
              item =>
                item.mediaType === 'movie'
            )}
            onInfo={openInfo}
          />
        )}

        {(activeGenre === 'All' ||
          activeGenre === 'Sci-Fi') && (
          <Row
            title="Sci-Fi Movies"
            items={data.scifi.filter(
              item =>
                item.mediaType === 'movie'
            )}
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