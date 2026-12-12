import { clearDraft, loadDraft, saveActivity, saveDraft } from './db'
import { getAutoPause } from './prefs'
import { getActiveId } from './profiles'
import { computeStats, haversine, SPEED_LIMIT } from './stats'
import type { Activity, Pt, Sport } from './types'

type Listener = () => void

/** GPS recorder. Works fully offline: only the device GPS is used. */
class Tracker {
  sport: Sport = 'ski'
  startedAt = 0
  points: Pt[] = []
  status: 'idle' | 'recording' | 'paused' = 'idle'
  error: string | null = null
  lastAcc: number | null = null // accuracy of the latest fix, m
  lastFixAt = 0 // wall-clock time of the latest fix of any quality, ms (0 = none yet)
  liveSpeed: number | null = null // m/s, from GPS or derived from the last two points
  autoPaused = false
  private stillSince: number | null = null
  private watchId: number | null = null
  private wake: WakeLockSentinel | null = null
  private listeners = new Set<Listener>()
  private sinceSave = 0

  subscribe(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  private emit() { this.listeners.forEach((l) => l()) }

  async restore() {
    const d = await loadDraft()
    if (d && d.points.length) {
      this.sport = d.sport
      this.startedAt = d.startedAt
      this.points = d.points
      this.status = 'paused' // user decides: resume or finish
      this.emit()
    }
  }

  start(sport: Sport) {
    this.sport = sport
    this.startedAt = Date.now()
    this.points = []
    this.resume()
  }

  resume() {
    if (!('geolocation' in navigator)) { this.error = 'geolocation-unsupported'; this.emit(); return }
    this.error = null
    this.autoPaused = false
    this.stillSince = null
    this.status = 'recording'
    this.watchId = navigator.geolocation.watchPosition(
      (p) => this.onPos(p),
      (e) => { this.error = e.code === 1 ? 'permission-denied' : 'gps-error'; this.emit() },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    )
    this.hook()
    this.lastFixAt = 0
    void this.lockScreen()
    this.emit()
  }

  pause() {
    this.stopWatch()
    this.status = 'paused'
    void this.persist()
    this.emit()
  }

  private onPos(p: GeolocationPosition) {
    const c = p.coords
    this.lastAcc = c.accuracy
    this.lastFixAt = Date.now()
    if (c.accuracy > 40) { this.emit(); return } // drop poor fixes, but keep the signal indicator live
    const last = this.points[this.points.length - 1]
    let derived: number | null = null
    if (last) {
      const dt = (p.timestamp - last.t) / 1000
      if (dt < 0.8) return
      const cand = { t: p.timestamp, lat: c.latitude, lon: c.longitude, alt: c.altitude, speed: c.speed, acc: c.accuracy }
      derived = haversine(last, cand) / dt
      if (derived > SPEED_LIMIT[this.sport]) return // GPS jump, not real movement
    }
    const speed = c.speed ?? derived
    this.liveSpeed = speed
    if (speed !== null && getAutoPause()) {
      if (speed < 0.5) {
        this.stillSince ??= p.timestamp
        if (p.timestamp - this.stillSince > 15000) this.autoPaused = true
      } else if (speed > 1.0) {
        this.stillSince = null
        this.autoPaused = false
      }
    }
    if (this.autoPaused) { this.emit(); return } // standing still: GPS drift must not add distance
    this.points.push({ t: p.timestamp, lat: c.latitude, lon: c.longitude, alt: c.altitude, speed: c.speed ?? derived, acc: c.accuracy })
    if (++this.sinceSave >= 5) { this.sinceSave = 0; void this.persist() }
    this.emit()
  }

  private persist() { return saveDraft({ sport: this.sport, startedAt: this.startedAt, points: this.points }) }

  async finish(): Promise<Activity | null> {
    this.stopWatch()
    const points = this.points
    const sport = this.sport
    let result: Activity | null = null
    if (points.length >= 2) {
      result = {
        id: crypto.randomUUID(),
        sport,
        startedAt: points[0].t,
        endedAt: points[points.length - 1].t,
        points,
        stats: computeStats(points, sport),
        updatedAt: Date.now(),
        synced: false,
        profileId: getActiveId(),
      }
      await saveActivity(result)
    }
    await clearDraft()
    this.points = []
    this.status = 'idle'
    this.error = null
    this.lastAcc = null
    this.liveSpeed = null
    this.autoPaused = false
    this.emit()
    return result
  }

  async discard() {
    this.stopWatch()
    await clearDraft()
    this.points = []
    this.status = 'idle'
    this.error = null
    this.lastAcc = null
    this.liveSpeed = null
    this.autoPaused = false
    this.emit()
  }

  private stopWatch() {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId)
    this.watchId = null
    void this.wake?.release().catch(() => {})
    this.wake = null
  }

  private async lockScreen() {
    try { this.wake = (await navigator.wakeLock?.request('screen')) ?? null } catch { /* not critical */ }
  }

  /** The browser drops the screen wake lock whenever the page is hidden, so it has to be requested again on return. */
  private onVisibility = () => {
    if (document.visibilityState === 'hidden') { void this.persist(); return }
    if (this.status === 'recording') { this.wake = null; void this.lockScreen(); this.emit() }
  }
  private hooked = false
  private hook() {
    if (this.hooked) return
    this.hooked = true
    document.addEventListener('visibilitychange', this.onVisibility)
    addEventListener('pagehide', () => { void this.persist() })
  }
}

export const tracker = new Tracker()
