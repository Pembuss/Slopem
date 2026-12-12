import { useEffect, useState, useSyncExternalStore } from 'react'
import { tracker } from './tracker'

export function useTracker() {
  useSyncExternalStore((f) => tracker.subscribe(f), () => `${tracker.points.length}|${tracker.status}|${tracker.error ?? ''}|${tracker.lastAcc ?? ''}|${tracker.autoPaused}|${tracker.liveSpeed ?? ''}|${tracker.lastFixAt}`)
  return tracker
}

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => {
    const u = () => setOn(true), d = () => setOn(false)
    addEventListener('online', u); addEventListener('offline', d)
    return () => { removeEventListener('online', u); removeEventListener('offline', d) }
  }, [])
  return on
}

export function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const i = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(i)
  }, [active])
  return now
}

export type Theme = 'light' | 'dark'
/** Follows the system colour scheme. */
export function useTheme(): Theme {
  const q = '(prefers-color-scheme: dark)'
  const [dark, setDark] = useState(matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const f = () => setDark(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return dark ? 'dark' : 'light'
}

export interface Here { lat: number; lon: number; acc: number }
/** One-shot "where am I" with explicit user action; auto-runs once if permission was already granted. */
export function useLocate(auto: boolean) {
  const [here, setHere] = useState<Here | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [n, setN] = useState(0) // bump to ask the map to fly to the fix
  const locate = () => {
    if (!('geolocation' in navigator)) { setError('geolocation-unsupported'); return }
    setBusy(true); setError(null)
    navigator.geolocation.getCurrentPosition(
      (p) => { setHere({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }); setN((x) => x + 1); setBusy(false) },
      (e) => { setError(e.code === 1 ? 'permission-denied' : 'gps-error'); setBusy(false) },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    )
  }
  useEffect(() => {
    if (!auto) return
    void navigator.permissions?.query({ name: 'geolocation' }).then((r) => { if (r.state === 'granted') locate() }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto])
  return { here, busy, error, locate, n }
}
