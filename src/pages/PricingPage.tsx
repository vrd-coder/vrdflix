import { Check, Clapperboard, Cloud, Download, ListChecks, MonitorSmartphone, ShieldCheck } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const features = [
  'Unlimited browsing and playback access',
  'Movies, TV shows, and anime discovery',
  'Continue Watching progress',
  'Personal watchlist',
  'Progressive web app support',
  'Google sign-in support',
  'Responsive desktop and mobile experience'
]

const details = [
  { icon: Clapperboard, title: 'Streaming-first interface', text: 'Built around familiar discovery, detail, and playback workflows.' },
  { icon: ListChecks, title: 'Saved library tools', text: 'Keep track of titles with My List and Continue Watching.' },
  { icon: Download, title: 'Installable app', text: 'Use VRDFLIX like an app on supported browsers and devices.' },
  { icon: MonitorSmartphone, title: 'Multi-screen layout', text: 'Designed for phones, tablets, laptops, and TV-style displays.' },
  { icon: Cloud, title: 'Lightweight data sync', text: 'Account features can preserve preferences and viewing state.' },
  { icon: ShieldCheck, title: 'No hidden charges', text: 'No paid tiers, no trials, and no subscription billing.' }
]

export default function PricingPage() {
  return (
    <div className="support-page">
      <Navbar />

      <main className="support-main">
        <section className="support-hero pricing-hero">
          <div className="support-kicker">Pricing</div>
          <h1>One Plan. Full Access.</h1>
          <p>
            VRDFLIX keeps the experience simple with a free plan that includes discovery,
            watchlists, continue watching, and app installation support.
          </p>
        </section>

        <section className="pricing-shell" aria-label="Pricing plan">
          <div className="pricing-copy">
            <span className="support-kicker">Free Forever</span>
            <h2>Premium streaming experience without subscription complexity.</h2>
            <p>
              The app is designed as a polished streaming interface for personal use and product
              experimentation. Core features are available without monthly billing.
            </p>
          </div>

          <article className="pricing-card">
            <div className="pricing-card-top">
              <div>
                <span>VRDFLIX Access</span>
                <h2>Free</h2>
              </div>
              <div className="pricing-price">
                <strong>$0</strong>
                <span>per month</span>
              </div>
            </div>

            <div className="pricing-divider" />

            <div className="pricing-features">
              {features.map(feature => (
                <div key={feature}>
                  <Check size={16} />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <a href="/" className="pricing-cta">Start Streaming</a>
          </article>
        </section>

        <section className="pricing-detail-grid" aria-label="Included features">
          {details.map(({ icon: Icon, title, text }) => (
            <article className="pricing-detail" key={title}>
              <Icon size={20} />
              <h2>{title}</h2>
              <p>{text}</p>
            </article>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  )
}
