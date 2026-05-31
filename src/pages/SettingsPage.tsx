import { useEffect, useState } from 'react'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { getSettings, saveSettings, type AppSettings } from '../lib/storage'

export default function SettingsPage() {
  const navigate = useNavigate()
  const [settings, setSettings] = useState<AppSettings>(() => getSettings())

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const setPlayerAdShield = (playerAdShield: boolean) => {
    setSettings(current => ({
      ...current,
      playerAdShield,
    }))
  }

  return (
    <div className="settings-page">
      <Navbar />

      <main className="settings-shell">
        <button className="settings-back" type="button" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
          Back
        </button>

        <header className="settings-head">
          <span>Account</span>
          <h1>Settings</h1>
          <p>Control how playback behaves across VRDFLIX.</p>
        </header>

        <section className="settings-panel">
          <div className="settings-option">
            <div className="settings-option-icon">
              <ShieldCheck size={22} />
            </div>
            <div className="settings-option-copy">
              <h2>Player Ad Shield</h2>
              <p>Reduces tracking and referrer-based ad targeting on video pages without breaking embedded players.</p>
            </div>
            <button
              type="button"
              className={`settings-toggle ${settings.playerAdShield ? 'is-on' : ''}`}
              onClick={() => setPlayerAdShield(!settings.playerAdShield)}
              aria-pressed={settings.playerAdShield}
            >
              <span />
              {settings.playerAdShield ? 'On' : 'Off'}
            </button>
          </div>

          <div className="settings-note">
            Some third-party servers render ads inside their own player frame. Browsers do not let VRDFLIX edit those cross-origin players directly, and strict sandbox blocking can make servers refuse to load.
          </div>
        </section>
      </main>
    </div>
  )
}
