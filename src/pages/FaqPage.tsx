import { useState } from 'react'
import { ChevronDown, HelpCircle, MonitorSmartphone, Search, ShieldCheck, UserRound } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const faqs = [
  {
    q: 'Is VRDFLIX free to use?',
    a: 'Yes. VRDFLIX is free for personal streaming discovery, watchlists, and continue-watching features.'
  },
  {
    q: 'Does VRDFLIX host movies or TV shows?',
    a: 'No. VRDFLIX does not host or store media files on its own servers. It presents a streaming-style interface and may link to third-party sources.'
  },
  {
    q: 'Do I need an account?',
    a: 'You can browse without an account. Signing in unlocks saved watchlists, continue watching, and account-based preferences.'
  },
  {
    q: 'Can I install VRDFLIX as an app?',
    a: 'Yes. VRDFLIX supports progressive web app installation on supported desktop and mobile browsers.'
  },
  {
    q: 'Does continue watching sync automatically?',
    a: 'Watch progress is saved so you can return to titles more easily. Availability depends on your account and local browser settings.'
  },
  {
    q: 'Can I use VRDFLIX on mobile?',
    a: 'Yes. The interface is designed to work across phones, tablets, laptops, and desktop displays.'
  }
]

const highlights = [
  { icon: Search, title: 'Fast discovery', text: 'Search movies, series, and anime from one premium interface.' },
  { icon: UserRound, title: 'Account features', text: 'Save your list, progress, and preferences after signing in.' },
  { icon: MonitorSmartphone, title: 'Device friendly', text: 'Use the app from modern desktop and mobile browsers.' },
  { icon: ShieldCheck, title: 'Transparent model', text: 'VRDFLIX does not host media files on its own servers.' }
]

export default function FaqPage() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div className="support-page">
      <Navbar />

      <main className="support-main faq-layout">
        <section className="support-hero">
          <div className="support-kicker">Support</div>
          <h1>Frequently Asked Questions</h1>
          <p>
            Answers about accounts, app installation, discovery, watch progress, and how VRDFLIX
            handles media sources.
          </p>
        </section>

        <section className="faq-shell">
          <aside className="faq-side">
            <div className="faq-side-icon">
              <HelpCircle size={24} />
            </div>
            <h2>Quick Guide</h2>
            <p>
              Browse the most common questions before streaming. These notes cover the core app
              experience and usage expectations.
            </p>
            <div className="faq-highlight-grid">
              {highlights.map(({ icon: Icon, title, text }) => (
                <div className="faq-highlight" key={title}>
                  <Icon size={17} />
                  <div>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <div className="faq-list">
            {faqs.map((faq, i) => {
              const active = open === i

              return (
                <article className={`faq-item ${active ? 'is-open' : ''}`} key={faq.q}>
                  <button onClick={() => setOpen(active ? null : i)} aria-expanded={active}>
                    <span>{faq.q}</span>
                    <ChevronDown size={20} />
                  </button>
                  <div className="faq-answer">
                    <p>{faq.a}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
