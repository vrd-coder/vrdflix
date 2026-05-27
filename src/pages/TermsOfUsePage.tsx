import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const terms = [
  {
    title: 'Acceptance of Terms',
    text:
      'By accessing or using VRDFLIX, you agree to comply with these Terms of Use and all applicable laws and regulations.'
  },

  {
    title: 'Personal Use Only',
    text:
      'VRDFLIX is intended strictly for personal and educational purposes. Commercial redistribution, resale or misuse of the platform is prohibited.'
  },

  {
    title: 'Third-Party Services',
    text:
      'VRDFLIX may contain links or embedded content from third-party services. The platform does not control or host such content and is not responsible for its availability.'
  },

  {
    title: 'No Piracy Promotion',
    text:
      'VRDFLIX and its owner do not encourage or promote piracy, copyright infringement or illegal sharing of protected media content.'
  },

  {
    title: 'Intellectual Property',
    text:
      'All trademarks, logos, posters and media belong to their respective owners. VRDFLIX does not claim ownership of any third-party content.'
  },

  {
    title: 'Limitation of Liability',
    text:
      'The owner of VRDFLIX shall not be held responsible for damages, legal claims or issues arising from third-party services or external media sources.'
  }
]

export default function TermsOfUsePage() {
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
            LEGAL TERMS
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
            Terms
            <span
              style={{
                color: 'var(--red)',

                textShadow:
                  '0 0 30px rgba(229,9,20,0.35)'
              }}
            >
              {' '}
              of Use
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
            Please read these terms
            carefully before using
            VRDFLIX and its services.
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
          {terms.map((term, i) => (
            <div
              key={term.title}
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
                  '0 15px 50px rgba(0,0,0,0.32)'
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
                {term.title}
              </h2>

              <p
                style={{
                  color:
                    'rgba(255,255,255,0.72)',

                  lineHeight: 1.9,

                  fontSize: '0.95rem'
                }}
              >
                {term.text}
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
            Important Legal Notice
          </div>

          By using VRDFLIX, you
          acknowledge that the platform
          is intended for personal and
          educational use only. VRDFLIX
          does not host copyrighted
          content and does not promote
          piracy or illegal distribution
          of media. Users are responsible
          for complying with their local
          laws and regulations while
          accessing third-party services.
        </div>
      </div>

      <Footer />
    </div>
  )
}