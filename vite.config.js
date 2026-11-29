import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// version lives in package.json, always shown in full (X.Y.Z): bump the patch part for a fix to
// what was just shipped, the minor part for a new release, the major part only when the user says so
const APP_VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')).version
const BUILD_LABEL = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export default defineConfig({
  define: { __BUILD_LABEL__: JSON.stringify(BUILD_LABEL), __APP_VERSION__: JSON.stringify(APP_VERSION) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      // Without this, the service worker's default SPA navigation fallback intercepts every
      // full-page navigation — including a window.location.href to /api/ics or /api/cron-notify —
      // and serves the cached index.html instead of letting the request reach the real function.
      workbox: {
        // the German letters live in the two latin files; keep them available offline
        globPatterns: ['**/*.{js,css,html}', '**/inter-latin*-wght-normal*.woff2'],
        navigateFallbackDenylist: [/^\/api\//],
      },
      manifest: {
        name: 'Schultracker',
        short_name: 'Schultracker',
        description: 'Stundenplan, Hausaufgaben, Notizen & Tests',
        start_url: '/',
        display: 'standalone',
        background_color: '#0a0a0f',
        theme_color: '#0a0a0f',
        orientation: 'portrait',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
