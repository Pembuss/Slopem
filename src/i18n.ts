import { useSyncExternalStore } from 'react'

const sk = {
  appName: 'Slopem', record: 'Záznam', history: 'Aktivity', maps: 'Mapy', settings: 'Profil',
  ski: 'Lyžovanie', snowboard: 'Snowboard', hike: 'Turistika', bike: 'Bicykel',
  start: 'Štart', pause: 'Pauza', resume: 'Pokračovať', finish: 'Ukončiť', discard: 'Zahodiť',
  distance: 'Vzdialenosť', time: 'Čas', moving: 'V pohybe', speed: 'Rýchlosť', maxSpeed: 'Max. rýchlosť', avgSpeed: 'Priem. rýchlosť',
  altitude: 'Výška', ascent: 'Stúpanie', descent: 'Klesanie', runs: 'Zjazdy', lifts: 'Výťahy', run: 'Zjazd', lift: 'Výťah',
  noActivities: 'Zatiaľ žiadne aktivity. Spusti prvý záznam.', delete: 'Zmazať', confirmDelete: 'Naozaj zmazať aktivitu?',
  exportGpx: 'Exportovať GPX', importGpx: 'Vybrať súbory', season: 'Sezóna', total: 'Spolu', records: 'Rekordy',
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
  quickStart: 'Ťukni na šport a záznam sa spustí', toastSaved: 'Aktivita uložená', toastShort: 'Záznam bol príliš krátky, nič sa neuložilo', view: 'Zobraziť',
  signal: 'GPS signál', sigGood: 'dobrý', sigFair: 'slabší', sigBad: 'slabý', sigNone: 'čakám',
  autoPause: 'Automatická pauza', autoPauseHint: 'Pri státí sa body nezapisujú, aby GPS šum nepridával vzdialenosť.', autoPaused: 'Auto-pauza: stojíš',
  screenHint: 'Nechaj appku otvorenú. Zamknutá obrazovka záznam vo webovej verzii preruší.',
  installTitle: 'Inštalácia do telefónu', installNote: 'Nainštalovaná appka sa spustí ako aplikácia a stabilnejšie drží GPS.',
  installAndroid: 'Android (Chrome): menu ⋮ → Pridať na plochu / Inštalovať aplikáciu.', installIos: 'iPhone (Safari): tlačidlo Zdieľať → Pridať na plochu.',
  report: 'Report', copy: 'Kopírovať', copied: 'Skopírované', download: 'Stiahnuť', print: 'Tlačiť', close: 'Zavrieť', speedChart: 'Rýchlosť', altChart: 'Výška',
  badges: 'Odznaky', bFirst: 'Prvý záznam', bKm10: '10 km spolu', bKm100: '100 km spolu', bVert10k: '10 000 m klesania', bRuns10: '10 zjazdov v jednom dni', bFast80: 'Rýchlosť 80 km/h', bLong: 'Aktivita nad 3 hodiny', bestRun: 'Najlepší zjazd',
  allSports: 'Všetko', days: 'Dni', activities: 'Aktivity', bestScores: 'Najlepšie výsledky', longest: 'Najdlhšia', bestVerticalDay: 'Klesanie za deň', mostRuns: 'Najviac zjazdov',
  vertical: 'Prevýšenie', importTitle: 'Import z inej appky', importHint: 'Podporuje záložný súbor Slopes (.slopes), GPX, KMZ a KML (v Slopes: Logbook → ⋯ → Export As). Súbory ostávajú v zariadení.', importAs: 'Importovať ako', importAuto: 'Šport podľa súboru', importDup: 'duplikáty', locate: 'Moja poloha', locating: 'Hľadám polohu…', updateAvail: 'K dispozícii je nová verzia', layers: 'Vrstvy mapy', layRoads: 'Cesty', layTrails: 'Chodníky a lesné cesty', layHiking: 'Turistické trasy', layBike: 'Cyklotrasy a MTB', layPistes: 'Zjazdovky', layLifts: 'Vleky a lanovky', layGreen: 'Lesy a zeleň', layWater: 'Vody', layLabels: 'Popisky', profiles: 'Profily', addProfile: 'Pridať profil', profileName: 'Meno profilu', save: 'Uložiť', edit: 'Upraviť', profileHint: 'Profily sú len na tomto zariadení. Každý má vlastné aktivity, štatistiky a odznaky.', profileLocked: 'Počas záznamu sa profil nedá meniť', confirmDeleteProfile: 'Zmazať profil aj s jeho aktivitami?', lastProfile: 'Posledný profil sa nedá zmazať', activeProfile: 'Aktívny',
  backupTitle: 'Záloha a obnova', backupSave: 'Zálohovať do Súborov', backupRestore: 'Obnoviť zo zálohy', backupHint: 'Na iPhone zvoľte „Uložiť do Súborov“ → iCloud Drive. Záloha obsahuje aktivity všetkých profilov, profily a nastavenia. Obnova pridá len chýbajúce aktivity.', backupLast: 'Posledná záloha', backupNever: 'Zatiaľ nezálohované', backupShared: 'Záloha pripravená', backupDownloaded: 'Záloha stiahnutá', backupRestored: 'Obnovené', backupBad: 'Tento súbor nie je záloha Slopem', backupAdded: 'pridané', backupUpdated: 'aktualizované', backupSkipped: 'preskočené', refresh: 'Obnoviť', version: 'Verzia', appVersion: 'Verzia aplikácie', builtAt: 'Zostavené', build: 'zostava', techCode: 'kód', whatsNew: 'Čo je nové', newVersionAvail: 'Nová verzia', checkUpdate: 'Skontrolovať aktualizácie', checking: 'Kontrolujem…', updateNow: 'Aktualizovať teraz', upToDate: 'Máte najnovšiu verziu', newVersion: 'Dostupná nová verzia', checkOffline: 'Nepodarilo sa skontrolovať (ste offline?)', noFix: 'Žiadny GPS bod už', dimBtn: 'Zhasnúť displej', dimTitle: 'Zhasnutý displej', dimHold: 'Podržte obrazovku, aby sa rozsvietila', gapsTitle: 'Prerušenia GPS', gapsHint: 'Telefón počas záznamu uspal appku, preto chýbajú body. Tieto úseky sa nezapočítali do vzdialenosti ani rýchlosti. Počas záznamu telefón nezamykajte, použite Zhasnúť displej.', screenHintIos: 'iPhone: v Nastaveniach → Displej a jas → Automatické zamknutie zvoľte Nikdy, počas záznamu telefón nezamykajte tlačidlom.', startBtn: 'ŠTART', hold: 'Pozastavené', runN: 'Zjazd', details: 'Detaily', selectRun: 'Ťukni na zjazd a zobrazí sa na mape.',
}
type Dict = typeof sk
const en: Dict = {
  appName: 'Slopem', record: 'Record', history: 'Activity', maps: 'Maps', settings: 'Profile',
  ski: 'Skiing', snowboard: 'Snowboard', hike: 'Hiking', bike: 'Cycling',
  start: 'Start', pause: 'Pause', resume: 'Resume', finish: 'Finish', discard: 'Discard',
  distance: 'Distance', time: 'Time', moving: 'Moving', speed: 'Speed', maxSpeed: 'Max speed', avgSpeed: 'Avg speed',
  altitude: 'Altitude', ascent: 'Ascent', descent: 'Descent', runs: 'Runs', lifts: 'Lifts', run: 'Run', lift: 'Lift',
  noActivities: 'No activities yet. Start your first recording.', delete: 'Delete', confirmDelete: 'Delete this activity?',
  exportGpx: 'Export GPX', importGpx: 'Choose files', season: 'Season', total: 'Total', records: 'Records',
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
  quickStart: 'Tap a sport to start recording', toastSaved: 'Activity saved', toastShort: 'Recording was too short, nothing saved', view: 'View',
  signal: 'GPS signal', sigGood: 'good', sigFair: 'fair', sigBad: 'weak', sigNone: 'waiting',
  autoPause: 'Auto-pause', autoPauseHint: 'Points are not recorded while standing still, so GPS noise adds no distance.', autoPaused: 'Auto-paused: standing still',
  screenHint: 'Keep the app open. A locked screen can interrupt recording in the web version.',
  installTitle: 'Install on your phone', installNote: 'An installed app launches like a native one and holds GPS more reliably.',
  installAndroid: 'Android (Chrome): menu ⋮ → Add to Home screen / Install app.', installIos: 'iPhone (Safari): Share button → Add to Home Screen.',
  report: 'Report', copy: 'Copy', copied: 'Copied', download: 'Download', print: 'Print', close: 'Close', speedChart: 'Speed', altChart: 'Altitude',
  badges: 'Badges', bFirst: 'First recording', bKm10: '10 km total', bKm100: '100 km total', bVert10k: '10,000 m descent', bRuns10: '10 runs in one day', bFast80: '80 km/h speed', bLong: 'Activity over 3 hours', bestRun: 'Best run',
  allSports: 'All', days: 'Days', activities: 'Activities', bestScores: 'Best scores', longest: 'Longest', bestVerticalDay: 'Descent in a day', mostRuns: 'Most runs',
  vertical: 'Vertical', importTitle: 'Import from another app', importHint: 'Supports Slopes backup (.slopes), GPX, KMZ and KML (in Slopes: Logbook → ⋯ → Export As). Files stay on your device.', importAs: 'Import as', importAuto: 'Sport from file', importDup: 'duplicates', locate: 'My location', locating: 'Locating…', updateAvail: 'A new version is available', layers: 'Map layers', layRoads: 'Roads', layTrails: 'Footpaths and tracks', layHiking: 'Hiking routes', layBike: 'Cycling and MTB routes', layPistes: 'Ski pistes', layLifts: 'Lifts and cable cars', layGreen: 'Forests and green areas', layWater: 'Water', layLabels: 'Labels', profiles: 'Profiles', addProfile: 'Add profile', profileName: 'Profile name', save: 'Save', edit: 'Edit', profileHint: 'Profiles live on this device only. Each has its own activities, stats and badges.', profileLocked: 'Profile cannot be changed during a recording', confirmDeleteProfile: 'Delete this profile and its activities?', lastProfile: 'The last profile cannot be deleted', activeProfile: 'Active',
  backupTitle: 'Backup and restore', backupSave: 'Back up to Files', backupRestore: 'Restore from backup', backupHint: 'On iPhone choose "Save to Files" → iCloud Drive. The backup holds activities of all profiles, the profiles and settings. Restore only adds missing activities.', backupLast: 'Last backup', backupNever: 'Not backed up yet', backupShared: 'Backup ready', backupDownloaded: 'Backup downloaded', backupRestored: 'Restored', backupBad: 'This file is not a Slopem backup', backupAdded: 'added', backupUpdated: 'updated', backupSkipped: 'skipped', refresh: 'Refresh', version: 'Version', appVersion: 'App version', builtAt: 'Built', build: 'build', techCode: 'code', whatsNew: "What's new", newVersionAvail: 'New version', checkUpdate: 'Check for updates', checking: 'Checking…', updateNow: 'Update now', upToDate: 'You have the latest version', newVersion: 'New version available', checkOffline: 'Could not check (offline?)', noFix: 'No GPS fix for', dimBtn: 'Dim screen', dimTitle: 'Dimmed screen', dimHold: 'Touch and hold the screen to wake it', gapsTitle: 'GPS interruptions', gapsHint: 'The phone suspended the app during the recording, so points are missing. These stretches are not counted in distance or speed. Do not lock the phone while recording, use Dim screen instead.', screenHintIos: 'iPhone: in Settings → Display & Brightness → Auto-Lock choose Never, and do not lock the phone with the button while recording.', startBtn: 'START', hold: 'Paused', runN: 'Run', details: 'Details', selectRun: 'Tap a run to show it on the map.',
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
