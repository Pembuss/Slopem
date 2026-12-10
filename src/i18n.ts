import { useSyncExternalStore } from 'react'

const sk = {
  appName: 'Slopes', record: 'Záznam', history: 'História', maps: 'Mapy', settings: 'Nastavenia',
  ski: 'Lyžovanie', snowboard: 'Snowboard', hike: 'Turistika', bike: 'Bicykel',
  start: 'Štart', pause: 'Pauza', resume: 'Pokračovať', finish: 'Ukončiť', discard: 'Zahodiť',
  distance: 'Vzdialenosť', time: 'Čas', moving: 'V pohybe', speed: 'Rýchlosť', maxSpeed: 'Max. rýchlosť', avgSpeed: 'Priem. rýchlosť',
  altitude: 'Výška', ascent: 'Stúpanie', descent: 'Klesanie', runs: 'Zjazdy', lifts: 'Výťahy', run: 'Zjazd', lift: 'Výťah',
  noActivities: 'Zatiaľ žiadne aktivity. Spusti prvý záznam.', delete: 'Zmazať', confirmDelete: 'Naozaj zmazať aktivitu?',
  exportGpx: 'Exportovať GPX', importGpx: 'Importovať GPX', season: 'Sezóna', total: 'Spolu', records: 'Rekordy',
  gpsDenied: 'Prístup k polohe je zamietnutý. Povoľ ho v nastaveniach prehliadača.', gpsError: 'GPS signál nie je dostupný.',
  gpsUnsupported: 'Toto zariadenie nepodporuje GPS.', waitingGps: 'Čakám na GPS signál…', resumeDraft: 'Našiel sa neukončený záznam.',
  offlineMode: 'Offline', online: 'Online', language: 'Jazyk', account: 'Účet', email: 'E-mail', password: 'Heslo',
  signIn: 'Prihlásiť', signUp: 'Registrovať', signOut: 'Odhlásiť', syncNow: 'Synchronizovať', syncOff: 'Synchronizácia nie je nakonfigurovaná.',
  syncDone: 'Synchronizované', syncFail: 'Synchronizácia zlyhala', unsynced: 'čaká na sync',
  mapsTitle: 'Offline mapy', mapsHint: 'Posuň a priblíž mapu na oblasť záujmu, potom ju stiahni na offline použitie.',
  downloadArea: 'Stiahnuť zobrazenú oblasť', regionName: 'Názov oblasti', downloading: 'Sťahujem…', savedRegions: 'Stiahnuté oblasti',
  tooBig: 'Oblasť je príliš veľká. Priblíž mapu.', tiles: 'dlaždíc', noMapSource: 'Zdroj mapy nie je nastavený (VITE_PMTILES_URL).',
  back: 'Späť', cancel: 'Zrušiť', units: 'Jednotky', privacyNote: 'Polohy sa odosielajú len do tvojho účtu po prihlásení. Bez účtu ostávajú len v zariadení.',
  mapOnline: 'Mapa vyžaduje sieť alebo stiahnutú oblasť.', startedAt: 'Začiatok', importOk: 'Importované', importFail: 'Import zlyhal',
}
type Dict = typeof sk
const en: Dict = {
  appName: 'Slopes', record: 'Record', history: 'History', maps: 'Maps', settings: 'Settings',
  ski: 'Skiing', snowboard: 'Snowboard', hike: 'Hiking', bike: 'Cycling',
  start: 'Start', pause: 'Pause', resume: 'Resume', finish: 'Finish', discard: 'Discard',
  distance: 'Distance', time: 'Time', moving: 'Moving', speed: 'Speed', maxSpeed: 'Max speed', avgSpeed: 'Avg speed',
  altitude: 'Altitude', ascent: 'Ascent', descent: 'Descent', runs: 'Runs', lifts: 'Lifts', run: 'Run', lift: 'Lift',
  noActivities: 'No activities yet. Start your first recording.', delete: 'Delete', confirmDelete: 'Delete this activity?',
  exportGpx: 'Export GPX', importGpx: 'Import GPX', season: 'Season', total: 'Total', records: 'Records',
  gpsDenied: 'Location access denied. Allow it in the browser settings.', gpsError: 'GPS signal unavailable.',
  gpsUnsupported: 'This device does not support GPS.', waitingGps: 'Waiting for GPS signal…', resumeDraft: 'An unfinished recording was found.',
  offlineMode: 'Offline', online: 'Online', language: 'Language', account: 'Account', email: 'Email', password: 'Password',
  signIn: 'Sign in', signUp: 'Sign up', signOut: 'Sign out', syncNow: 'Sync now', syncOff: 'Sync is not configured.',
  syncDone: 'Synced', syncFail: 'Sync failed', unsynced: 'pending sync',
  mapsTitle: 'Offline maps', mapsHint: 'Pan and zoom to your area of interest, then download it for offline use.',
  downloadArea: 'Download visible area', regionName: 'Area name', downloading: 'Downloading…', savedRegions: 'Downloaded areas',
  tooBig: 'Area is too large. Zoom in.', tiles: 'tiles', noMapSource: 'Map source is not set (VITE_PMTILES_URL).',
  back: 'Back', cancel: 'Cancel', units: 'Units', privacyNote: 'Locations are sent only to your own account after sign-in. Without an account they stay on this device.',
  mapOnline: 'Map needs network or a downloaded area.', startedAt: 'Started', importOk: 'Imported', importFail: 'Import failed',
}
const dicts = { sk, en }
export type Lang = keyof typeof dicts
export type Key = keyof Dict

let lang: Lang = (localStorage.getItem('lang') as Lang) || (navigator.language.startsWith('sk') ? 'sk' : 'en')
const subs = new Set<() => void>()
export function setLang(l: Lang) { lang = l; localStorage.setItem('lang', l); document.documentElement.lang = l; subs.forEach((f) => f()) }
export function useLang() {
  const l = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => lang)
  return { lang: l, t: (k: Key) => dicts[l][k] }
}
