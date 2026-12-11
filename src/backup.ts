import { allActivitiesRaw, saveActivity } from './db'
import { getAutoPause, setAutoPause } from './prefs'
import { getLayerPrefs, setLayerPref, type LayerPrefs } from './layerPrefs'
import { getState, mergeProfiles, type ProfileInfo } from './profiles'
import type { Activity } from './types'

export interface BackupFile {
  app: 'slopem'
  version: 1
  createdAt: number
  profiles: ProfileInfo[]
  activeProfile: string
  settings: { lang?: string; autoPause: boolean; mapLayers: LayerPrefs }
  activities: Activity[]
}

export interface RestoreResult { added: number; updated: number; skipped: number; profiles: number }

export function buildBackup(activities: Activity[], now = Date.now()): BackupFile {
  const st = getState()
  return {
    app: 'slopem', version: 1, createdAt: now,
    profiles: st.profiles, activeProfile: st.active,
    settings: { lang: localStorage.getItem('lang') ?? undefined, autoPause: getAutoPause(), mapLayers: getLayerPrefs() },
    activities: activities.filter((a) => !a.deleted),
  }
}

const canGzip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const body = new Response(bytes as BodyInit).body
  if (!body) throw new Error('stream-unsupported')
  return new Uint8Array(await new Response(body.pipeThrough(stream)).arrayBuffer())
}

export async function encode(b: BackupFile): Promise<{ data: Uint8Array; gz: boolean }> {
  const raw = new TextEncoder().encode(JSON.stringify(b))
  return canGzip() ? { data: await pipe(raw, new CompressionStream('gzip')), gz: true } : { data: raw, gz: false }
}

/** Accepts gzip (magic 1f 8b) or plain JSON; throws on anything that is not a Slopem backup. */
export async function decode(bytes: Uint8Array): Promise<BackupFile> {
  let raw = bytes
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (!canGzip()) throw new Error('gzip-unsupported')
    raw = await pipe(bytes, new DecompressionStream('gzip'))
  }
  let obj: unknown
  try { obj = JSON.parse(new TextDecoder().decode(raw)) } catch { throw new Error('invalid-backup') }
  const b = obj as Partial<BackupFile>
  if (b?.app !== 'slopem' || b.version !== 1 || !Array.isArray(b.activities) || !Array.isArray(b.profiles)) throw new Error('invalid-backup')
  return b as BackupFile
}

const validActivity = (a: unknown): a is Activity => {
  const x = a as Partial<Activity>
  return !!x && typeof x.id === 'string' && typeof x.sport === 'string' && typeof x.startedAt === 'number' && Array.isArray(x.points) && !!x.stats && typeof x.stats === 'object'
}

/** Pure merge: which backup activities should be written given what is already stored. */
export function planMerge(existing: Activity[], incoming: unknown[]): { write: Activity[]; added: number; updated: number; skipped: number } {
  const byId = new Map(existing.map((a) => [a.id, a]))
  const write: Activity[] = []
  let added = 0, updated = 0, skipped = 0
  for (const a of incoming) {
    if (!validActivity(a)) { skipped++; continue }
    const cur = byId.get(a.id)
    if (!cur) { write.push({ ...a, synced: false }); added++ }
    else if (!cur.deleted && a.updatedAt > cur.updatedAt) { write.push({ ...a, synced: false }); updated++ }
    else skipped++
  }
  return { write, added, updated, skipped }
}

export async function restoreBackup(file: File): Promise<RestoreResult> {
  const b = await decode(new Uint8Array(await file.arrayBuffer()))
  const profiles = mergeProfiles(b.profiles)
  const plan = planMerge(await allActivitiesRaw(), b.activities)
  for (const a of plan.write) await saveActivity(a)
  if (b.settings) {
    if (typeof b.settings.autoPause === 'boolean') setAutoPause(b.settings.autoPause)
    for (const k of Object.keys(b.settings.mapLayers ?? {}) as (keyof LayerPrefs)[]) {
      if (typeof b.settings.mapLayers[k] === 'boolean') setLayerPref(k, b.settings.mapLayers[k])
    }
  }
  return { added: plan.added, updated: plan.updated, skipped: plan.skipped, profiles }
}

export const backupName = (gz: boolean, d = new Date()) => `slopem-backup-${d.toISOString().slice(0, 10)}.json${gz ? '.gz' : ''}`

/** iPhone/iPad: the share sheet offers "Save to Files" (iCloud Drive). Elsewhere, falls back to a normal download. */
export async function saveBackupFile(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const { data, gz } = await encode(buildBackup(await allActivitiesRaw()))
  const name = backupName(gz)
  const file = new File([data as BlobPart], name, { type: gz ? 'application/gzip' : 'application/json' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      localStorage.setItem('lastBackup', String(Date.now()))
      return 'shared'
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled'
      // e.g. NotAllowedError when the tap expired during compression: fall through to download
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  localStorage.setItem('lastBackup', String(Date.now()))
  return 'downloaded'
}

export const getLastBackup = () => Number(localStorage.getItem('lastBackup')) || null
