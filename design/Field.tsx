import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  LocateFixed,
  Maximize2,
  Minimize2,
  Scan,
  Minus,
  Plus,
  PackageOpen,
  MapPin,
  Info,
  X,
} from 'lucide-react'
import { draw, screen } from './draw'
import { sites, dist, getData, lengthLabel, type Point } from './roads'
import {
  pickupStop,
  start,
  names,
  type Place,
  type State,
  type Stop,
} from './model'
import { useTrip, usePosition, type Trip, type Position } from './trip'
import './field.css'
type Camera = { centre: Point; scale: number }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export function Field({
  s,
  route,
  trip,
  geo,
  preview,
  original,
  onPreview,
  onStop,
  allowLocation = true,
  locations = sites,
  labels = names,
}: {
  allowLocation?: boolean
  locations?: typeof sites
  labels?: typeof names
  s: State
  route: Stop[]
  trip: Trip
  geo: Position
  preview: boolean
  original: boolean
  onPreview: () => void
  onStop: (at: Place) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, resize] = useState({ width: 390, height: 280 })
  const [cam, move] = useState<Camera | null>(null)
  const [full, expand] = useState(false)
  const [info, panel] = useState(false)
  const [follow, track] = useState(false)
  const touches = useRef(new Map<number, Point>())
  const { width: w, height: h } = size
  const mobile = w < 550 || h < 400
  const { steps, origin, hasGps } = trip
  const marks = route.map((x) => x.at)
  if (!s.released) marks.unshift('centre')
  const cloud = [
    origin,
    ...marks.map((at) => locations[at].point),
    ...steps.flatMap((x) => x.leg?.path || []),
  ]
  const xs = cloud.map((p) => p[0]),
    ys = cloud.map((p) => p[1])
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys)
  const reserve = mobile ? 169 : 244
  const fit = Math.max(
    0.006,
    Math.min(
      1.2,
      (w - (mobile ? 118 : 230)) / Math.max(1, right - left),
      (h - reserve) / Math.max(1, bottom - top),
    ),
  )
  const centre: Point = [
    (left + right) / 2 + 0 / fit,
    (top + bottom) / 2 - (mobile ? -14 : -2) / fit,
  ]
  const camera = cam || { centre, scale: fit }
  const frame = {
    ...size,
    ...camera,
    centre: follow && hasGps ? origin : camera.centre,
  }
  const scale = frame.scale
  const xy = (p: Point) => screen(frame, p)
  const [px, py] = xy(origin)
  const first = steps[0]
  const leg = first?.leg
  const display = first ? labels[first.at].split(' ')[0] : 'Udaan'
  const distance = leg?.metres
  const pins = marks.map((place, i) => {
    const [x, y] = xy(locations[place].point)
    return { place, i, x, y }
  })
  const command = (z: number, dx = 0, dy = 0) => {
    track(false)
    const [a, b] = frame.centre
    move({
      scale: clamp(z, 0.017, 4),
      centre: [
        clamp(a - dx / scale, -5200, 6700),
        clamp(b - dy / scale, -7000, 8100),
      ],
    })
  }
  function reset() {
    move(null)
    track(false)
  }
  useLayoutEffect(() => {
    const el = canvas.current!
    const ro = new ResizeObserver(() =>
      resize({ width: el.clientWidth, height: el.clientHeight }),
    )
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (canvas.current) draw(canvas.current, frame)
  }, [w, h, frame.centre[0], frame.centre[1], scale])
  useEffect(() => {
    reset()
  }, [original, hasGps, full])
  useEffect(() => {
    if (!full) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', escape)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', escape)
    }
  }, [full])
  const label = geo.active ? 'Stop GPS' : 'Locate me'
  const status =
    geo.message ||
    (hasGps && !leg ? 'No nearby road · Distance unavailable' : '')
  const gap = mobile ? 42 : 52
  return (
    <section
      className={'city field' + (full ? ' fieldFull' : '')}
      aria-label="Haldwani practice route"
    >
      <canvas
        ref={canvas}
        aria-label="Haldwani streets. Drag to pan or use arrow keys."
        tabIndex={0}
        onKeyDown={(e) => {
          const d = (
            {
              ArrowRight: [-50, 0],
              ArrowLeft: [50, 0],
              ArrowUp: [0, 50],
              ArrowDown: [0, -50],
            } as Record<string, number[]>
          )[e.key]
          if (d) {
            e.preventDefault()
            command(scale, d[0], d[1])
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          touches.current.set(e.pointerId, [e.clientX, e.clientY])
        }}
        onLostPointerCapture={(e) => touches.current.delete(e.pointerId)}
        onPointerMove={(e) => {
          const t = touches.current,
            last = t.get(e.pointerId)
          if (!last) return
          const p: Point = [e.clientX, e.clientY],
            other = Array.from(t.entries()).find(
              ([id]) => id !== e.pointerId,
            )?.[1]
          t.set(e.pointerId, p)
          if (other)
            command((scale * dist(p, other)) / Math.max(1, dist(last, other)))
          else command(scale, p[0] - last[0], p[1] - last[1])
        }}
      />
      <svg className="kwLines" width="100%" height="100%" aria-hidden="true">
        {steps.map(({ leg, at }, i) => {
          if (!leg) return null
          const path = leg.path.map((p) => xy(p).join(',')).join(' ')
          return (
            <g
              key={at + '-' + original}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              {leg.approach > 4 && (
                <line
                  x1={px}
                  y1={py}
                  x2={xy(leg.path[0])[0]}
                  y2={xy(leg.path[0])[1]}
                  stroke="#1763db"
                  strokeDasharray="3 6"
                  strokeWidth="3"
                />
              )}
              <polyline
                points={path}
                stroke="white"
                strokeWidth={mobile ? 9 : 12}
              />
              <polyline
                points={path}
                pathLength="1"
                className="kwStroke"
                stroke={original ? '#686173' : i === 0 ? '#5834cb' : '#8760e9'}
                strokeWidth={mobile ? 5 : 7}
              />
              <polyline
                points={path}
                stroke="#ffffffc9"
                strokeWidth="2.5"
                strokeDasharray="2 20"
                className="kwDashes"
              />
            </g>
          )
        })}
      </svg>
      {pins.map(({ place, i, x, y }) => {
        const centrePin = place === 'centre'
        const qty =
          centrePin && !s.released
            ? (route[0]?.n ?? pickupStop(s).n)
            : route.find((r) => r.at === place)?.n
        const leftwards = x > w * 0.54
        const crowded = pins.some(
          (other) =>
            other.i !== i &&
            Math.abs(other.y - y) < gap &&
            Math.abs(other.x - x) < 115,
        )
        const compact = crowded || h < 240
        const side = leftwards ? 'west' : 'east'
        return (
          <button
            className={'fieldPin ' + place + ' ' + side}
            key={place}
            aria-label={'View stop details for ' + labels[place]}
            onClick={() => onStop(place)}
            style={{ left: x, top: y }}
            tabIndex={x < 0 || x > w || y < 0 || y > h ? -1 : 0}
          >
            <span>
              {centrePin ? (
                <PackageOpen size={17} />
              ) : (
                route.findIndex((r) => r.at === place) + 1
              )}
            </span>
            {!compact && (
              <b>
                {labels[place].split(' ')[0]} · {qty}
              </b>
            )}
          </button>
        )
      })}
      {hasGps ? (
        <div
          className="kwGps"
          aria-label="Your location"
          role="img"
          style={{ left: px, top: py }}
        >
          <i
            style={{
              width: clamp((geo.fix?.accuracy || 0) * 2 * scale, 28, 230),
            }}
          />
        </div>
      ) : (
        !marks.includes('centre') && (
          <div
            className="kwStart"
            style={{ left: px, top: py }}
            title="Practice starting point"
          />
        )
      )}
      <div className="kwTop">
        {preview ? (
          <div className="kwCompare" role="group" aria-label="Compare routes">
            {['Proposed', 'Original'].map((n, i) => (
              <button
                key={n}
                aria-pressed={original === !!i}
                onClick={() => {
                  if (original !== !!i) onPreview()
                }}
              >
                {n}
              </button>
            ))}
          </div>
        ) : (
          <button onClick={() => panel(true)} className="kwTown">
            <MapPin size={16} />
            Haldwani
          </button>
        )}
        <div className="kwTools">
          {allowLocation && (
            <button
              className={geo.active ? 'active' : ''}
              aria-label={label}
              title={label}
              onClick={() => {
                if (geo.active) {
                  geo.stop()
                  reset()
                } else geo.start()
              }}
            >
              {geo.active ? <X size={16} /> : <LocateFixed size={17} />}
              <span>{label}</span>
            </button>
          )}
          <button
            aria-label={full ? 'Close full map' : 'Expand map'}
            onClick={() => expand(!full)}
          >
            {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </div>
      <div className="kwZoom">
        <button aria-label="Zoom in" onClick={() => command(scale * 1.7)}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => command(scale / 1.7)}>
          <Minus />
        </button>
        <button aria-label="Fit route" onClick={reset}>
          <Scan />
        </button>
        {hasGps && (
          <button
            aria-label="Follow my location"
            aria-pressed={follow}
            onClick={() => {
              if (follow) reset()
              else {
                track(true)
                move({ centre: origin, scale: 1.1 })
              }
            }}
          >
            <LocateFixed />
          </button>
        )}
      </div>
      <div className="kwBottom">
        {status ? (
          <button className="kwStatus" aria-live="polite" onClick={geo.stop}>
            {status}
          </button>
        ) : (
          <button className="kwStats" onClick={() => panel(true)}>
            <strong>
              {hasGps
                ? 'To ' + display
                : !s.released
                  ? 'Udaan to ' + display
                  : 'To ' + display}
            </strong>
            {distance != null && (
              <span>
                {lengthLabel(distance)} · ~{first.minutes} min
              </span>
            )}
            <Info size={14} />
          </button>
        )}
        <div className="kwCredit">
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap contributors
          </a>
          <button onClick={() => panel(true)}>Map info</button>
        </div>
      </div>
      {info && (
        <div className="kwInfo">
          <button
            aria-label="Close map information"
            onClick={() => panel(false)}
          >
            <X size={19} />
          </button>
          <b>Haldwani · Practice drive</b>
          <p>
            Fictional stops on real streets. Estimates use assumed driving
            speeds and omit traffic and turn restrictions. For practice only.
          </p>
          {allowLocation && (
            <p>
              {geo.fix
                ? 'GPS accuracy ±' + Math.round(geo.fix.accuracy) + ' m. '
                : ''}
              Locate me keeps your position on this device. Stop GPS or leave
              the map to end it.
            </p>
          )}
          <button onClick={getData}>Download map data · ODbL 1.0</button>
        </div>
      )}
    </section>
  )
}
// A volunteer without the bundle can still try GPS without modifying this round.
export function MapPractice({ exit }: { exit: () => void }) {
  const [at, select] = useState<Place>()
  const [original, compare] = useState(false)
  const s = useMemo(() => start('offer').s, [])
  const route: Stop[] = original ? [{ at: 'asha', n: 30 }] : s.route
  const geo = usePosition(true)
  const trip = useTrip(true, s, route, geo.fix?.point)!
  return (
    <main className="mapPractice">
      <div className="practiceTitle">
        <b>Haldwani · Map preview</b>
        <button onClick={exit}>
          Close preview <X size={17} />
        </button>
      </div>
      <Field
        s={s}
        route={route}
        trip={trip}
        geo={geo}
        preview={true}
        original={original}
        onPreview={() => {
          compare(!original)
          select(undefined)
        }}
        onStop={select}
      />
      <section>
        <h2>{at ? names[at] : 'Test the route'}</h2>
        <p>
          {at
            ? sites[at].road +
              ' · ' +
              route.find((x) => x.at === at)?.n +
              ' blankets. '
            : ''}
          Fictional stops. Nothing here changes the shared delivery.
        </p>
        <p>
          Tap <b>Locate me</b> to check your position on this device. Distances
          estimate a drive, even when you walk.
        </p>
      </section>
    </main>
  )
}
