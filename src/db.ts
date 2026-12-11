import { openDB, type DBSchema } from 'idb'
import { profileOf } from './profiles'
import type { Activity, Pt, Region, Sport } from './types'

export interface Draft { sport: Sport; startedAt: number; points: Pt[] }

interface Schema extends DBSchema {
  activities: { key: string; value: Activity }
  draft: { key: string; value: Draft }
  regions: { key: string; value: Region }
  tiles: { key: string; value: ArrayBuffer }
}

export const dbp = openDB<Schema>('slopes', 1, {
  upgrade(db) {
    db.createObjectStore('activities', { keyPath: 'id' })
    db.createObjectStore('draft')
    db.createObjectStore('regions', { keyPath: 'id' })
    db.createObjectStore('tiles')
  },
})

export const saveActivity = async (a: Activity) => (await dbp).put('activities', a)
export const getActivity = async (id: string) => (await dbp).get('activities', id)
/** Non-deleted activities, newest first; pass a profile id to see only that profile's. */
export const listActivities = async (profileId?: string) =>
  (await (await dbp).getAll('activities')).filter((a) => !a.deleted && (profileId === undefined || profileOf(a) === profileId)).sort((a, b) => b.startedAt - a.startedAt)
export const allActivitiesRaw = async () => (await dbp).getAll('activities')
export async function removeActivity(id: string) {
  const a = await getActivity(id)
  if (!a) return
  // tombstone so deletion syncs; points dropped to save space
  await saveActivity({ ...a, deleted: true, points: [], updatedAt: Date.now(), synced: false })
}

export const saveDraft = async (d: Draft) => (await dbp).put('draft', d, 'current')
export const loadDraft = async () => (await dbp).get('draft', 'current')
export const clearDraft = async () => (await dbp).delete('draft', 'current')

export const listRegions = async () => (await (await dbp).getAll('regions')).sort((a, b) => b.createdAt - a.createdAt)
export const putRegion = async (r: Region) => (await dbp).put('regions', r)
export const putTile = async (key: string, data: ArrayBuffer) => (await dbp).put('tiles', data, key)
export const getTile = async (key: string) => (await dbp).get('tiles', key)
export const deleteTiles = async (keys: string[]) => {
  const tx = (await dbp).transaction('tiles', 'readwrite')
  await Promise.all(keys.map((k) => tx.store.delete(k)))
  await tx.done
}
export const deleteRegionRecord = async (id: string) => (await dbp).delete('regions', id)
