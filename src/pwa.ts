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

export interface LatestInfo { version: string; builtAt: string }
export type CheckResult = { state: 'latest'; latest: LatestInfo } | { state: 'available'; latest: LatestInfo } | { state: 'offline' }

/** Compares the running build with the newest deployed one (version.json is fetched bypassing every cache). */
export async function checkForUpdate(current: string): Promise<CheckResult> {
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) return { state: 'offline' }
    const latest = (await r.json()) as LatestInfo
    if (latest.version === current) return { state: 'latest', latest }
    void registration?.update() // let the service worker start fetching the new build
    return { state: 'available', latest }
  } catch {
    return { state: 'offline' }
  }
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
