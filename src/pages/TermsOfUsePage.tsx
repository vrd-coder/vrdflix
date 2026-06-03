import { AlertTriangle, ExternalLink, FileCheck, Gavel, ShieldOff, UserCheck } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const terms = [
  {
    icon: FileCheck,
    title: 'Acceptance of Terms',
    text:
      'By accessing or using VRDFLIX, you agree to follow these Terms of Use and any laws or regulations that apply to your use of the platform.'
  },
  {
    icon: UserCheck,
    title: 'Personal Use Only',
    text:
      'VRDFLIX is intended for personal, non-commercial, and educational use. Resale, redistribution, unauthorized automation, or misuse of the platform is not permitted.'
  },
  {
    icon: ExternalLink,
    title: 'Third-Party Services',
    text:
      'VRDFLIX may show links, embeds, or references from third-party services. Those services are not controlled by VRDFLIX and may have their own terms, availability, and policies.'
  },
  {
    icon: ShieldOff,
    title: 'No Piracy Promotion',
    text:
      'VRDFLIX does not encourage piracy, copyright infringement, illegal redistribution, or unauthorized sharing of protected media content.'
  },
  {
    icon: Gavel,
    title: 'Intellectual Property',
    text:
      'Names, logos, posters, artwork, trademarks, and media references belong to their respective owners. VRDFLIX does not claim ownership of third-party content.'
  },
  {
    icon: AlertTriangle,
    title: 'Limitation of Liability',
    text:
      'VRDFLIX and its owner are not responsible for damages, legal claims, service interruptions, or issues that arise from external sources or third-party platforms.'
  }
]

export default function TermsOfUsePage() {
  return (
    <div className="support-page">
      <Navbar />

      <main className="support-main">
        <section className="support-hero">
          <div className="support-kicker">Legal Terms</div>
          <h1>Terms of Use</h1>
          <p>
            Please review these terms before using VRDFLIX. They explain acceptable use,
            third-party source responsibility, intellectual property ownership, and platform limits.
          </p>
        </section>

        <section className="policy-grid" aria-label="Terms of use sections">
          {terms.map(({ icon: Icon, title, text }, i) => (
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
            <h2>Use Responsibly</h2>
          </div>
          <p>
            By using VRDFLIX, you acknowledge that the platform is intended for personal and
            educational use only. VRDFLIX does not host copyrighted content and does not promote
            piracy or illegal distribution. Users are responsible for complying with local laws
            while accessing third-party services.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  )
}
