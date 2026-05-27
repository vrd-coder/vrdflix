import { useState } from 'react'

import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const faqs = [
  {
    q: 'Is VRDFLIX free to use?',
    a: 'Yes. VRDFLIX is completely free for personal streaming and discovery.'
  },

  {
    q: 'Does VRDFLIX host movies or TV shows?',
    a: 'No. VRDFLIX does not host or store any media content on its own servers.'
  },

  {
    q: 'Can I install VRDFLIX as an app?',
    a: 'Yes. VRDFLIX supports PWA installation on desktop and mobile devices.'
  },

  {
    q: 'Do I need an account?',
    a: 'You can browse freely, but creating an account unlocks My List, Continue Watching and synced features.'
  },

  {
    q: 'Can I use VRDFLIX on mobile?',
    a: 'Yes. VRDFLIX works beautifully on Android, iPhone, tablets and desktop devices.'
  },

  {
    q: 'Does VRDFLIX support continue watching?',
    a: 'Yes. Your watch progress is automatically saved so you can continue anytime.'
  }
]

export default function FaqPage() {
  const [open, setOpen] =
    useState<number | null>(0)

  return (
    <div
      style={{
        minHeight: '100vh',

        background:
          'radial-gradient(circle at top, rgba(229,9,20,0.12), transparent 35%), #0a0a0f',

        color: 'white',

        overflow: 'hidden'
      }}
    >
      <Navbar />

      <div
        style={{
          position: 'absolute',
          top: -120,
          right: -120,

          width: 340,
          height: 340,

          borderRadius: '50%',

          background:
            'rgba(229,9,20,0.08)',

          filter: 'blur(120px)'
        }}
      />

      <div
        style={{
          position: 'absolute',
          bottom: -140,
          left: -120,

          width: 320,
          height: 320,

          borderRadius: '50%',

          background:
            'rgba(255,255,255,0.04)',

          filter: 'blur(120px)'
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,

          maxWidth: 950,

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
              display: 'inline-block',

              padding:
                '0.45rem 1rem',

              borderRadius: 999,

              background:
                'rgba(229,9,20,0.1)',

              border:
                '1px solid rgba(229,9,20,0.2)',

              color: 'var(--red)',

              fontSize: '0.8rem',

              fontWeight: 700,

              marginBottom: '1.2rem'
            }}
          >
            SUPPORT
          </div>

          <h1
            style={{
              fontSize:
                'clamp(3rem, 7vw, 5rem)',

              lineHeight: 1.05,

              marginBottom: '1rem'
            }}
          >
            Frequently Asked
            Questions
          </h1>

          <p
            style={{
              maxWidth: 720,

              margin: '0 auto',

              color:
                'rgba(255,255,255,0.68)',

              lineHeight: 1.8,

              fontSize: '1rem'
            }}
          >
            Everything you need to know
            about VRDFLIX streaming,
            accounts, installation,
            watchlists and features.
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}
        >
          {faqs.map((faq, i) => {
            const active =
              open === i

            return (
              <div
                key={faq.q}
                style={{
                  background:
                    active
                      ? 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.025))'
                      : 'rgba(255,255,255,0.03)',

                  border:
                    active
                      ? '1px solid rgba(229,9,20,0.22)'
                      : '1px solid rgba(255,255,255,0.06)',

                  borderRadius: 24,

                  overflow: 'hidden',

                  backdropFilter:
                    'blur(12px)',

                  transition:
                    '0.25s',

                  boxShadow: active
                    ? '0 10px 40px rgba(229,9,20,0.08)'
                    : 'none'
                }}
              >
                <button
                  onClick={() =>
                    setOpen(
                      active
                        ? null
                        : i
                    )
                  }
                  style={{
                    width: '100%',

                    background:
                      'transparent',

                    border: 'none',

                    color: 'white',

                    display: 'flex',

                    alignItems:
                      'center',

                    justifyContent:
                      'space-between',

                    padding:
                      '1.5rem 1.6rem',

                    cursor: 'pointer',

                    fontSize:
                      '1.05rem',

                    fontWeight: 700,

                    textAlign: 'left'
                  }}
                >
                  {faq.q}

                  <div
                    style={{
                      width: 34,
                      height: 34,

                      borderRadius:
                        '50%',

                      display: 'flex',

                      alignItems:
                        'center',

                      justifyContent:
                        'center',

                      background:
                        active
                          ? 'rgba(229,9,20,0.14)'
                          : 'rgba(255,255,255,0.06)',

                      color:
                        active
                          ? 'var(--red)'
                          : 'rgba(255,255,255,0.6)',

                      fontSize: '1.3rem',

                      transition:
                        '0.25s'
                    }}
                  >
                    {active
                      ? '−'
                      : '+'}
                  </div>
                </button>

                <div
                  style={{
                    maxHeight:
                      active
                        ? 240
                        : 0,

                    overflow:
                      'hidden',

                    transition:
                      '0.35s ease'
                  }}
                >
                  <div
                    style={{
                      padding:
                        '0 1.6rem 1.6rem',

                      color:
                        'rgba(255,255,255,0.72)',

                      lineHeight: 1.8,

                      fontSize:
                        '0.96rem'
                    }}
                  >
                    {faq.a}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <Footer />
    </div>
  )
}