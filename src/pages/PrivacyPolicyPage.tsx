import { Bell, Database, ExternalLink, FileText, Lock, MessageCircle, Monitor, ShieldCheck, UserRound } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const sections = [
  {
    icon: UserRound,
    title: 'Information and accounts',
    text: 'If you sign in with Google or email and password, Firebase Authentication processes account details such as your email address, account identifier, display name, and profile image when provided. VRDFLIX uses these details to sign you in and connect your saved data to your account.'
  },
  {
    icon: Database,
    title: 'Saved preferences and activity',
    text: 'Your browser may store watchlists, viewing progress, search history, AI Mode chat history, selected player servers, and app preferences. AI Mode conversations stay in your browser and are not synced to your account. If you sign in, some other saved information can sync to your account in Firebase Firestore so it is available across your devices.'
  },
  {
    icon: MessageCircle,
    title: 'Sports chat',
    text: 'When you post in live sports chat, your message, display name, selected country flag, event room, and message time are stored in Firebase and shown to people in that chat room. Do not post private information in public chat.'
  },
  {
    icon: Bell,
    title: 'Optional notifications',
    text: 'If you enable browser or PWA notifications, Firebase Cloud Messaging uses a device token to deliver them. VRDFLIX stores that token with your notification choices in your signed-in account. You can turn notifications off in Settings or your device settings.'
  },
  {
    icon: Monitor,
    title: 'Device and connection data',
    text: 'The hosting, authentication, and delivery services used by the site may process technical information such as IP address, browser and device details, request logs, and timestamps to deliver, secure, and troubleshoot the service. VRDFLIX does not request your contacts, calendar, or precise location.'
  },
  {
    icon: ExternalLink,
    title: 'External services and players',
    text: 'VRDFLIX uses services such as Firebase, TMDB, AniList, YouTube, Google Gemini, OpenRouter, and third-party video players. Search requests and some AI Mode catalog queries may be sent to the relevant catalog provider. When you use AI Mode, your prompt and recent chat context are sent to Google Gemini. If Gemini fails and the free backup is configured, the same prompt and recent context are sent through OpenRouter to NVIDIA Nemotron 3 Ultra’s free model; OpenRouter and the model provider may process that content. Google states that free-tier Gemini API content may be used to improve its products. Review each provider’s terms and privacy information before sharing anything sensitive. When you open an embedded player or external link, that provider may receive connection and viewing data under its own privacy policy. VRDFLIX does not control those services.'
  },
  {
    icon: ShieldCheck,
    title: 'How information is used and shared',
    text: 'Information is used to provide sign-in, saved preferences, sports chat, notifications, search, and site operation. Data may be processed by the service providers needed for those features or disclosed when required by law. VRDFLIX does not sell account details to advertisers and does not include a separate advertising profile.'
  },
  {
    icon: Lock,
    title: 'Storage, retention, and choices',
    text: 'Browser data remains on your device until you clear it or remove it in the app. Account-linked data and chat messages are stored by Firebase while the relevant records remain in use. You can disable notifications, sign out, clear browser storage, or contact VRDFLIX to ask about access, correction, or removal of account-linked data.'
  },
  {
    icon: FileText,
    title: 'Policy changes',
    text: 'This policy may be revised as VRDFLIX changes. The effective date at the top will be updated when a new version is posted. The policy applies to the VRDFLIX website and its installable web app.'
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
          <p className="privacy-effective-date">Effective date: December 7, 2026</p>
          <p>
            This policy describes how VRDFLIX handles information when you use <a href="https://vrdflix.dpdns.org/">vrdflix.dpdns.org</a>,
            including its installable web app.
          </p>
        </section>

        <section className="policy-grid" aria-label="Privacy policy sections">
          {sections.map(({ icon: Icon, title, text }, index) => (
            <article className="policy-card" key={title}>
              <div className="policy-card-head">
                <span>{String(index + 1).padStart(2, '0')}</span>
                <Icon size={19} />
              </div>
              <h2>{title}</h2>
              <p>{text}</p>
            </article>
          ))}
        </section>

        <section className="support-notice">
          <div>
            <span className="support-kicker">Contact</span>
            <h2>Privacy questions</h2>
          </div>
          <p>
            For questions or requests about your account data, contact the VRDFLIX project through{' '}
            <a href="https://www.instagram.com/pinkmanhatesnarcs" target="_blank" rel="noreferrer">@pinkmanhatesnarcs</a>.
            Please do not send passwords or sign-in codes.
          </p>
        </section>

        <section className="support-notice privacy-third-party-notice">
          <div>
            <span className="support-kicker">Third-party policies</span>
            <h2>Services we rely on</h2>
          </div>
          <p>
            <a href="https://firebase.google.com/support/privacy/" target="_blank" rel="noreferrer">Firebase privacy information</a>
            {' · '}
            <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noreferrer">Vercel privacy notice</a>
            {' · '}
            <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noreferrer">Gemini API pricing and data-use terms</a>
            {' · '}
            <a href="https://openrouter.ai/privacy" target="_blank" rel="noreferrer">OpenRouter privacy information</a>
            {' · '}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google and YouTube privacy policy</a>
          </p>
        </section>
      </main>

      <Footer />
    </div>
  )
}
