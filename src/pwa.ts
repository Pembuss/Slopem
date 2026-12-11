import { registerSW } from 'virtual:pwa-register'

let apply: ((reload?: boolean) => Promise<void>) | null = null
let registration: ServiceWorkerRegistration | undefined

/** Registers the service worker; calls onUpdate when a new version is waiting. iOS keeps PWAs suspended, so we also re-check on every return to the app. */
export function initPwa(onUpdate: () => void) {
  apply = registerSW({
    immediate: true,
    onNeedRefresh: onUpdate,
    onRegisteredSW(_url, reg) {
      registration = reg
      if (!reg) return
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void reg.update() })
      setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })
}

export const applyUpdate = () => { void apply?.(true) }

export interface LatestInfo { version: string; build: number; commit: string; builtAt: string; notes: string[] }
export type CheckResult = { state: 'latest'; latest: LatestInfo } | { state: 'available'; latest: LatestInfo } | { state: 'offline' }

/** Newest deployed build (version.json is fetched bypassing every cache); null when offline. */
export async function fetchLatest(): Promise<LatestInfo | null> {
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' })
    return r.ok ? ((await r.json()) as LatestInfo) : null
  } catch { return null }
}

/** Compares the running build (by its unique commit) with the newest deployed one. */
export async function checkForUpdate(currentCommit: string): Promise<CheckResult> {
  const latest = await fetchLatest()
  if (!latest) return { state: 'offline' }
  if (latest.commit === currentCommit) return { state: 'latest', latest }
  void registration?.update() // let the service worker start fetching the new build
  return { state: 'available', latest }
}

/** Reliable update on iOS: drop service workers and caches, then reload from the network. Local data (IndexedDB, settings) is untouched. */
export async function forceUpdate() {
  try {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister()
    for (const k of await caches.keys()) await caches.delete(k)
  } finally {
    location.reload()
  }
}
