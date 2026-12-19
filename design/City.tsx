import { memo, useState } from 'react'
import {
  Navigation2,
  LocateFixed,
  Plus,
  Minus,
  MapPinned,
  PackageOpen,
} from 'lucide-react'
import { names, picked, type State, type Stop, type Place } from './model'

const north = 'M438 350 C490 358 509 330 535 304 L580 255 Q620 219 677 181'
const south =
  'M215 596 Q250 535 296 511 L359 474 Q382 461 391 430 L404 372 Q409 347 438 350'
const old =
  'M215 596 Q250 535 296 511 L359 474 Q382 461 391 430 L419 305 Q424 288 448 283 L580 255 Q620 219 677 181'
const home = 'M215 596 Q201 621 167 623 L92 628'
const back =
  'M677 181L597 138 510 138Q480 140 461 161L347 268Q255 354 226 435L160 563Q133 615 92 628'
const roads = [
  'M-200 402L90 434Q142 446 207 427L403 372Q447 368 488 396L851 552 1100 628',
  'M-50 60L220 174Q285 204 370 187L592 136Q662 118 761 45L996 -50',
  'M275 -99L265 90Q264 182 203 252T134 412L165 623 214 950',
  'M68 870L305 715Q333 692 315 654L203 421Q160 365 122 349L-220 155',
  'M882 820L691 676Q626 636 616 554L583 274Q577 243 601 199L710 -90',
  'M-90 795L160 675Q264 663 404 615T701 498L1150 378',
  'M-70 -20L471 471Q493 491 513 581L564 900',
  'M981 236L761 236Q729 235 677 181L430 -100',
  'M1004 665L837 639Q750 610 662 536L446 282Q404 240 331 214L-75 106',
  'M-80 554L214 596 405 612 553 752 700 900',
  'M30 920L412 805Q483 780 524 704T690 519L829 391 934 167',
  'M-100 262L106 308Q186 323 286 281L510 140L562 -120',
  'M368 -100L355 174 348 266 296 510 285 655 245 839',
  'M788 -40L679 180 666 388 689 521 717 826',
  'M-50 680L105 580 188 498 243 380 246 182 214 24',
  'M74 -100L80 155Q89 230 35 441L56 650 133 793',
  'M265 -120L262 30Q287 96 328 124L496 210Q536 235 580 255L835 325 1100 346',
  'M-100 450L106 493 239 520Q363 533 505 508L627 489',
  'M-100 749L128 792 423 704 670 660 912 817',
  'M563 -50L740 120 1000 107',
  'M0 134L229 221 419 305 580 371 640 430 803 469',
  'M773 -80L722 106Q673 141 712 218L739 305 702 495 678 606 820 810',
  'M-100 889L322 754 534 669Q647 593 762 599L1020 709',
  home,
  old,
  south,
  north,
  back,
]
const parks = [
  'M118 354l62 34 42 32-77 18-45-7z',
  'M274 194l72-2-49 71-82 44 6-53z',
  'M14 64l56 30 2 56-69-30z',
  'M450 288l121-25 7 78-68 36z',
  'M614 165l83-60-29 68-82 58z',
  'M427 128l25-80 50 28-25 42z',
  'M371 465l30-86 39-2 56 35-12 71-84 13z',
  'M626 504l68 27 16 67-62 2z',
  'M252 582l56-36 39 36-9 22-85-2z',
  'M252 725l74-28 39 17 84-34 58 15-42 82-142 30z',
  'M-80 439l93 29-19 63-68-17z',
  'M730 234l139-5-30 120-72-30z',
  'M78 674l69-20 29 78-89 31z',
  'M412 -48l110 3-20 73-89 11z',
  'M6 286l63 38-34 52-60-20z',
  'M500 551l64-19 30 54-66 34z',
  'M-85 573l110-16-28 94-63 10z',
  'M708 542l122 24 30 148-100-68z',
  'M679 352l68 20-14 90-72-30z',
  'M609 695l56-26 73 61-69 81-88-36z',
]
const river = 'M871 -400 Q748 -12 848 112 T864 396 Q793 511 882 682 T891 1200'
function Blocks({ id, ang }: { id: number; ang: number }) {
  return (
    <pattern
      id={'grid' + id}
      width="167"
      height="122"
      patternTransform={'rotate(' + ang + ')'}
      patternUnits="userSpaceOnUse"
    >
      <rect width="167" height="122" fill="#fdfbf7" />
      {[
        [3, 3, 41, 36],
        [48, 3, 65, 36],
        [117, 3, 47, 36],
        [3, 43, 68, 25],
        [76, 43, 37, 25],
        [117, 43, 47, 50],
        [3, 72, 32, 47],
        [39, 72, 74, 47],
        [117, 97, 47, 22],
      ].map(([x, y, w, h], j) => (
        <g key={j}>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx="3"
            fill={['#ede9e3', '#efebe6', '#ece9e4', '#efece7'][j % 4]}
          />
          <path
            d={
              'M' +
              (x + 6) +
              ' ' +
              (y + h - 6) +
              'v-' +
              (h - 12) +
              'h' +
              w * 0.46 +
              'm5 0h' +
              w * 0.25 +
              'v' +
              (h - 14) +
              'h-' +
              w * 0.23
            }
            fill="none"
            stroke="#e6e2dd"
            strokeWidth="4"
            opacity=".65"
          />
        </g>
      ))}
    </pattern>
  )
}
function Gate() {
  return (
    <g transform="translate(213 320)">
      <ellipse
        rx="50"
        ry="21"
        fill="#c5dcad"
        stroke="#fcfaf4"
        strokeWidth="4"
      />
      <path d="M-49 0h98M0-20v40" stroke="#faf9ec" strokeWidth="6" />
      <ellipse rx="32" ry="8" fill="#694528" opacity=".18" />
      <path
        d="M-25 6v-40l3-1v-7l3-1v-9h30l8 4v8l4 3v8l2 2V4H8V-8a11 11 0 0 0-23 0V6Z"
        fill="#d38f5d"
      />
      <path
        d="M-15 6v-14a11 11 0 0 1 23 0V5H4V-6a8 8 0 0 0-16 0V6Z"
        fill="#925935"
      />
      <path d="M10-51l9 3v7l4 4v8l2 2V4H13v-37l-3-6z" fill="#af673f" />
      <path
        d="M-27-34h41l10 4m-48-11h36l10 4M-25 2h10M8 2h7"
        fill="none"
        stroke="#ffe0a2"
        strokeWidth="3"
      />
      <path d="M-20-51h30m-31 22h29" stroke="#aa5835" strokeWidth="3" />
      <path d="M-20-25v20m29-20v12" stroke="#f8be80" strokeWidth="3" />
    </g>
  )
}
const Streets = memo(function Streets() {
  return (
    <>
      <defs>
        <Blocks id={1} ang={21} />
        <Blocks id={2} ang={-15} />
        <Blocks id={3} ang={-39} />
        <g id="tree">
          <ellipse rx="7" ry="4" cx="2" cy="3" fill="#528453" opacity=".24" />
          <circle r="6" fill="#84b783" />
          <circle cx="-1" cy="-2" r="4.5" fill="#a2ca89" />
        </g>
      </defs>
      <rect x="-750" y="-600" width="2400" height="2100" fill="url(#grid1)" />
      <path
        d="M-600 850L187 503 293 264 331 -500H2000V1400H-560Z"
        fill="url(#grid2)"
      />
      <path
        d="M-500 201L124 332 355 663 213 1400H-400Z M346 269L500 100 627 494 496 531Z"
        fill="url(#grid3)"
      />
      <path d={river} fill="none" stroke="#d1e5bf" strokeWidth="182" />
      <path d={river} fill="none" stroke="#a7d8e6" strokeWidth="111" />
      {parks.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={i % 2 ? '#cde4be' : '#c2dfb3'}
          stroke="#e4eddb"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {['#dcd9d2', '#fffefb'].map((col, j) => (
          <g key={col} stroke={col}>
            {roads.map((d, i) => (
              <path
                key={i}
                d={d}
                strokeWidth={
                  (i % 5 === 0 || i >= 23 ? 14 : i % 2 ? 10 : 7) - 2 * j
                }
              />
            ))}
          </g>
        ))}
        <path
          d="M-90 737L404 614Q594 546 731 494T1014 424 M175 -60L137 236 138 408 159 563 165 623 214 950"
          stroke="#e3ccc8"
          strokeWidth="3"
          strokeDasharray="6 4"
        />
        <g transform="translate(596 652) rotate(-26)">
          <ellipse
            rx="67"
            ry="44"
            fill="#d7e6c4"
            stroke="white"
            strokeWidth="6"
          />
          <rect
            x="-50"
            y="-29"
            rx="29"
            width="100"
            height="58"
            stroke="#ebe0ca"
            strokeWidth="8"
            fill="#b9d8a6"
          />
          <rect
            x="-30"
            y="-16"
            width="60"
            height="32"
            stroke="#f0f5da"
            strokeWidth="2"
          />
          <circle r="8" stroke="#f0f5da" strokeWidth="2" />
        </g>
      </g>
      {[
        [250, 248],
        [130, 400],
        [315, 220],
        [485, 315],
        [537, 320],
        [510, 341],
        [558, 300],
        [425, 405],
        [453, 468],
        [534, 570],
        [305, 575],
        [334, 735],
        [415, 730],
        [662, 550],
        [760, 276],
        [782, 298],
        [806, 388],
        [697, 406],
        [125, 702],
        [692, 749],
        [95, 112],
        [461, 86],
        [716, 713],
        [142, 420],
        [856, 614],
        [799, 163],
        [796, 114],
        [714, 585],
        [287, 783],
      ].map(([x, y], i) => (
        <g key={i}>
          <use href="#tree" x={x} y={y} />
          <use href="#tree" x={x + 10} y={y + 6} />
          <use href="#tree" x={x - 6} y={y + 12} />
        </g>
      ))}
      <Gate />
      <g className="district">
        {[
          [120, 195, 'NEW DELHI'],
          [511, 65, 'ITO'],
          [624, 396, 'PRAGATI MAIDAN'],
          [37, 530, 'KHAN MARKET'],
          [574, 797, 'NIZAMUDDIN'],
          [428, 588, 'SUNDAR NAGAR'],
          [278, 80, 'MANDI HOUSE'],
        ].map(([x, y, t]) => (
          <text key={t} x={x} y={y}>
            {t}
          </text>
        ))}
      </g>
      <g className="place">
        <text x="211" y="361">
          India Gate
        </text>
        <text x="369" y="766" fill="#60805a">
          Lodhi Garden
        </text>
        <text x="614" y="721">
          JLN Stadium
        </text>
        <text
          transform="translate(842 463) rotate(-71)"
          style={{
            fill: '#487f98',
            stroke: 'none',
            letterSpacing: 4,
            fontSize: 15,
          }}
        >
          Yamuna River
        </text>
        <text transform="translate(421 554) rotate(-17)">Mathura Road</text>
        <text transform="translate(127 322) rotate(-85)">Janpath</text>
      </g>
    </>
  )
})
export function City({
  s,
  route,
  preview,
  onPreview,
  onStop,
  original,
  extra,
  className = '',
}: {
  s: State
  route: Stop[]
  preview: boolean
  onPreview: () => void
  onStop: (p: Place) => void
  original: boolean
  extra: boolean
  className?: string
}) {
  const [zoom, setZoom] = useState(1)
  const before = !picked(s)
  const showB = route.some((r) => r.at === 'seva')
  const showA = route.some((r) => r.at === 'asha')
  const ret = route.some((r) => r.at === 'centre')
  const pos =
    s.stage === 'finished'
      ? s.returned
        ? 'home'
        : 'done'
      : before
        ? 'home'
        : s.attempt >= 1 &&
            s.received.seva + Number(s.cases.some((c) => c.site === 'seva')) > 0
          ? 'seva'
          : ret && !showA && !showB && s.attempt
            ? 'done'
            : 'start'
  const point = {
    seva: [438, 350],
    done: [677, 181],
    start: [215, 596],
    home: [92, 628],
  }[pos]
  const paths = [
    ...(before ? ['M92 628 L167 623 Q201 621 215 596'] : []),
    ...(showB ? [south] : []),
    ...(showA ? [showB || pos === 'seva' ? north : old] : []),
    ...(ret
      ? [
          showA || pos === 'done'
            ? back
            : pos === 'seva'
              ? south + ' ' + home
              : home,
        ]
      : []),
  ]
  const numbers = (p: Place) => route.findIndex((r) => r.at === p) + 1
  const count = (p: Place) => route.find((r) => r.at === p)?.n
  const anchor = (x: number, y: number) => ({
    left: ((x / 900 - 0.5) * zoom + 0.5) * 100 + '%',
    top: ((y / 780 - 0.5) * zoom + 0.5) * 100 + '%',
  })
  const shown: Place[] = ['asha', 'seva', 'centre']
  return (
    <section
      className={'city ' + className}
      data-scale={zoom > 1 ? 'near' : zoom < 1 ? 'far' : 'fit'}
      aria-label="Illustrated route map. Stops are also listed in the trip details."
    >
      <div className="frame">
        <svg
          className="roads"
          aria-hidden="true"
          viewBox="0 0 900 780"
          overflow="visible"
          width="100%"
          height="100%"
        >
          <g
            style={{
              transform: 'scale(' + zoom + ')',
              transformOrigin: '450px 390px',
              transition: 'transform .24s',
            }}
          >
            <Streets />
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {preview && !original && (
                <path
                  d={old}
                  stroke="#9389a7"
                  strokeWidth="5"
                  strokeDasharray="9 12"
                />
              )}
              {['#47357933', 'white', '#6541d9'].map((c, i) => (
                <g
                  key={c}
                  stroke={c}
                  strokeWidth={[21, 16, 9][i]}
                  transform={i === 0 ? 'translate(1 3)' : ''}
                >
                  {paths.map((d, j) => (
                    <path
                      key={j}
                      d={d}
                      strokeDasharray={
                        ret && j === paths.length - 1 ? '13 11' : ''
                      }
                    />
                  ))}
                </g>
              ))}
              <g key={original ? 'old' : 'new'} aria-hidden="true">
                {paths.map((d, i) =>
                  ret && i === paths.length - 1 ? null : (
                    <path
                      key={'base' + i}
                      className="legCover"
                      pathLength="100"
                      d={d}
                      stroke="#b1a1e9"
                      strokeWidth={9}
                      strokeDasharray="100 105"
                      style={{ animationDelay: 80 + 410 * i + 'ms' }}
                    />
                  ),
                )}
                {paths.map((d, i) => (
                  <path
                    key={i}
                    className="flowLine"
                    d={d}
                    pathLength="100"
                    stroke="#ffffff"
                    strokeWidth={5}
                    strokeDasharray="14 105"
                    strokeDashoffset="14"
                    style={{ animationDelay: 80 + 410 * i + 'ms' }}
                  />
                ))}
              </g>
              {pos !== 'done' && s.stage !== 'finished' && (
                <g
                  key={original ? 'direct' : 'split'}
                  className="arrows"
                  stroke="white"
                  strokeWidth="3.6"
                >
                  {[
                    (showB || showA) && pos !== 'seva' && [320, 497, -30],
                    showB && [398, 398, -76],
                    showA && [562, 275, -47],
                    showA && !showB && pos !== 'seva' && [477, 277, -12],
                  ].map(
                    (v, i) =>
                      v && (
                        <path
                          key={i}
                          d="M-5 -5L1 0 -5 5"
                          transform={
                            'translate(' +
                            v[0] +
                            ' ' +
                            v[1] +
                            ') rotate(' +
                            v[2] +
                            ')'
                          }
                        />
                      ),
                  )}
                </g>
              )}
            </g>
          </g>
        </svg>
        {shown.map((p) => {
          const xy =
            p === 'asha' ? [677, 181] : p === 'seva' ? [438, 350] : [92, 628]
          const isCentre = p === 'centre' && before
          if (!count(p) && !isCentre && !(extra && p === 'seva')) return null
          return (
            <button
              type="button"
              aria-label={'View stop details for ' + names[p]}
              onClick={() => onStop(p)}
              className={'mapStop ' + p}
              key={p}
              style={anchor(xy[0], xy[1])}
            >
              <span className="callout">
                {names[p]}
                <small>
                  {isCentre
                    ? 'Pickup · 30'
                    : extra && p === 'seva' && !count(p)
                      ? 'Needs ' + (s.demand.seva - s.other)
                      : count(p) + ' blankets'}
                </small>
              </span>
              <span
                key={p + original}
                className="pin"
                style={{
                  animationDelay:
                    350 + 410 * Math.max(0, numbers(p) - 1) + 'ms',
                }}
              >
                <b>
                  {p === 'centre' ? (
                    <PackageOpen size={20} />
                  ) : (
                    numbers(p) || '+'
                  )}
                </b>
              </span>
            </button>
          )
        })}
        {!before && s.stage !== 'finished' && (
          <div
            aria-hidden="true"
            className="me"
            style={anchor(point[0], point[1])}
          >
            <Navigation2 size={23} strokeWidth={2.4} fill="currentColor" />
            <small>You</small>
          </div>
        )}
      </div>
      {preview ? (
        <div className="compare" role="group" aria-label="Compare routes">
          {['Proposed', 'Original'].map((k, i) => (
            <button
              key={k}
              aria-pressed={original === !!i}
              onClick={() => {
                if (original !== !!i) onPreview()
              }}
            >
              {k}
            </button>
          ))}
        </div>
      ) : (
        <div className="cityname">
          <MapPinned size={17} /> New Delhi
        </div>
      )}
      <div className="mapBtns">
        <button
          aria-label="Zoom in"
          disabled={zoom >= 1.32}
          onClick={() => setZoom((z) => Math.min(1.32, z + 0.16))}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          disabled={zoom <= 0.72}
          onClick={() => setZoom((z) => Math.max(0.72, z - 0.16))}
        >
          <Minus />
        </button>
        <button aria-label="Fit route" onClick={() => setZoom(1)}>
          <LocateFixed />
        </button>
      </div>
      <small className="illustrative">Illustrative map · New Delhi</small>
    </section>
  )
}
