/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_PMTILES_URL?: string
  readonly VITE_PMTILES_MAXZOOM?: string
  readonly VITE_TRAILS_URL?: string
  readonly VITE_ROUTES_URL?: string
}

declare const __APP_VERSION__: string // semantic version from package.json
declare const __APP_BUILD__: number // deployment counter
declare const __APP_COMMIT__: string // short git sha, for debugging
declare const __CHANGELOG__: { version: string; date: string; notes: string[] }[]
declare const __BUILD_TIME__: string
