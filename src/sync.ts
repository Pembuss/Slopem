import { useEffect, useState } from 'react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { allActivitiesRaw, saveActivity } from './db'
import type { Activity } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const syncConfigured = Boolean(url && key)
export const supabase: SupabaseClient | null = syncConfigured ? createClient(url!, key!) : null

/** Two-way sync. Local data stays primary; last-writer-wins by updatedAt. RLS restricts rows to the signed-in user. */
export async function syncAll(): Promise<{ pushed: number; pulled: number }> {
  if (!supabase) throw new Error('not-configured')
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('not-signed-in')

  const local = await allActivitiesRaw()
  const byId = new Map(local.map((a) => [a.id, a]))
  let pushed = 0
  for (const a of local.filter((x) => !x.synced)) {
    const { error } = await supabase.from('activities').upsert({
      id: a.id, sport: a.sport, started_at: new Date(a.startedAt).toISOString(),
      updated_at: new Date(a.updatedAt).toISOString(), deleted: !!a.deleted, data: a,
    })
    if (error) throw error
    await saveActivity({ ...a, synced: true })
    pushed++
  }

  const { data: rows, error } = await supabase.from('activities').select('id, updated_at, deleted, data')
  if (error) throw error
  let pulled = 0
  for (const r of rows ?? []) {
    const mine = byId.get(r.id)
    const remoteTs = Date.parse(r.updated_at)
    if (mine && mine.updatedAt >= remoteTs) continue
    const act = r.data as Activity
    await saveActivity({ ...act, deleted: r.deleted, updatedAt: remoteTs, synced: true })
    pulled++
  }
  return { pushed, pulled }
}

/** True when sync is configured and a user is signed in. */
export function useSignedIn(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setOn(Boolean(data.session)))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setOn(Boolean(s)))
    return () => data.subscription.unsubscribe()
  }, [])
  return on
}
