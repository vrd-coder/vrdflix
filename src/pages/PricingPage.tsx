import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export default function PricingPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at top, rgba(229,9,20,0.12), transparent 35%), #0a0a0f',

        color: 'white'
      }}
    >
      <Navbar />

      <div
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          padding:
            '7rem 1.5rem 4rem',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            display: 'inline-block',
            background:
              'rgba(229,9,20,0.12)',

            color: 'var(--red)',

            padding:
              '0.45rem 1rem',

            borderRadius: 999,

            fontSize: '0.8rem',

            fontWeight: 700,

            marginBottom: '1.3rem',

            border:
              '1px solid rgba(229,9,20,0.22)'
          }}
        >
          FREE FOREVER
        </div>

        <h1
          style={{
            fontSize: '4.3rem',
            lineHeight: 1.05,
            marginBottom: '1rem'
          }}
        >
          Unlimited Streaming.
          <br />
          Zero Cost.
        </h1>

        <p
          style={{
            maxWidth: 720,
            margin: '0 auto',
            color:
              'rgba(255,255,255,0.68)',

            fontSize: '1rem',

            lineHeight: 1.8,

            marginBottom: '4rem'
          }}
        >
          Enjoy movies and TV shows,
          create your watchlist,
          continue watching and install
          VRDFLIX as an app — completely
          free.
        </p>

        <div
          style={{
            maxWidth: 540,
            margin: '0 auto',

            background:
              'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.025))',

            border:
              '1px solid rgba(255,255,255,0.08)',

            borderRadius: 30,

            padding:
              '2.8rem 2.2rem',

            boxShadow:
              '0 25px 100px rgba(0,0,0,0.5)'
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,

              borderRadius: 24,

              margin:
                '0 auto 1.5rem',

              background:
                'rgba(229,9,20,0.12)',

              display: 'flex',

              alignItems: 'center',

              justifyContent:
                'center',

              fontSize: '2rem',

              border:
                '1px solid rgba(229,9,20,0.2)'
            }}
          >
            ▶
          </div>

          <h2
            style={{
              fontSize: '3.2rem',
              marginBottom: '0.4rem'
            }}
          >
            $0
          </h2>

          <div
            style={{
              color:
                'rgba(255,255,255,0.6)',

              marginBottom: '2.2rem'
            }}
          >
            No subscriptions. No hidden
            charges.
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection:
                'column',
              gap: '1rem',
              textAlign: 'left',
              marginBottom: '2.5rem'
            }}
          >
            {[
              'Unlimited streaming',
              'Movies & TV Shows',
              'Continue Watching',
              'My List',
              'PWA App Support',
              'Google Sign In',
              'Cross-device experience'
            ].map(feature => (
              <div
                key={feature}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.8rem',
                  color:
                    'rgba(255,255,255,0.82)'
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background:
                      'var(--red)'
                  }}
                />

                {feature}
              </div>
            ))}
          </div>

          <a
            href="/"
            style={{
              textDecoration: 'none'
            }}
          >
            <button
              style={{
                width: '100%',

                border: 'none',

                background:
                  'linear-gradient(180deg, #ff1f2d, #e50914)',

                color: 'white',

                padding:
                  '1rem 1.2rem',

                borderRadius: 16,

                fontWeight: 700,

                fontSize: '1rem',

                cursor: 'pointer',

                boxShadow:
                  '0 12px 30px rgba(229,9,20,0.3)',

                transition:
                  '0.2s'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform =
                  'translateY(-2px)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform =
                  'translateY(0)'
              }}
            >
              Start Streaming
            </button>
          </a>
        </div>
      </div>

      <Footer />
    </div>
  )
}