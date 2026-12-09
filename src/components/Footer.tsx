function Logo() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: '1.8rem'
      }}
    >
      <img
        src="/logo.png"
        alt="VRDFLIX"
        style={{
          height: 56,
          width: 'auto',
          objectFit: 'contain'
        }}
        onError={e => {
          e.currentTarget.style.display =
            'none'

          const next =
            e.currentTarget
              .nextElementSibling as HTMLElement

          if (next)
            next.style.display = 'flex'
        }}
      />

      <div
        style={{
          display: 'none',
          alignItems: 'baseline',
          gap: 2
        }}
      >
        <span
          style={{
            fontFamily:
              "'Bebas Neue'",
            fontSize: '1.8rem',
            color: 'var(--red)'
          }}
        >
          VRD
        </span>

        <span
          style={{
            fontFamily:
              "'Bebas Neue'",
            fontSize: '1.8rem',
            color: 'white',
            letterSpacing: '3px'
          }}
        >
          FLIX
        </span>
      </div>
    </div>
  )
}

export default function Footer() {
  const sections = [
    {
      head: 'Browse',
      links: [
        ['Movies', '/movies'],
        ['TV Shows', '/tv-shows'],
        ['Live TV', '/live-tv'],
        ['Random Pick', '/random-pick'],
        ['My List', '/my-list']
      ]
    },

    {
  head: 'Support',
  links: [
    ['Account', '/profile'],
    ['FAQ', '/faq'],
    ['Pricing', '/pricing']
  ]
},

    {
      head: 'Legal',
      links: [
        ['Privacy Policy', '/privacy-policy'],
        ['Terms of Use', '/terms-of-use']
      ]
    }
  ]

  return (
    <footer
      style={{
        background:
          'linear-gradient(to bottom, #0a0a0f, #07070b)',

        borderTop:
          '1px solid rgba(255,255,255,0.06)',

        padding:
          '4rem clamp(1rem, 4vw, 3rem) 2rem',

        marginTop: '4rem'
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto'
        }}
      >
        <Logo />

        <div
          style={{
            maxWidth: 720,
            color:
              'rgba(255,255,255,0.55)',

            lineHeight: 1.7,

            fontSize: '0.9rem',

            marginBottom: '2.5rem'
          }}
        >
          VRDFLIX does not host or store
          any media files on its servers.
          All media content is provided by
          third-party services and publicly
          available sources across the web.
        </div>

        <div
          style={{
            display: 'grid',

            gridTemplateColumns:
              'repeat(auto-fit, minmax(160px, 1fr))',

            gap: '2rem',

            marginBottom: '3rem'
          }}
        >
          {sections.map(section => (
            <div key={section.head}>
              <div
                style={{
                  fontSize: '0.72rem',

                  fontWeight: 700,

                  letterSpacing: '0.14em',

                  color:
                    'rgba(255,255,255,0.35)',

                  textTransform:
                    'uppercase',

                  marginBottom: '1rem'
                }}
              >
                {section.head}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection:
                    'column',
                  gap: '0.75rem'
                }}
              >
                {section.links.map(
                  ([label, href]) => (
                    <a
                      key={label}
                      href={href}
                      style={{
                        color:
                          'rgba(255,255,255,0.72)',

                        textDecoration:
                          'none',

                        fontSize:
                          '0.9rem',

                        transition:
                          '0.2s'
                      }}
                      onMouseEnter={e =>
                        (e.currentTarget.style.color =
                          'white')
                      }
                      onMouseLeave={e =>
                        (e.currentTarget.style.color =
                          'rgba(255,255,255,0.72)')
                      }
                    >
                      {label}
                    </a>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            borderTop:
              '1px solid rgba(255,255,255,0.06)',

            paddingTop: '1.5rem',

            display: 'flex',

            flexWrap: 'wrap',

            justifyContent:
              'space-between',

            alignItems: 'center',

            gap: '1rem'
          }}
        >
          <div
            style={{
              color:
                'rgba(255,255,255,0.38)',

              fontSize: '0.78rem'
            }}
          >
            © 2026 VRDFLIX. All rights
            reserved.
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.85rem',
              color:
                'rgba(255,255,255,0.72)'
            }}
          >
            <span>
              Made with ❤️ by
            </span>

            <a
              href="https://www.instagram.com/pinkmanhatesnarcs"
              target="_blank"
              rel="noreferrer"
              style={{
                color: 'var(--red)',

                textDecoration:
                  'none',

                fontWeight: 700,

                transition: '0.2s'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.textShadow =
                  '0 0 10px rgba(229,9,20,0.55)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.textShadow =
                  'none'
              }}
            >
              @pinkmanhatesnarcs
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
