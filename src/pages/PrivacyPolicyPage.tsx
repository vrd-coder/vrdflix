import { Database, ExternalLink, FileText, Lock, Scale, ShieldCheck } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const sections = [
  {
    icon: ShieldCheck,
    title: 'Personal and Educational Use',
    text:
      'VRDFLIX is built for personal learning, UI experimentation, and product design practice. It demonstrates streaming-style interfaces, discovery flows, and cinematic browsing patterns.'
  },
  {
    icon: ExternalLink,
    title: 'No Media Hosting',
    text:
      'VRDFLIX does not upload, host, store, or distribute movies, TV shows, or media files on its own servers. Playback sources may come from third-party services.'
  },
  {
    icon: Scale,
    title: 'Copyright and Ownership',
    text:
      'Posters, artwork, logos, trademarks, names, and media references remain the property of their respective owners. VRDFLIX does not claim ownership over third-party intellectual property.'
  },
  {
    icon: FileText,
    title: 'User Responsibility',
    text:
      'Users are responsible for how they access external sources and for following the copyright laws, streaming rules, and regulations that apply in their location.'
  },
  {
    icon: Database,
    title: 'Local Data',
    text:
      'The app may store limited local data such as watch progress, watchlists, preferences, and session state to improve the browsing experience.'
  },
  {
    icon: Lock,
    title: 'Privacy Commitment',
    text:
      'VRDFLIX does not sell sensitive personal information. Any stored account or preference data is used to support core product functionality.'
  }
]

export default function PrivacyPolicyPage() {
  return (
    <div className="support-page">
      <Navbar />

      <main className="support-main">
        <section className="support-hero">
          <div className="support-kicker">Legal and Privacy</div>
          <h1>Privacy Policy</h1>
          <p>
            A clear summary of how VRDFLIX is intended to work, what the platform does not host,
            and how limited app data is handled.
          </p>
        </section>

        <section className="policy-grid" aria-label="Privacy policy sections">
          {sections.map(({ icon: Icon, title, text }, i) => (
            <article className="policy-card" key={title}>
              <div className="policy-card-head">
                <span>{String(i + 1).padStart(2, '0')}</span>
                <Icon size={19} />
              </div>
              <h2>{title}</h2>
              <p>{text}</p>
            </article>
          ))}
        </section>

        <section className="support-notice">
          <div>
            <span className="support-kicker">Important Notice</span>
            <h2>External Sources and Compliance</h2>
          </div>
          <p>
            VRDFLIX is provided strictly for personal and educational use. The platform does not
            encourage piracy, illegal redistribution, or unauthorized sharing of copyrighted
            material. External third-party services are outside VRDFLIX ownership and control.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  )
}
