# Slopes

Ski, snowboard, hiking and cycling tracker. React + TypeScript + Vite PWA, ready to wrap with Capacitor.

- **GPS only offline**: recording uses device GPS and stores in IndexedDB; crash-safe draft.
- **Offline maps**: Protomaps PMTiles (OpenStreetMap data). Pan/zoom to an area on the Maps tab and download it.
  Set `VITE_PMTILES_URL` to a PMTiles archive on any static host with HTTP Range support.
- **Sync (optional)**: Supabase auth + `activities` table with row level security. Run `supabase/schema.sql` once.
- **Privacy**: only the public anon key is used client-side; never add a `service_role` key. Data goes only to your own Supabase project.

## Develop

    cp .env.example .env   # fill in values, never commit
    npm install
    npm run dev
    npm test
    npm run build

## Later: native apps

    npx cap add android && npx cap add ios   # after npm run build
    npx cap sync
