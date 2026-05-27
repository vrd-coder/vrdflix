import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const sections = [
  {
    title: 'Personal & Educational Use',
    text:
      'VRDFLIX was built for personal learning, UI/UX experimentation and educational purposes. The project showcases streaming platform design, frontend development and cinematic user experiences.'
  },

  {
    title: 'No Media Hosting',
    text:
      'VRDFLIX does not host, upload, store or distribute any movies, TV shows or media files on its own servers. All media is embedded or linked from publicly available third-party services across the web.'
  },

  {
    title: 'Anti-Piracy Policy',
    text:
      'The owner and developers of VRDFLIX do not support or promote piracy in any form. Users are responsible for complying with their local copyright laws and regulations.'
  },

  {
    title: 'Copyright & Ownership',
    text:
      'All trademarks, logos, posters, artwork and media belong to their respective owners. VRDFLIX does not claim ownership over any third-party intellectual property displayed on the platform.'
  },

  {
    title: 'User Responsibility',
    text:
      'Users are solely responsible for how they interact with external streaming sources and third-party services accessed through VRDFLIX.'
  },

  {
    title: 'Privacy & Data',
    text:
      'VRDFLIX may locally store limited information such as watchlists, preferences and authentication sessions to improve the streaming experience. No sensitive personal information is sold.'
  }
]

export default function PrivacyPolicyPage() {
  return (
    <div
      style={{
        minHeight: '100vh',

        background:
          'radial-gradient(circle at top, rgba(229,9,20,0.16), transparent 30%), #0a0a0f',

        color: 'white',

        overflow: 'hidden',

        position: 'relative'
      }}
    >
      <Navbar />

      <div
        style={{
          position: 'absolute',
          top: -120,
          right: -100,

          width: 360,
          height: 360,

          borderRadius: '50%',

          background:
            'rgba(229,9,20,0.12)',

          filter: 'blur(130px)'
        }}
      />

      <div
        style={{
          position: 'absolute',
          bottom: -160,
          left: -120,

          width: 340,
          height: 340,

          borderRadius: '50%',

          background:
            'rgba(255,255,255,0.05)',

          filter: 'blur(140px)'
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,

          maxWidth: 1150,

          margin: '0 auto',

          padding:
            '7rem 1.5rem 4rem'
        }}
      >
        <div
          style={{
            textAlign: 'center',
            marginBottom: '4rem'
          }}
        >
          <div
            style={{
              display: 'inline-flex',

              alignItems: 'center',

              gap: '0.6rem',

              padding:
                '0.5rem 1rem',

              borderRadius: 999,

              background:
                'rgba(229,9,20,0.1)',

              border:
                '1px solid rgba(229,9,20,0.22)',

              color: 'var(--red)',

              fontSize: '0.82rem',

              fontWeight: 700,

              marginBottom: '1.4rem'
            }}
          >
            LEGAL & PRIVACY
          </div>

          <h1
            style={{
              fontSize:
                'clamp(3.4rem, 8vw, 6rem)',

              lineHeight: 1,

              marginBottom: '1.2rem',

              letterSpacing: '-0.03em'
            }}
          >
            Privacy
            <span
              style={{
                color: 'var(--red)',

                textShadow:
                  '0 0 30px rgba(229,9,20,0.35)'
              }}
            >
              {' '}
              Policy
            </span>
          </h1>

          <p
            style={{
              maxWidth: 760,

              margin: '0 auto',

              color:
                'rgba(255,255,255,0.68)',

              lineHeight: 1.9,

              fontSize: '1rem'
            }}
          >
            Transparency matters. Here’s
            how VRDFLIX works, how data
            is handled and the intended
            purpose of the platform.
          </p>
        </div>

        <div
          style={{
            display: 'grid',

            gridTemplateColumns:
              'repeat(auto-fit, minmax(320px, 1fr))',

            gap: '1.3rem'
          }}
        >
          {sections.map((section, i) => (
            <div
              key={section.title}
              style={{
                position: 'relative',

                overflow: 'hidden',

                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.03))',

                border:
                  '1px solid rgba(255,255,255,0.08)',

                borderRadius: 30,

                padding:
                  '1.8rem 1.7rem',

                backdropFilter:
                  'blur(14px)',

                boxShadow:
                  '0 15px 50px rgba(0,0,0,0.32)',

                transition:
                  '0.25s'
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -30,
                  right: -30,

                  width: 120,
                  height: 120,

                  borderRadius: '50%',

                  background:
                    'rgba(229,9,20,0.08)',

                  filter: 'blur(35px)'
                }}
              />

              <div
                style={{
                  width: 52,
                  height: 52,

                  borderRadius: 18,

                  background:
                    'rgba(229,9,20,0.1)',

                  border:
                    '1px solid rgba(229,9,20,0.18)',

                  display: 'flex',

                  alignItems: 'center',

                  justifyContent:
                    'center',

                  marginBottom: '1.2rem',

                  fontFamily:
                    "'Bebas Neue'",

                  fontSize: '1.8rem',

                  letterSpacing: '1px',

                  color: 'var(--red)'
                }}
              >
                {String(i + 1).padStart(
                  2,
                  '0'
                )}
              </div>

              <h2
                style={{
                  fontSize: '1.2rem',

                  marginBottom: '0.9rem'
                }}
              >
                {section.title}
              </h2>

              <p
                style={{
                  color:
                    'rgba(255,255,255,0.72)',

                  lineHeight: 1.9,

                  fontSize: '0.95rem'
                }}
              >
                {section.text}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: '3rem',

            padding:
              '1.7rem 1.8rem',

            borderRadius: 30,

            background:
              'linear-gradient(180deg, rgba(229,9,20,0.12), rgba(229,9,20,0.06))',

            border:
              '1px solid rgba(229,9,20,0.18)',

            color:
              'rgba(255,255,255,0.84)',

            lineHeight: 1.9,

            backdropFilter:
              'blur(12px)',

            boxShadow:
              '0 15px 60px rgba(229,9,20,0.08)'
          }}
        >
          <div
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              marginBottom: '0.8rem'
            }}
          >
            Important Notice
          </div>

          VRDFLIX is provided strictly for
          personal and educational use.
          The platform does not encourage
          piracy, illegal redistribution or
          unauthorized sharing of
          copyrighted material. The owner
          of VRDFLIX is not responsible
          for media hosted by external
          third-party services linked
          through the platform.
        </div>
      </div>

      <Footer />
    </div>
  )
}