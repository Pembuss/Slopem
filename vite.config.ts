import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

const version = (process.env.GITHUB_SHA ?? (() => { try { return execSync('git rev-parse HEAD').toString() } catch { return 'dev' } })()).trim().slice(0, 7)

const builtAt = new Date().toISOString()

// base './' lets the build work on GitHub Pages under any repo path.
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version), __BUILD_TIME__: JSON.stringify(builtAt) },
  plugins: [
    react(),
    {
      // version.json is fetched uncached by the in-app update check; it is not precached by the service worker
      name: 'emit-version',
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, builtAt }) }) },
    },
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'Slopem',
        short_name: 'Slopem',
        description: 'Ski, snowboard, hike and bike tracker',
        theme_color: '#0b1f33',
        background_color: '#0b1f33',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,mjs,css,html,svg,woff2,pbf,png}'], maximumFileSizeToCacheInBytes: 5_000_000 },
    }),
  ],
  test: { environment: 'node' },
})
