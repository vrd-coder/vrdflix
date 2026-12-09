import { BrowserRouter, Routes, Route } from 'react-router-dom'

import HomePage from './pages/HomePage'
import WatchMoviePage from './pages/WatchMoviePage'
import WatchTvPage from './pages/WatchTvPage'
import MyListPage from './pages/MyListPage'
import ProfilePage from './pages/ProfilePage'

import MoviesPage from './pages/MoviesPage'
import TvShowsPage from './pages/TvShowsPage'
import BrowseLanguagesPage from './pages/BrowseLanguagesPage'
import DownloadPage from './pages/DownloadPage'
import PwaInstallPrompt from './components/PwaInstallPrompt'
import BraveBrowserNotice from './components/BraveBrowserNotice'
import DevToolsNotice from './components/DevToolsNotice'
import { isInstalledAppContext } from './lib/appContext'
import FaqPage from './pages/FaqPage'
import PricingPage from './pages/PricingPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'
import TermsOfUsePage from './pages/TermsOfUsePage'
import SettingsPage from './pages/SettingsPage'
import SportsPage from './pages/SportsPage'
import LiveTvPage from './pages/LiveTvPage'
import RandomPickPage from './pages/RandomPickPage'
import PersonPage from './pages/PersonPage'
import SearchResultsPage from './pages/SearchResultsPage'
import AiModePage from './pages/AiModePage'
import ReleaseCalendarPage from './pages/ReleaseCalendarPage'
import { useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './lib/firebase'
import { restoreCloudData } from './lib/restoreCloudData'

export default function App() {
  useEffect(() => onAuthStateChanged(auth, user => { if (user) void restoreCloudData() }), [])
  return (
    <BrowserRouter>
    <PwaInstallPrompt />
    <BraveBrowserNotice />
    <DevToolsNotice />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchResultsPage />} />
        <Route path="/ai-mode" element={<AiModePage />} />
        <Route path="/release-calendar" element={<ReleaseCalendarPage />} />

        <Route
          path="/movies"
          element={<MoviesPage />}
        />

        <Route
          path="/tv-shows"
          element={<TvShowsPage />}
        />

        <Route
          path="/sports"
          element={<SportsPage />}
        />

        <Route path="/live-tv" element={<LiveTvPage />} />
        <Route path="/live-tv/:catalog/:id" element={<LiveTvPage />} />

        <Route
          path="/random-pick"
          element={<RandomPickPage />}
        />

        <Route
          path="/live/*"
          element={<SportsPage />}
        />

        <Route
          path="/watch/movie/:id"
          element={<WatchMoviePage />}
        />

        <Route
          path="/watch/tv/:id/:season/:episode"
          element={<WatchTvPage />}
        />

        <Route
          path="/my-list"
          element={<MyListPage />}
        />

        <Route
          path="/browse-languages"
          element={<BrowseLanguagesPage />}
        />

        <Route path="/download" element={isInstalledAppContext() ? <HomePage /> : <DownloadPage />} />

        <Route path="/person/:id" element={<PersonPage />} />

        <Route
          path="/profile"
          element={<ProfilePage />}
        />

        <Route
          path="/settings"
          element={<SettingsPage />}
        />

        <Route path="/faq" element={<FaqPage />} />

<Route
  path="/pricing"
  element={<PricingPage />}
/>

<Route
  path="/privacy-policy"
  element={<PrivacyPolicyPage />}
/>

<Route
  path="/terms-of-use"
  element={<TermsOfUsePage />}
/>

        <Route
          path="*"
          element={<NotFound />}
        />
      </Routes>
    </BrowserRouter>
  )
}

function NotFound() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '1rem'
      }}
    >
      <div
        style={{
          fontFamily: "'Bebas Neue'",
          fontSize: '8rem',
          color: 'var(--red)',
          lineHeight: 1
        }}
      >
        404
      </div>

      <p style={{ color: 'var(--fg2)' }}>
        This page doesn't exist
      </p>

      <a
        href="/"
        style={{
          color: 'var(--red)',
          textDecoration: 'none',
          fontWeight: 600
        }}
      >
        ← Back to Home
      </a>
    </div>
  )
}
