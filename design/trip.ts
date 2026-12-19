import { useState, useEffect, useMemo } from 'react'
import {
  routeFrom,
  sites,
  project,
  dist,
  inArea,
  type Point,
  type Leg,
} from './roads'
import type { State, Stop, Place } from './model'
type Fix = { point: Point; accuracy: number; time: number }
export function usePosition(enabled: boolean) {
  const [active, toggle] = useState(false)
  const [fix, set] = useState<Fix>()
  const [message, tell] = useState('')
  function stop() {
    toggle(false)
    set(undefined)
    tell('')
  }
  useEffect(() => {
    if (!enabled) {
      stop()
      return
    }
    if (!active) return
    let alive = true,
      watch: number | undefined,
      last: Fix | undefined
    const fail = (msg: string) => {
      if (alive) {
        alive = false
        set(undefined)
        toggle(false)
        tell(msg)
      }
    }
    if (!navigator.geolocation || !window.isSecureContext) {
      fail('Location needs a secure browser. Showing the practice route.')
      return
    }
    const hide = () => {
      if (document.hidden || document.visibilityState === 'hidden') stop()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', stop)
    tell('Finding your position…')
    const since = Date.now()
    try {
      watch = navigator.geolocation.watchPosition(
        ({ coords, timestamp }) => {
          if (
            !alive ||
            document.hidden ||
            timestamp <= (last?.time ?? 0) ||
            Date.now() - timestamp > 25000
          )
            return
          const point = project(coords.latitude, coords.longitude)
          const accuracy = coords.accuracy
          if (!Number.isFinite(accuracy) || accuracy > 80) {
            tell('Weak GPS · Try near a window or outside.')
            return
          }
          if (!inArea(point)) {
            fail('Outside the Haldwani map. Showing the practice route.')
            return
          }
          tell('')
          // Suppress small sensor jumps, while allowing slow walking to accumulate.
          if (
            last &&
            dist(point, last.point) <
              Math.min(
                14,
                Math.max(3, Math.min(last.accuracy, accuracy) * 0.45),
              ) &&
            last.accuracy <= accuracy * 1.5
          ) {
            last = { ...last, time: timestamp, accuracy }
            set(last)
            return
          }
          last = { point, accuracy, time: timestamp }
          set(last)
        },
        (e) => {
          if (!alive) return
          if (e.code === 1)
            fail('Location blocked · Allow it in browser settings to retry.')
          else tell('GPS interrupted · Waiting for a fresh position.')
        },
        { enableHighAccuracy: true, maximumAge: 4000, timeout: 20000 },
      )
    } catch {
      fail('Location unavailable · You can still review the route.')
    }
    const timer = setInterval(() => {
      if (Date.now() - (last?.time ?? since) > 35000)
        fail('Position expired · Tap Locate me to retry.')
    }, 3000)
    return () => {
      alive = false
      clearInterval(timer)
      if (watch !== undefined) navigator.geolocation.clearWatch(watch)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', stop)
    }
  }, [enabled, active])
  return {
    active,
    fix: active && enabled ? fix : undefined,
    message,
    start: () => {
      tell('')
      toggle(true)
    },
    stop,
  }
}
export type Position = ReturnType<typeof usePosition>
export type Trip = {
  origin: Point
  steps: { at: Place; leg: Leg | null; minutes: number | null }[]
  extra: number | null
  approaching: boolean
  hasGps: boolean
}
export function useTrip(
  enabled: boolean,
  s: State,
  route: Stop[],
  point?: Point,
  locations = sites,
): Trip | undefined {
  const key = route.map((r) => r.at).join(',')
  const before = !s.released
  const from: Place =
    s.lastSite ??
    (s.attempt === 0
      ? 'centre'
      : s.route[0]?.at === 'centre' &&
          (s.received.asha || s.cases.some((c) => c.site === 'asha'))
        ? 'asha'
        : 'seva')
  return useMemo(() => {
    if (!enabled) return
    const origin = point || locations[from].point
    const approaching = before && !!point
    const stops = route.map((r) => r.at)
    if (approaching) stops.unshift('centre')
    const steps: Trip['steps'] = []
    let start = origin,
      total = 0,
      known = true
    for (const at of stops) {
      const leg = routeFrom(start, at, locations)
      if (!leg) known = false
      total += leg?.seconds || 0
      steps.push({ at, leg, minutes: known ? Math.ceil(total / 60) : null })
      start = locations[at].point
      total += at === 'centre' ? 300 : 180
    }
    const direct =
      stops.includes('seva') && stops.includes('asha')
        ? routeFrom(origin, 'asha', locations)
        : null
    const via = steps.find((x) => x.at === 'asha')?.minutes
    return {
      steps,
      origin,
      approaching,
      hasGps: !!point,
      extra:
        direct && via != null
          ? Math.max(0, via - Math.ceil(direct.seconds / 60))
          : null,
    }
  }, [enabled, from, before, key, point, locations])
}
