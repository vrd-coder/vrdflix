import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: 'autoUpdate',

      workbox: {
        importScripts: ['/firebase-messaging-sw.js'],
      },

      includeAssets: [
        'favicon.ico',
        'pwa-192.png',
        'pwa-512.png'
      ],

      manifest: {
        name: 'VRDFLIX',

        short_name: 'VRDFLIX',

        description:
          'Netflix-style streaming app',

        theme_color: '#0a0a0f',

        background_color:
          '#0a0a0f',

        display: 'standalone',

        start_url: '/',

        icons: [
          {
            src: '/pwa-192.png',
            sizes: '192x192',
            type: 'image/png'
          },

          {
            src: '/pwa-512.png',
            sizes: '512x512',
            type: 'image/png'
          },

          {
            src: '/pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose:
              'any maskable'
          }
        ]
      }
    })
  ]
})
