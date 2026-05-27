import { useEffect, useState } from 'react'

export default function PwaInstallPrompt() {
  const [prompt, setPrompt] =
    useState<any>(null)

  const [show, setShow] =
    useState(false)

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault()

      setPrompt(e)

      if (
        /Android|iPhone|iPad|iPod/i.test(
          navigator.userAgent
        )
      ) {
        setShow(true)
      }
    }

    window.addEventListener(
      'beforeinstallprompt',
      handler
    )

    return () =>
      window.removeEventListener(
        'beforeinstallprompt',
        handler
      )
  }, [])

  if (!show) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 20,
        left: 16,
        right: 16,
        zIndex: 9999,

        background:
          'rgba(15,15,20,0.98)',

        border:
          '1px solid rgba(255,255,255,0.08)',

        borderRadius: 18,

        padding: '1rem',

        display: 'flex',

        alignItems: 'center',

        justifyContent:
          'space-between',

        gap: '1rem',

        boxShadow:
          '0 10px 40px rgba(0,0,0,0.45)',

        backdropFilter:
          'blur(12px)'
      }}
    >
      <div>
        <div
          style={{
            fontWeight: 700,
            fontSize: '0.95rem'
          }}
        >
          Install VRDFLIX
        </div>

        <div
          style={{
            fontSize: '0.8rem',
            opacity: 0.7,
            marginTop: 2
          }}
        >
          Add app to your home screen
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '0.5rem'
        }}
      >
        <button
          onClick={() =>
            setShow(false)
          }
          style={{
            border: 'none',
            background:
              'rgba(255,255,255,0.08)',

            color: 'white',

            borderRadius: 10,

            padding:
              '0.7rem 0.9rem',

            cursor: 'pointer'
          }}
        >
          ✕
        </button>

        <button
          onClick={async () => {
            if (!prompt) return

            prompt.prompt()

            const result =
              await prompt.userChoice

            if (
              result.outcome ===
              'accepted'
            ) {
              setShow(false)
            }
          }}
          style={{
            border: 'none',

            background:
              'var(--red)',

            color: 'white',

            borderRadius: 10,

            padding:
              '0.7rem 1rem',

            fontWeight: 700,

            cursor: 'pointer'
          }}
        >
          Install
        </button>
      </div>
    </div>
  )
}