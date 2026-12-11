# Slopem

Ski, snowboard, hiking and cycling tracker. React + TypeScript + Vite PWA, ready to wrap with Capacitor.

- **GPS only offline**: recording uses device GPS and stores in IndexedDB; crash-safe draft.
- **Trails and routes** (map layer switches): footpaths, tracks and cable cars ship in `public/maps/trails.pmtiles`
  (taken from the Protomaps basemap, zoom 12-14). Hiking and cycling routes, ski pistes and *all* lifts come from
  OpenStreetMap and are built on your own computer: `pip install -r tools/requirements.txt && python tools/build-routes.py`
  writes `public/maps/routes.pmtiles` (keep it under 100 MB for GitHub). The app uses it automatically and shows the
  matching switches only for layers that exist.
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

## Versions

The version shown in the app (Profile → Version) is `version` in `package.json` plus a build number (the GitHub Actions run counter).
Before every deployment: bump `version` in `package.json` (new feature → minor, fix → patch), add a `## x.y.z — YYYY-MM-DD` section with
short notes to `CHANGELOG.md`. The notes appear in the app ("What's new" and in the update prompt).
