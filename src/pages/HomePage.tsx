import { useEffect, useState, useCallback } from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Row from '../components/Row'
import ContinueWatching from '../components/ContinueWatching'
import Footer from '../components/Footer'
import HeroSkeleton from '../components/HeroSkeleton'
import SkeletonRow from '../components/SkeletonRow'
import InfoModal from '../components/InfoModal'
import ExploreModal from '../components/ExploreModal'
import AuthModal from '../components/AuthModal'
import { getHomeCatalog } from '../lib/tmdb'
import { getWatchlist } from '../lib/storage'
import type { TmdbItem } from '../lib/tmdb'
import {
  addNotification,
  getNotifications
} from '../lib/storage'

import {
  getLatestReleases
} from '../lib/tmdb'


interface Catalog {
  trending: TmdbItem[]; popularMovies: TmdbItem[]; popularTv: TmdbItem[]
  topRated: TmdbItem[]; anime: TmdbItem[]; action: TmdbItem[]; comedy: TmdbItem[]
  drama: TmdbItem[]; horror: TmdbItem[]; scifi: TmdbItem[]; topTv: TmdbItem[]; topRatedTv: TmdbItem[]
}

interface InfoTarget { id: number; type: 'movie' | 'tv' }
interface ExploreTarget { title: string; genreId: number; type: 'movie' | 'tv' }

export default function HomePage() {
  const [data, setData] = useState<Catalog | null>(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState<InfoTarget | null>(null)
  const [explore, setExplore] = useState<ExploreTarget | null>(null)
  const [showAuth, setShowAuth] = useState(false)
  const [authVersion, setAuthVersion] = useState(0)
  const [historyVersion, setHistoryVersion] = useState(0)
  const [watchlist, setWatchlist] = useState<TmdbItem[]>([])

  useEffect(() => { getHomeCatalog().then(setData).catch(e => setError(e.message || 'Failed to load')) }, [])
  useEffect(() => {
  async function checkNewReleases() {
    try {
      const releases =
        await getLatestReleases()

      const existing =
        getNotifications()

      releases.forEach(item => {
        const alreadyExists =
          existing.some(
            n =>
              n.title === item.title
          )

        if (!alreadyExists) {
          addNotification({
            title: item.title,

            message: `${
              item.mediaType === 'movie'
                ? 'Movie'
                : 'TV Show'
            } released today`,

            poster: item.poster
          })
        }
      })
    } catch {}
  }

  checkNewReleases()
}, [])
  useEffect(() => { setWatchlist(getWatchlist()) }, [historyVersion, info])

  const openInfo = useCallback((item: TmdbItem) => setInfo({ id: item.id, type: item.mediaType }), [])
  const openExplore = useCallback((title: string, genreId: number, type: 'movie' | 'tv') =>
    setExplore({ title, genreId, type }), [])

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem', padding: '2rem', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem' }}>⚠️</div>
      <h2>Could not load content</h2>
      <p style={{ color: 'var(--fg2)', maxWidth: 400 }}>{error}</p>
      {error.includes('VITE_TMDB_KEY') && (
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 10, padding: '1rem 1.5rem', textAlign: 'left', maxWidth: 480 }}>
          <p style={{ fontWeight: 700, marginBottom: 8 }}>Setup required:</p>
          <p style={{ color: 'var(--fg2)', fontSize: '0.85rem', lineHeight: 1.6 }}>
            1. Get a free API key from <a href="https://www.themoviedb.org/settings/api" target="_blank" style={{ color: 'var(--red)' }}>themoviedb.org</a><br />
            2. Create a <code style={{ color: '#fbbf24' }}>.env</code> file: <code style={{ color: '#4ade80' }}>VITE_TMDB_KEY=your_key</code><br />
            3. On Vercel: Project → Settings → Environment Variables
          </p>
        </div>
      )}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh' }}>
      <Navbar onAuthClick={() => setShowAuth(true)} onInfo={openInfo} authVersion={authVersion} />

      {!data ? (
        <>
          <HeroSkeleton />
          <div style={{ marginTop: '2rem' }}>{Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}</div>
        </>
      ) : (
        <>
          <Hero items={data.trending} onInfo={openInfo} />
          <div style={{ marginTop: '-4rem', position: 'relative', zIndex: 2 }}>
            <ContinueWatching version={historyVersion} />

            {watchlist.length > 0 && (
              <div id="my-list">
                <Row title="My List" items={watchlist} badge="SAVED" onInfo={openInfo} />
              </div>
            )}

            <Row title="Trending This Week" items={data.trending} badge="HOT" top10 onInfo={openInfo} />
            <Row title="Popular Movies" items={data.popularMovies} onInfo={openInfo}
              onExplore={() => openExplore('Popular Movies', 28, 'movie')} />
            <Row title="Top 10 Movies Today" items={data.topRated.slice(0, 10)} top10 onInfo={openInfo} />
            <Row title="Popular TV Shows" items={data.popularTv} onInfo={openInfo}
              onExplore={() => openExplore('Popular TV Shows', 18, 'tv')} />
            <Row title="Top 10 TV Shows Today" items={data.topTv.slice(0, 10)} top10 onInfo={openInfo} />
            <Row title="Action & Adventure" items={data.action} onInfo={openInfo}
              onExplore={() => openExplore('Action & Adventure Movies', 28, 'movie')} />
            <Row title="Comedy Movies" items={data.comedy} onInfo={openInfo}
              onExplore={() => openExplore('Comedy Movies', 35, 'movie')} />
            <Row title="Drama Movies" items={data.drama} onInfo={openInfo}
              onExplore={() => openExplore('Drama Movies', 18, 'movie')} />
            <Row title="Horror Movies" items={data.horror} onInfo={openInfo}
              onExplore={() => openExplore('Horror Movies', 27, 'movie')} />
            <Row title="Sci-Fi Movies" items={data.scifi} onInfo={openInfo}
              onExplore={() => openExplore('Sci-Fi Movies', 878, 'movie')} />
            <Row title="Anime" items={data.anime} badge="🔥" onInfo={openInfo}
              onExplore={() => openExplore('Anime', 16, 'tv')} />
            <Row title="Top Rated TV Shows" items={data.topRatedTv} onInfo={openInfo}
              onExplore={() => openExplore('Top Rated TV Shows', 18, 'tv')} />
          </div>
          <Footer />
        </>
      )}

      {info && (
        <InfoModal id={info.id} type={info.type}
          onClose={() => { setInfo(null); setHistoryVersion(v => v + 1) }} />
      )}
      {explore && (
        <ExploreModal title={explore.title} genreId={explore.genreId} type={explore.type}
          onClose={() => setExplore(null)}
          onSelect={item => { setExplore(null); openInfo(item) }} />
      )}
      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)}
          onSuccess={() => { setShowAuth(false); setAuthVersion(v => v + 1) }} />
      )}
    </div>
  )
}
