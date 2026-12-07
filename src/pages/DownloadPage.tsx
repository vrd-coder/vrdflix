import { Download, ExternalLink, ShieldCheck } from 'lucide-react'
import Navbar from '../components/Navbar'

const ANDROID_BRAVE_URL = 'https://play.google.com/store/apps/details?id=com.brave.browser&hl=en&pli=1'
const IOS_BRAVE_URL = 'https://apps.apple.com/us/app/brave-browser-search-engine/id1052879175'
const APK_URL = 'https://github.com/vrd-coder/vrdflix/releases/download/v2.0.0/VRDFLIX.apk'

const cardStyle: React.CSSProperties = {
  padding: '1.5rem', borderRadius: 18, border: '1px solid var(--border, #27272a)',
  background: 'rgba(255,255,255,0.025)',
}

const linkStyle: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  padding: '0.85rem 1rem', borderRadius: 10, background: 'var(--red, #ef233c)',
  color: '#fff', textDecoration: 'none', fontWeight: 700,
}

export default function DownloadPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #09090b)', color: 'var(--fg, #f4f4f5)' }}>
      <Navbar />
      <main style={{ width: 'min(100% - 2rem, 920px)', margin: '0 auto', padding: '110px 0 64px' }}>
        <p style={{ color: 'var(--red, #ef233c)', fontWeight: 800, letterSpacing: '0.12em', fontSize: 12 }}>VRDFLIX DOWNLOADS</p>
        <h1 style={{ margin: '0 0 0.6rem', fontSize: 'clamp(2rem, 5vw, 3rem)' }}>Use VRDFLIX in Brave</h1>
        <p style={{ color: 'var(--fg2, #a1a1aa)', lineHeight: 1.7, maxWidth: 700 }}>
          Brave is recommended for a smoother experience and fewer ads. Follow the steps for your device.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 16, marginTop: 28 }}>
          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>Android</h2>
            <ol style={{ color: 'var(--fg2, #a1a1aa)', lineHeight: 1.8, paddingLeft: 22 }}>
              <li>Install Brave Browser from Google Play first.</li>
              <li>Download and install the VRDFLIX APK.</li>
              <li>Open VRDFLIX again. When Brave is installed, the app prefers Brave; otherwise it can open in its built-in browser.</li>
            </ol>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
              <a href={ANDROID_BRAVE_URL} target="_blank" rel="noreferrer" style={linkStyle}>Step 1 · Install Brave <ExternalLink size={16} /></a>
              <a href={APK_URL} style={{ ...linkStyle, background: '#24242b' }}><Download size={17} /> Step 2 · Download APK</a>
            </div>
          </section>

          <section style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>iPhone and iPad</h2>
            <ol style={{ color: 'var(--fg2, #a1a1aa)', lineHeight: 1.8, paddingLeft: 22 }}>
              <li>Install Brave Browser from the App Store.</li>
              <li>Open VRDFLIX in Brave for the recommended browsing experience.</li>
              <li>Android APKs do not install on iOS. You can add the website to your Home Screen from the browser’s Share menu.</li>
            </ol>
            <a href={IOS_BRAVE_URL} target="_blank" rel="noreferrer" style={linkStyle}>Install Brave for iOS <ExternalLink size={16} /></a>
          </section>
        </div>

        <p style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--fg3, #71717a)', marginTop: 22, fontSize: 13 }}>
          <ShieldCheck size={16} /> Download the Android app only from the official VRDFLIX GitHub release.
        </p>
      </main>
    </div>
  )
}
