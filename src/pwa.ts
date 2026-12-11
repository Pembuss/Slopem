import { registerSW } from 'virtual:pwa-register'

let apply: ((reload?: boolean) => Promise<void>) | null = null

/** Registers the service worker; calls onUpdate when a new version is waiting. iOS keeps PWAs suspended, so we also re-check on every return to the app. */
export function initPwa(onUpdate: () => void) {
  apply = registerSW({
    immediate: true,
    onNeedRefresh: onUpdate,
    onRegisteredSW(_url, reg) {
      if (!reg) return
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void reg.update() })
      setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })
}

export const applyUpdate = () => { void apply?.(true) }
