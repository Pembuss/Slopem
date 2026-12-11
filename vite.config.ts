import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { parseChangelog } from './src/changelog'

const version = (process.env.GITHUB_SHA ?? (() => { try { return execSync('git rev-parse HEAD').toString() } catch { return 'dev' } })()).trim().slice(0, 7)

const pkg = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string }
const changelog = parseChangelog(readFileSync('./CHANGELOG.md', 'utf8'))
// Build number: the CI run counter on GitHub (unique per deployment), the commit count when building locally.
const build = Number(process.env.GITHUB_RUN_NUMBER) || (() => { try { return Number(execSync('git rev-list --count HEAD').toString()) } catch { return 0 } })()
const builtAt = new Date().toISOString()

// base './' lets the build work on GitHub Pages under any repo path.
export default defineConfig({
  base: './',
  define: {
    __APP_COMMIT__: JSON.stringify(version), __APP_VERSION__: JSON.stringify(pkg.version), __APP_BUILD__: JSON.stringify(build), __BUILD_TIME__: JSON.stringify(builtAt),
    __CHANGELOG__: JSON.stringify(changelog.slice(0, 5)),
  },
  plugins: [
    react(),
    {
      // version.json is fetched uncached by the in-app update check; it is not precached by the service worker
      name: 'emit-version',
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: pkg.version, build, commit: version, builtAt, notes: changelog.find((c) => c.version === pkg.version)?.notes ?? [] }) }) },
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
