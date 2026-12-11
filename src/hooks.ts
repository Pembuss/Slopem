import { useEffect, useState, useSyncExternalStore } from 'react'
import { tracker } from './tracker'

export function useTracker() {
  useSyncExternalStore((f) => tracker.subscribe(f), () => `${tracker.points.length}|${tracker.status}|${tracker.error ?? ''}|${tracker.lastAcc ?? ''}|${tracker.autoPaused}|${tracker.liveSpeed ?? ''}`)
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
