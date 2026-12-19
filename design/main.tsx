import { Tour } from './Guided'
import {
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type FormEvent,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Route,
  History,
  Headset,
  Clock3,
  House,
  Truck,
  Warehouse,
  ClipboardList,
  Package,
  PackageOpen,
  Layers,
  CheckCircle2,
  ArrowLeftRight,
  Navigation,
  Info,
  MapPin,
  HandHeart,
  Phone,
  TriangleAlert,
  WifiOff,
  CircleHelp,
  RotateCcw,
  Split,
  Undo2,
  X,
  Radio,
  FlaskConical,
  Plus,
  Minus,
  ShieldCheck,
  Users,
  UserRoundCheck,
  ListChecks,
  Heart,
  CheckCheck,
  MapPinned,
} from 'lucide-react'
import {
  act,
  clock,
  openCase,
  ordinary,
  replacements,
  start,
  names,
  scenes,
  roles,
  person,
  stale,
  incoming,
  gap,
  ref,
  unresolved,
  pending,
  available,
  pickupStop,
  reserved,
  canRecount,
  makePlan,
  type Role,
  type State,
  type Site,
  type Action,
  type Stop,
  type Place,
} from './model'
import { Mark, Blankets, Avatar, Building } from './Art'
import { City } from './City'
import './style.css'
import { createContext, useContext } from 'react'
import { Field, MapPractice } from './Field'
import { usePosition, useTrip, type Trip } from './trip'
import { sites, lengthLabel } from './roads'
import { Live, connected, type Session } from './Live'

const fieldMode =
  connected || new URLSearchParams(location.search).has('haldwani')
const FieldTrip = createContext<Trip | undefined>(undefined)
const profiles: Role[] = ['volunteer', 'asha', 'seva', 'centre', 'dispatch']
const icon = {
  volunteer: Truck,
  asha: House,
  seva: House,
  centre: Warehouse,
  dispatch: ClipboardList,
}
const label = (role: Role) =>
  role === 'asha' || role === 'seva' ? names[role] : roles[role]
const sections = {
  volunteer: 'My trip',
  centre: 'Stock',
  asha: 'Our needs',
  seva: 'Our needs',
  dispatch: 'Dispatch',
}
const directions = {
  asha: 'East gate · Ask for Meera',
  seva: 'Gate 2 · Ask for Arjun',
  centre: 'Loading bay 3 · Ask for Imran',
}
const ordinal = (i: number) => (i + 1).toString()
function Row({
  at,
  n,
  index,
  tail,
  eta,
  focus,
  onStop,
}: {
  at: Place
  n: number
  index: number
  tail: boolean
  eta: string
  focus?: boolean
  onStop?: (p: Place) => void
}) {
  const roadTrip = useContext(FieldTrip)
  const step = roadTrip?.steps.find((x) => x.at === at)
  return (
    <li className={'stop ' + at + (tail ? ' tail' : '')}>
      <span className="number">
        {at === 'centre' ? <Undo2 size={16} /> : ordinal(index)}
      </span>
      <div className="grow">
        <strong>{names[at]}</strong>
        <div className="muted">
          {fieldMode
            ? step?.minutes != null
              ? sites[at].road + ' · ~' + step.minutes + ' min'
              : sites[at].road
            : focus
              ? directions[at]
              : at === 'centre'
                ? 'Return to stock'
                : 'ETA ' +
                  eta +
                  ' · By ' +
                  (at === 'asha' ? '7:30 pm' : '7:15 pm')}
        </div>
      </div>
      {onStop && (
        <button
          aria-label={'Details for ' + names[at]}
          className="rowDetails"
          onClick={() => onStop(at)}
        >
          <ChevronRight size={16} />
        </button>
      )}
      <div className="howmany">
        <b>{n}</b>
        <small>blankets</small>
      </div>
    </li>
  )
}
function Stops({
  route,
  s,
  focus = false,
  onStop,
}: {
  route: Stop[]
  s: State
  focus?: boolean
  onStop?: (p: Place) => void
}) {
  return (
    <ol className="stops">
      {route.map(({ at, n }, i) => (
        <Row
          at={at}
          n={n}
          index={i}
          key={at}
          tail={route.length > i + 1}
          eta={
            at === 'seva'
              ? '7:02 pm'
              : route.some((t) => t.at === 'seva') ||
                  s.received.seva > 0 ||
                  s.cases.some((c) => c.site === 'seva')
                ? '7:21 pm'
                : '7:12 pm'
          }
          focus={i === 0 && focus}
          onStop={onStop}
        />
      ))}
    </ol>
  )
}
function Sheet({
  title,
  exit,
  children,
}: {
  title: string
  exit: () => void
  children: ReactNode
}) {
  const d = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = d.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={d}
      aria-labelledby="dialogTitle"
      onCancel={exit}
      onClick={(e) => {
        if (e.target === d.current) exit()
      }}
    >
      <div className="sheet">
        <div className="line heading">
          <h2 id="dialogTitle">{title}</h2>
          <button className="round" aria-label="Close" onClick={exit}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Stat({ value, text }: { value: number; text: string }) {
  return (
    <div>
      <b>{value}</b>
      <span>{text}</span>
    </div>
  )
}
function Note({
  children,
  warn = false,
  plain = false,
}: {
  children: ReactNode
  warn?: boolean
  plain?: boolean
}) {
  const Icon = warn ? TriangleAlert : plain ? Info : CheckCircle2
  return (
    <div className={'note ' + (warn ? 'warn' : plain ? 'plain' : '')}>
      <Icon size={18} />
      <div>{children}</div>
    </div>
  )
}
function NumForm({
  text,
  max,
  min = 0,
  initial,
  mustChange = false,
  onSend,
  submit,
  helper,
}: {
  text: string
  max: number
  min?: number
  mustChange?: boolean
  initial: number | undefined
  onSend: (v: number) => void
  submit: string
  helper: (v: number) => string
}) {
  const [quantity, Q] = useState(initial?.toString() ?? '')
  const exactCount = min === max
  const n = Number(quantity),
    valid = quantity !== '' && Number.isInteger(n) && n >= min && n <= max
  const canSubmit = valid && (!mustChange || n !== initial)
  const change = (delta: number) =>
    Q(String(Math.min(max, Math.max(min, (valid ? n : 0) + delta))))
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (canSubmit) onSend(n)
      }}
    >
      <label htmlFor="count">{text}</label>
      <div className="stepper">
        <button
          type="button"
          aria-label="One fewer"
          onClick={() => change(-1)}
          disabled={exactCount || !valid || n <= min}
        >
          <Minus />
        </button>
        <input
          id="count"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={quantity}
          placeholder="0"
          aria-describedby="quantityHint"
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            if (/^\d{0,3}$/.test(e.target.value)) Q(e.target.value)
          }}
        />
        <button
          type="button"
          aria-label="One more"
          disabled={exactCount || n >= max}
          onClick={() => change(1)}
        >
          <Plus />
        </button>
      </div>
      <p id="quantityHint" aria-live="polite">
        {valid
          ? helper(n)
          : exactCount
            ? quantity === ''
              ? 'Enter your physical count.'
              : 'Counts differ. Keep the blankets separate and contact dispatch.'
            : 'Enter a whole number from ' + min + ' to ' + max + '.'}
      </p>
      <button type="submit" className="primary" disabled={!canSubmit}>
        {submit}
        {valid ? ' · ' + n : ''} <Check size={18} />
      </button>
    </form>
  )
}
const initial = start('offer')
type Modal =
  | 'roles'
  | 'scenes'
  | 'accept'
  | 'decline'
  | 'help'
  | 'report'
  | 'receive'
  | 'phone'
  | 'pickup'
  | 'cancelPickup'
  | 'count'
  | 'return'
  | 'close'
  | 'handoff'
  | 'claim'
  | 'propose'
  | 'details'
  | 'resolution'
  | 'locate'
  | 'recover'
  | 'recheck'
  | 'escalate'
  | null
function App({ live }: { live?: Session }) {
  const [s, setS] = useState(live?.state ?? initial.s),
    [role, setRole] = useState<Role>(live?.me.role ?? initial.role),
    [history, H] = useState(false),
    [original, O] = useState(false)
  const [modal, M] = useState<Modal>(null),
    [caseId, C] = useState(''),
    [disconnected, F] = useState(false),
    [msg, T] = useState(''),
    [parked, P] = useState(false)
  const driver = live?.driver || 'Riya'
  const offline = live ? live.busy || live.blocked : disconnected
  const [spot, setSpot] = useState<Place>('asha')
  const [explore, setExplore] = useState(false)
  const [mapOff, hideMap] = useState(false)
  const popup = (w: Modal) => {
    P(false)
    M(w)
  }
  const side = useRef<HTMLDivElement>(null)
  const resetPosition = () => {
    if (side.current) side.current.scrollTop = 0
    window.scrollTo(0, 0)
  }
  useEffect(resetPosition, [role, history, s.stage])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => T(''), 3300)
    return () => clearTimeout(t)
  }, [msg])
  const switchTo = (r: Role) => {
    setRole(r)
    T('')
    M(null)
    O(false)
    H(false)
  }
  function load(id: string) {
    const next = start(id)
    C('')
    setS(next.s)
    F(false)
    hideMap(false)
    switchTo(next.role)
    T('')
    resetPosition()
  }
  function run(a: Action, n = 0, k = '') {
    if (offline) {
      M(null)
      T('Offline · No changes saved')
      return
    }
    if (live) {
      M(null)
      live.submit(a, n, k)
      return
    }
    const next = act(s, a, n, k)
    setS(next)
    M(null)
    O(false)
    H(false)
    T(next === s ? 'This changed. Check the latest plan.' : next.events[0].what)
  }
  const bad = stale(s),
    stage = s.stage,
    offer = stage === 'offer',
    waiting = stage === 'receipt',
    finished = stage === 'finished',
    driving = stage === 'driving',
    changed = stage === 'changed'
  const site: Site = role === 'seva' ? 'seva' : 'asha',
    t = s.route[0],
    q = unresolved(s)
  const pickup = pickupStop(s),
    noPickup = stage === 'open' && !pickup.n
  const plan = makePlan(s),
    prev: Stop[] = s.previousRoute?.length
      ? s.previousRoute
      : [{ at: 'asha', n: s.held }],
    inc = incoming(s, site)
  const open = s.cases
    .filter(openCase)
    .sort(
      (a, b) =>
        Number(b.status === 'escalated') - Number(a.status === 'escalated') ||
        a.due - b.due,
    )
  const active = open.find((c) => c.id === caseId) ?? open[0]
  const hand = s.cases.find((c) => c.id === caseId)
  const extra =
    offer &&
    s.route.some((x) => x.at === 'seva') &&
    s.route.some((x) => x.at === 'asha')
  const reroute = stage === 'changed' || bad
  const isReturn = driving && t?.at === 'centre'
  const shownRoute = bad
    ? makePlan(s, false)
    : offer && original
      ? prev
      : s.route
  const mapRoute =
    stage === 'open' ? [pickup] : changed ? makePlan(s, false) : shownRoute
  const fieldOn =
    fieldMode &&
    !noPickup &&
    role === 'volunteer' &&
    !finished &&
    !waiting &&
    !history &&
    !bad &&
    !changed &&
    stage !== 'lost' &&
    !mapOff
  const geo = usePosition(fieldOn)
  const trip = useTrip(fieldOn, s, mapRoute, geo.fix?.point)
  function showStop(p: Place) {
    setSpot(p)
    popup('details')
  }
  function button(
    txt: string,
    doIt: () => void,
    kind = 'primary',
    I = ArrowRight,
    write = true,
  ) {
    return (
      <button className={kind} onClick={doIt} disabled={write && offline}>
        {txt}
        {I && <I size={18} strokeWidth={2.25} />}
      </button>
    )
  }
  const nextRole = (r: Role, txt?: string) =>
    live ? null : (
      <button className="switchline" onClick={() => switchTo(r)}>
        <ArrowLeftRight size={16} />
        {txt || 'View as ' + label(r)}
        <ChevronRight size={16} />
      </button>
    )
  const help = (
    <button className="help" onClick={() => popup('help')}>
      <Headset size={17} />
      Get help
    </button>
  )
  const receiptBtn = button(
    'Count & confirm',
    () => popup('receive'),
    'primary',
    ListChecks,
  )
  function hero(kicker: string, title: string, body: ReactNode, art = false) {
    const building = role === 'asha' || role === 'seva' || role === 'centre'
    const I = building
      ? icon[role]
      : offer && !bad && role === 'volunteer'
        ? Split
        : role === 'dispatch'
          ? ClipboardList
          : Package
    return (
      <div
        className={
          'hero' +
          (art ? ' art' : '') +
          (building ? ' locationHero ' + role : '')
        }
      >
        <div className="kicker">
          <I size={16} /> {kicker}
        </div>
        <h1>{title}</h1>
        <p>{body}</p>
        {art && <Blankets />}
        {building && <Building centre={role === 'centre'} />}
      </div>
    )
  }
  function volunteer() {
    let content: ReactNode, buttons: ReactNode
    if (offer && !bad) {
      const b = s.route.find((x) => x.at === 'seva')?.n || 0,
        ret = s.route.find((x) => x.at === 'centre')?.n
      content = (
        <>
          {hero(
            'Route update',
            original
              ? 'Your original trip'
              : extra
                ? 'Add a stop?'
                : 'Review the route',
            original ? (
              <>
                This was the previous route. Review the new counts before
                unloading.
              </>
            ) : (
              <>
                {s.route
                  .filter((x) => x.at !== 'centre')
                  .map((x) => (
                    <span key={x.at}>
                      Take <b>{x.n}</b> to {names[x.at]}.{' '}
                    </span>
                  ))}
                {ret
                  ? 'Return ' + ret + ' to Udaan.'
                  : 'Confirm the revised stops when parked.'}
              </>
            ),
            true,
          )}
          <div className="triplist">
            <div className="line">
              <h2>{original ? 'Original route' : 'Proposed route'}</h2>
              {!original && extra && (
                <span className="time">
                  <Clock3 size={15} />
                  {fieldMode
                    ? trip?.extra != null
                      ? '~' + trip.extra + ' min extra'
                      : 'New stop'
                    : '9 min extra'}
                </span>
              )}
            </div>
            <Stops route={shownRoute} s={s} onStop={showStop} />
            {original ? (
              <Note warn>
                This plan has changed. Check the proposed quantities first.
              </Note>
            ) : ret ? (
              <Note warn>
                Return {ret} to Udaan. Keep them with you until counted.
              </Note>
            ) : (
              <div className="good">
                <CheckCircle2 size={18} />{' '}
                {fieldMode
                  ? extra
                    ? 'Includes 3 minutes for the Seva handover.'
                    : 'Confirm the stop before you leave.'
                  : extra
                    ? 'Both stops fit before closing.'
                    : 'All stops are within receiving hours.'}
              </div>
            )}
          </div>
        </>
      )
      buttons = original ? (
        button(
          'See proposed route',
          () => O(false),
          'primary',
          ArrowRight,
          false,
        )
      ) : (
        <>
          <div className="decision">
            <button
              className="secondary"
              disabled={offline}
              onClick={() => popup('decline')}
            >
              Decline
            </button>
            {button('Accept route', () => popup('accept'), 'primary', Check)}
          </div>
        </>
      )
    } else if (noPickup) {
      content = hero(
        'Udaan Centre',
        'No pickup needed',
        'Both shelters are covered. Keep the blankets at Udaan until a shelter updates its count.',
        true,
      )
      buttons = nextRole('asha', 'Update need as Asha')
    } else if (stage === 'open' || stage === 'claimed' || stage === 'lost') {
      const open = stage === 'open',
        lost = stage === 'lost'
      content = (
        <>
          {hero(
            'Bundle KW-104',
            open
              ? pickup.n + ' blankets'
              : lost
                ? 'Pickup taken'
                : 'Pickup reserved',
            open
              ? 'Collect from Udaan and deliver to ' + names[pickup.at] + '.'
              : lost
                ? (live?.driver || 'Rahul') + ' claimed this bundle first.'
                : 'Show KW-104 at Udaan and count the blankets together.',
            true,
          )}
          <div className="triplist">
            <h2>
              {lost
                ? 'Assigned to ' + (live?.driver || 'Rahul')
                : 'Pickup & delivery'}
            </h2>
            <div className="pick">
              <Warehouse size={22} />
              <div>
                <b>Udaan Centre</b>
                <p>
                  {fieldMode
                    ? 'Rampur Road · Imran'
                    : 'Loading bay 3 · Ask for Imran'}
                </p>
              </div>
            </div>
            <Stops route={open ? [pickup] : s.route} s={s} />
          </div>
          {!lost && (
            <Note plain>
              {open ? (
                'One bundle · Capacity for ' + pickup.n + ' required.'
              ) : (
                <>
                  Wait for <b>Udaan Centre</b> to release the blankets. Imran or
                  an approved centre operator selects <b>Confirm pickup</b> and
                  enters the count.{' '}
                  {pickup.at !== 'centre' && s.ready?.[pickup.at] === pickup.n
                    ? names[pickup.at] +
                      ' is ready to receive ' +
                      pickup.n +
                      '.'
                    : 'The shelter confirms receipt later.'}
                </>
              )}
            </Note>
          )}
        </>
      )
      buttons = open ? (
        <>
          {button('Claim this pickup', () => popup('claim'))}
          {!live && (
            <button
              className="switchline"
              disabled={offline}
              onClick={() => run('lose')}
            >
              Demo · Rahul claims first
            </button>
          )}
        </>
      ) : lost ? (
        live ? (
          <Note plain>You’re still available for another pickup.</Note>
        ) : (
          button(
            'Restart pickup demo',
            () => load('claim'),
            'secondary',
            RotateCcw,
            false,
          )
        )
      ) : (
        <>
          {nextRole('centre', 'Confirm as the centre')}
          {button(
            'Cancel pickup',
            () => popup('cancelPickup'),
            'secondary',
            Undo2,
          )}
        </>
      )
    } else if (bad || changed) {
      content = (
        <>
          {hero(
            'Plan on hold',
            bad ? 'Offer expired' : 'The count changed',
            <>
              Keep all <b>{s.held} blankets</b> with you. Wait for an updated
              plan before unloading.
            </>,
            true,
          )}
          <Note warn>
            {bad
              ? 'Seva’s incoming count changed. The previous offer can’t be accepted.'
              : 'Asha needs ' +
                s.demand.asha +
                ' and Seva needs ' +
                s.demand.seva +
                '. Wait for the coordinator to send a revised route.'}
          </Note>
        </>
      )
      buttons = nextRole('dispatch', 'Review as coordinator')
    } else if (finished) {
      content = (
        <>
          {hero(
            'Trip KW-104',
            q ? 'Count under review' : 'Deliveries complete',
            q
              ? open.some((c) => c.status === 'located')
                ? 'Return the recovered blankets to Udaan for a count.'
                : 'Keep your phone nearby. Dispatch will follow up on the difference.'
              : s.released < 30
                ? 'Your trip is complete. ' +
                  (30 - s.released) +
                  ' stayed at Udaan.'
                : `Every blanket has a confirmed destination. Thank you, ${driver}.`,
            true,
          )}
          {balance()}
        </>
      )
      buttons = q
        ? nextRole('dispatch', 'Open coordinator review')
        : button('See trip history', () => H(true), 'primary', History, false)
    } else {
      content = (
        <>
          {hero(
            waiting
              ? 'Awaiting receipt'
              : isReturn
                ? 'Return to centre'
                : 'Next stop',
            names[t.at],
            waiting ? (
              <>
                {ref(s)} · You reported <b>{t.n} blankets</b>. Wait for the
                receiver to count them.
              </>
            ) : (
              <>
                {isReturn ? 'Return' : 'Hand over'} <b>{t.n} blankets</b>.{' '}
                {directions[t.at]}.
              </>
            ),
            false,
          )}
          <div className="triplist">
            <div className="line">
              <h2>Your route</h2>
              <span className="time">
                {s.held} {waiting ? 'in your care' : 'on board'}
              </span>
            </div>
            <Stops route={s.route} s={s} onStop={showStop} />
          </div>
          {!waiting && t.at !== 'centre' && s.ready?.[t.at] === t.n && (
            <Note>
              {names[t.at]} is ready for {t.n}. Confirm the handover on arrival.
            </Note>
          )}
          {q > 0 && <Note warn>{q} from the previous stop under review.</Note>}
          {waiting ? (
            <Note plain>Stay at this stop until the count is confirmed.</Note>
          ) : (
            <Note plain>
              {isReturn
                ? 'Stock only changes once Udaan counts the return.'
                : 'Check the shelter name and count together before handing over.'}
            </Note>
          )}
        </>
      )
      buttons = isReturn ? (
        nextRole('centre', 'Count return as centre')
      ) : waiting ? (
        nextRole(t.at, 'Confirm as ' + names[t.at])
      ) : (
        <>
          {button(
            'Report handover',
            () => popup('report'),
            'primary',
            PackageOpen,
          )}
          {s.attempt === 0 &&
            s.route.length === 1 &&
            t.at === 'asha' &&
            nextRole('asha', 'Update need as Asha')}
        </>
      )
    }
    return (
      <>
        {content}
        {stage === 'claimed' &&
          t?.at !== 'centre' &&
          t &&
          s.ready?.[t.at] === t.n && (
            <Note>
              {names[t.at]} is ready for {t.n}. Stock release is still required.
            </Note>
          )}
        {foot(buttons)}
      </>
    )
  }
  function foot(content: ReactNode) {
    return (
      <footer>
        <div className="footinfo">
          {offer && !bad && role === 'volunteer' ? (
            <span>
              <ShieldCheck size={16} />
              Review when safely parked
            </span>
          ) : (
            <span>
              <Package size={16} />
              KW-104
            </span>
          )}
          {help}
        </div>
        {content}
      </footer>
    )
  }
  function ledger() {
    const parts = [
      ['Available', available(s), '#21825a'],
      ['Reserved', reserved(s), '#c06b23'],
      [waiting ? 'Awaiting count' : `With ${driver}`, s.held, '#6243c8'],
      ['Received', s.received.seva + s.received.asha, '#347298'],
      ['In review', q, '#be3d24'],
    ] as const
    return (
      <section className="ledger">
        <div className="line">
          <b>Bundle KW-104</b>
          <strong>30 blankets</strong>
        </div>
        <div className="bar" aria-hidden="true">
          {parts.map(([k, v, bg]) =>
            v ? (
              <span key={k} style={{ backgroundColor: bg, flex: v }} />
            ) : null,
          )}
        </div>
        <div className="legend">
          {parts.map(([k, v, bg]) =>
            v ? (
              <span key={k}>
                <i style={{ backgroundColor: bg }} />
                {k} <b>{v}</b>
              </span>
            ) : null,
          )}
        </div>
      </section>
    )
  }
  function balance() {
    return (
      <div className="box">
        <div className="line">
          <h2>Where the blankets are</h2>
          <b>
            {s.received.seva + s.received.asha + 30 - s.released + s.returned}/
            {30} verified
          </b>
        </div>
        {(
          [
            ['Received by shelters', s.received.seva + s.received.asha],
            ['Stayed at Udaan', 30 - s.released],
            ['Counted back at Udaan', s.returned],
            [`With ${driver}`, s.held],
            ['In review', q],
          ] as const
        )
          .filter(([, n]) => n > 0)
          .map(([label, n]) => (
            <div className="balanceRow" key={label}>
              <span>{label}</span>
              <b>{n}</b>
            </div>
          ))}
        {s.cases.filter(openCase).map((c) => (
          <p key={c.id}>
            {names[c.site]} · {c.qty} under review with {c.owner}.
          </p>
        ))}
      </div>
    )
  }
  function shelter() {
    const owes = waiting && site === t.at
    const canEdit = canRecount(s, site)
    const amount = s.route.find((x) => x.at === site)?.n || 0
    const canReady = amount > 0 && (driving || stage === 'claimed')
    const ready = s.ready?.[site] === amount
    const gapCount = gap(s, site)
    return (
      <>
        {hero(
          'Shelter · ' + (live?.me.name ?? person[site]),
          names[site],
          owes
            ? 'Count the blankets before confirming.'
            : 'How many blankets are you short right now? Don’t subtract deliveries on the way.',
        )}
        <div className="box">
          <div className="line">
            <h2>Blankets</h2>
          </div>
          <div className="stats">
            <Stat value={s.demand[site]} text="Needed now" />
            <Stat
              value={inc}
              text={
                owes
                  ? 'To confirm'
                  : stage === 'claimed'
                    ? 'Reserved'
                    : reroute
                      ? 'On hold'
                      : 'Coming'
              }
            />
            <Stat value={gapCount} text="To arrange" />
          </div>
          {pending(s, site) > 0 && (
            <p>
              {pending(s, site)} held for review. Dispatch must close the old
              promise before a replacement.
            </p>
          )}
          {s.received[site] > 0 && (
            <p className="muted">{s.received[site]} received from KW-104</p>
          )}
        </div>
        {owes ? (
          <Note plain>
            <b>
              {driver} reported {t.n} · {ref(s)}
            </b>
            <br />
            Confirm only what you received.
          </Note>
        ) : reroute ? (
          <Note warn>
            Dispatch is reviewing the latest counts. No new stop is confirmed
            yet.
          </Note>
        ) : offer ? (
          <Note plain>
            {driver} is reviewing the route. Only previously agreed quantities
            count as incoming.
          </Note>
        ) : canReady ? (
          <Note plain>
            {stage === 'claimed' ? (
              <>
                Udaan Centre must release <b>{amount}</b> to {driver} first.
              </>
            ) : (
              <>
                {driver} is bringing <b>{amount}</b> here.
              </>
            )}{' '}
            {ready ? 'You marked the shelter ready. ' : ''}Count &amp; confirm
            appears after {driver} reports the handover.
          </Note>
        ) : gapCount > 0 ? (
          <Note warn>
            {gapCount} {gapCount === 1 ? 'blanket needs' : 'blankets need'} a
            volunteer.
          </Note>
        ) : pending(s, site) ? (
          <Note plain>Waiting for dispatch to review the count.</Note>
        ) : (
          <Note>
            {s.demand[site]
              ? 'Enough blankets are on the way.'
              : 'No more blankets needed.'}
          </Note>
        )}
        {foot(
          owes ? (
            receiptBtn
          ) : (
            <>
              {canEdit && button('Update need', () => popup('count'))}
              {canReady &&
                !ready &&
                button(
                  'Ready to receive ' + amount,
                  () => run(site === 'asha' ? 'readyAsha' : 'readySeva'),
                  'secondary',
                  Check,
                )}
              {reroute || open.length
                ? nextRole('dispatch')
                : nextRole('volunteer')}
            </>
          ),
        )}
      </>
    )
  }
  function centre() {
    const ready = stage === 'claimed'
    const toCount =
      open.find((c) => c.id === caseId && c.status === 'located') ||
      open.find((c) => c.status === 'located')
    return (
      <>
        {hero(
          'Collection centre · ' + (live?.me.name ?? 'Imran'),
          'Udaan Centre',
          isReturn
            ? `Count the blankets ${driver} has brought back.`
            : ready
              ? 'Match the name and label before releasing stock.'
              : 'Reserved blankets stay on the shelf until pickup.',
        )}
        <div className="box">
          <h2>Blankets</h2>
          <div className="stats">
            <Stat value={30 - s.released + s.returned} text="On shelf" />
            <Stat value={reserved(s)} text="Reserved" />
            <Stat value={available(s)} text="Available" />
          </div>
        </div>
        <div className="pick">
          <Layers />
          <div>
            <strong>
              KW-104 · {isReturn ? t.n : ready ? reserved(s) : s.released || 30}{' '}
              blankets
            </strong>
            <p>
              {isReturn
                ? `Return from ${driver}`
                : ready
                  ? `Reserved for ${driver}`
                  : stage === 'lost'
                    ? 'Reserved for Rahul'
                    : stage === 'open'
                      ? noPickup
                        ? 'No open need'
                        : pickup.n + ' ready for ' + names[pickup.at]
                      : s.released +
                        ` released to ${driver} · ` +
                        s.returned +
                        ' back'}
            </p>
          </div>
        </div>
        {q > 0 && (
          <Note warn>
            {q} unverified. They have not returned to available stock.
          </Note>
        )}
        {foot(
          toCount
            ? button('Count recovered blankets', () => {
                C(toCount.id)
                popup('recover')
              })
            : isReturn
              ? button('Count returned blankets', () => popup('return'))
              : ready
                ? button('Confirm pickup', () => popup('pickup'))
                : open.length
                  ? nextRole('dispatch')
                  : nextRole('volunteer'),
        )}
      </>
    )
  }
  function caseView() {
    const c = active
    const diff = c.due - s.events[0].minute
    const title =
      c.status === 'located'
        ? `Found with ${driver}`
        : c.status === 'returned'
          ? 'Back at Udaan'
          : c.qty + ' missing'
    const info =
      c.status === 'located'
        ? 'Keep these blankets separate until Udaan counts them back in.'
        : c.status === 'returned'
          ? 'The centre counted them back in. Check if the shelter still needs a delivery.'
          : c.status === 'escalated'
            ? `Urgent follow-up. Call ${driver} and the shelter to check the count.`
            : `Call ${driver} to check the vehicle before arranging a replacement.`
    return (
      <>
        <div className="reviewHead">
          <div className="kicker">
            <ClipboardList size={16} />
            Coordinator · Neha
          </div>
          <h1>Delivery review</h1>
          <button
            className="trail"
            onClick={() => H(true)}
            aria-label="See bundle history"
          >
            <span>{s.received.seva + s.received.asha} of 30 received</span>
            <span>·</span>
            <span>
              {open.length} open {open.length === 1 ? 'case' : 'cases'}
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
        {s.help && (
          <Note warn>
            {driver} requested a call. Contact the driver before changing the
            plan.
          </Note>
        )}
        {open.length > 1 && (
          <div className="caseTabs" role="group" aria-label="Choose a case">
            {open.map((k) => (
              <button
                key={k.id}
                aria-pressed={k.id === c.id}
                onClick={() => {
                  C(k.id)
                  T('')
                }}
              >
                {names[k.site].split(' ')[0]} <span>{k.qty}</span>
              </button>
            ))}
          </div>
        )}
        <section
          className="focusCard"
          key={c.id}
          aria-label={'Review ' + names[c.site]}
        >
          <div className="line">
            <span className="tinyID">
              {c.id} · {c.owner}
            </span>
            <span className="flag">
              <Clock3 size={14} />
              {diff > 0
                ? 'Due in ' + diff + ' min'
                : diff === 0
                  ? 'Due now'
                  : -diff + ' min late'}{' '}
              · {clock(c.due)}
            </span>
          </div>
          <h2>{names[c.site]}</h2>
          <div className="countLine">
            <span>
              {s.received[c.site]} of {s.received[c.site] + c.qty} received
            </span>
            <b>{title}</b>
          </div>
          <div className="track" aria-hidden="true">
            <div
              style={{
                width:
                  (100 * s.received[c.site]) / (s.received[c.site] + c.qty) +
                  '%',
              }}
            />
          </div>
          <p className="instruction">{info}</p>
          {ordinary(s, c.site) > 0 && (
            <p>{ordinary(s, c.site)} more to arrange separately.</p>
          )}
          {c.released && (
            <Note>
              {c.status === 'located'
                ? 'Replacement allowed. Awaiting return.'
                : 'Replacement allowed. Search still open.'}
            </Note>
          )}
          <details className="evidence">
            <summary>Handover details</summary>
            <p>
              {c.ref} · {names[c.site]} counted {s.received[c.site]}. Last
              confirmed holder of the missing blankets was {driver}.
            </p>
            <p>
              Shortage {s.demand[c.site]} · To arrange {ordinary(s, c.site)} ·
              Replacements authorized {replacements(s, c.site)}
            </p>
          </details>
        </section>
        <div className="caseActions">
          {!c.released &&
            button('Review replacement', () => {
              C(c.id)
              popup('close')
            })}
          {c.status === 'located'
            ? nextRole('centre', 'Count return as centre')
            : c.status !== 'returned' &&
              button(
                'Resolve discrepancy',
                () => {
                  C(c.id)
                  popup('resolution')
                },
                c.released ? 'primary' : 'secondary',
                ListChecks,
              )}
          {c.owner === 'Neha' && (
            <button
              className="switchline"
              disabled={offline}
              onClick={() => {
                C(c.id)
                popup('handoff')
              }}
            >
              Hand off to Dev <ArrowRight size={16} />
            </button>
          )}
        </div>
      </>
    )
  }
  function dispatch() {
    if (active && !waiting && !reroute) return caseView()

    return (
      <>
        {hero(
          'Coordinator · Neha',
          reroute
            ? 'Review the route'
            : q
              ? 'Delivery review'
              : waiting
                ? 'Confirm by phone'
                : 'Trip overview',
          s.help
            ? `${driver} has requested a call. Contact her before changing the plan.`
            : reroute
              ? 'Protect accepted quantities and check the latest counts before sending.'
              : q
                ? 'Allow a replacement only after the shelter confirms a fresh count.'
                : 'KW-104 · Check the latest counts before acting.',
        )}
        {reroute && (
          <>
            <div className="box">
              <div className="line">
                <h2>New proposal</h2>
                <span className="time">
                  {s.held} with {driver}
                </span>
              </div>
              <Stops route={plan} s={s} />
            </div>
            {bad && (
              <Note warn>
                Previous offer expired. Seva needs {s.demand.seva}, with{' '}
                {s.other} already coming.
              </Note>
            )}
            {bad && (
              <button
                className="switchline"
                disabled={offline}
                onClick={() => run(s.other ? 'cancelOther' : 'reserve')}
              >
                {s.other
                  ? 'Demo · Other driver cancels'
                  : 'Demo · Reserve 15 again'}
              </button>
            )}
          </>
        )}
        {waiting && (
          <Note plain>
            {ref(s)} · Call the caretaker at {names[t.at]} and verify the count.
            The same receipt is used in both views.
          </Note>
        )}
        {!reroute &&
          !q &&
          !waiting &&
          (finished ? (
            balance()
          ) : (
            <div className="box">
              <h2>{offer ? `Awaiting ${driver}` : 'Current plan'}</h2>
              {s.route.length ? (
                <Stops route={s.route} s={s} />
              ) : (
                <p>Waiting for a driver to claim KW-104.</p>
              )}
            </div>
          ))}
        {foot(
          reroute
            ? button(`Send route to ${driver}`, () => popup('propose'))
            : waiting
              ? button(
                  'Record verified call',
                  () => popup('phone'),
                  'primary',
                  Phone,
                )
              : live && finished && !open.length
                ? button('Start next practice delivery', () => {
                    if (
                      window.confirm(
                        'Archive this completed practice delivery and start a new round for everyone?',
                      )
                    )
                      live.submit('again', 0, '')
                  })
                : nextRole('volunteer'),
        )}
      </>
    )
  }
  function journal() {
    return (
      <>
        <div className="hero">
          <div className="kicker">
            <History size={16} />
            KW-104
          </div>
          <h1>Trip activity</h1>
          <p>Latest updates first · {live ? 'India time' : 'Demo times'}</p>
        </div>
        <ol className="journal">
          {s.events.map((e, i) => (
            <li key={i}>
              <b>{e.who}</b>{' '}
              <time>
                {live
                  ? 'at' in e && typeof e.at === 'string'
                    ? new Date(e.at).toLocaleTimeString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                      })
                    : 'Setup'
                  : clock(e.minute)}
              </time>
              <p>{e.what}</p>
            </li>
          ))}
        </ol>
        {foot(
          button(
            'Back to ' + sections[role].toLowerCase(),
            () => H(false),
            'secondary',
            ArrowLeft,
            false,
          ),
        )}
      </>
    )
  }
  function dialog() {
    const shell = (title: string, kids: ReactNode) => (
      <Sheet key={modal} title={title} exit={() => M(null)}>
        {kids}
      </Sheet>
    )
    if (modal === 'details') {
      const leg = mapRoute.find((k) => k.at === spot)
      const isPickup = spot === 'centre' && !s.released
      const estimate = trip?.steps.find((x) => x.at === spot)
      const minutes =
        spot === 'seva'
          ? 422
          : mapRoute.some((x) => x.at === 'seva') ||
              s.received.seva > 0 ||
              s.cases.some((c) => c.site === 'seva')
            ? 441
            : 432
      const end = spot === 'seva' ? 435 : 450
      return shell(
        names[spot],
        <>
          <div className="stopInfo">
            <span className="kicker">
              {isPickup
                ? 'Pickup'
                : original
                  ? 'Old plan'
                  : offer
                    ? 'Proposed stop'
                    : spot === 'centre'
                      ? 'Return'
                      : 'Delivery'}
            </span>
            <h2>{isPickup ? pickup.n : leg?.n} blankets</h2>
            <p>
              {fieldMode
                ? sites[spot].road + ' · Practice site'
                : directions[spot]}
            </p>
          </div>
          {original ? (
            <Note warn>This route has changed. Wait for an approved plan.</Note>
          ) : fieldMode ? (
            <>
              {estimate?.leg && (
                <div className="timePair">
                  <span>Estimated leg distance</span>
                  <b>{lengthLabel(estimate.leg.metres)}</b>
                </div>
              )}
              {estimate?.minutes != null && (
                <div className="timePair">
                  <span>Estimated arrival</span>
                  <b>In ~{estimate.minutes} min</b>
                </div>
              )}
              <Note plain>
                {directions[spot]}. Fictional stop. No real drop-off.
              </Note>
            </>
          ) : spot !== 'centre' ? (
            <>
              <div className="timePair">
                <span>Expected arrival</span>
                <b>{clock(minutes)}</b>
              </div>
              <div className="timePair">
                <span>Receiving ends</span>
                <b>{clock(end)}</b>
              </div>
              <Note>Arrive {end - minutes} minutes before closing.</Note>
            </>
          ) : (
            <Note plain>
              Count together with the centre operator before you leave.
            </Note>
          )}
          {button(
            'Back to route',
            () => M(null),
            'secondary',
            ArrowLeft,
            false,
          )}
        </>,
      )
    }
    if (modal === 'resolution' && hand) {
      return shell(
        'Where are the ' + hand.qty + ' blankets?',
        <>
          <p>
            {hand.id} · {names[hand.site]} · {hand.ref}
          </p>
          {button(
            `Found with ${driver}`,
            () => popup('locate'),
            'secondary',
            Truck,
          )}
          {!hand.released &&
            button(
              'Shelter confirms receipt',
              () => popup('recheck'),
              'secondary',
              House,
            )}
          {hand.status !== 'escalated' &&
            button(
              'Escalate for review',
              () => popup('escalate'),
              'secondary',
              TriangleAlert,
            )}
          {hand.released && (
            <Note plain>
              A replacement was approved. Return any recovered blankets to
              Udaan.
            </Note>
          )}
        </>,
      )
    }
    if (
      hand &&
      (modal === 'locate' || modal === 'recheck' || modal === 'escalate')
    ) {
      const found = modal === 'locate',
        check = modal === 'recheck'
      return shell(
        found
          ? 'Return to Udaan?'
          : check
            ? 'Correct the receipt?'
            : 'Flag for urgent review?',
        <>
          <p>
            {found
              ? `${driver} will keep the blankets separate. Only a count at Udaan can put them back in stock.`
              : check
                ? 'This updates the original handover ' +
                  hand.ref +
                  ' and reduces the outstanding shortage.'
                : hand.owner +
                  ' keeps this case. The quantity stays under review.'}
          </p>
          <label className="tick">
            <input
              type="checkbox"
              checked={parked}
              onChange={(e) => P(e.target.checked)}
            />
            {found
              ? `${driver} confirmed finding all ` + hand.qty + ' blankets.'
              : check
                ? names[hand.site] +
                  ' verified the extra ' +
                  hand.qty +
                  ' from this handover.'
                : 'I could not verify the missing count.'}
          </label>
          <button
            className="primary"
            disabled={!parked || offline}
            onClick={() => run(modal, hand.qty, hand.id)}
          >
            {found
              ? 'Request counted return'
              : check
                ? 'Confirm corrected count'
                : 'Flag as urgent'}
          </button>
        </>,
      )
    }
    if (modal === 'recover' && hand) {
      return shell(
        'Count at Udaan',
        <>
          <p>
            {hand.id} · Expect {hand.qty} from {driver}. If the count differs,
            keep them separate and call dispatch.
          </p>
          <NumForm
            min={hand.qty}
            max={hand.qty}
            initial={undefined}
            text="How many came back?"
            submit="Confirm counted return"
            helper={(v) => v + ' back in stock.'}
            onSend={(v) => run('recover', v, hand.id)}
          />
        </>,
      )
    }
    if (modal === 'roles')
      return shell(
        'Switch demo view',
        <>
          <p>Follow the same bundle through each person’s eyes.</p>
          {profiles.map((r) => {
            const I = icon[r]
            return (
              <button className="choice" key={r} onClick={() => switchTo(r)}>
                <span className="ico">
                  <I />
                </span>
                <div className="grow">
                  <b>{label(r)}</b>
                  <small>
                    {person[r]} ·{' '}
                    {r === 'volunteer'
                      ? 'My trip'
                      : r === 'dispatch'
                        ? 'Route changes & issues'
                        : r === 'centre'
                          ? 'Udaan Centre'
                          : 'Shelter caretaker'}
                  </small>
                </div>
                {role === r ? <Check /> : <ChevronRight />}
              </button>
            )
          })}
        </>,
      )
    if (modal === 'scenes')
      return shell(
        'Try a scenario',
        <>
          <p>
            Local prototype · Fictional sites and times. Choosing a scenario
            resets the demo.
          </p>
          {scenes.map(([id, name, desc], i) => (
            <button className="choice" key={id} onClick={() => load(id)}>
              <span className="ico">{i + 1}</span>
              <div className="grow">
                <b>{name}</b>
                <small>{desc}</small>
              </div>
              <RotateCcw size={17} />
            </button>
          ))}
          <button
            className="choice"
            onClick={() => {
              F(!offline)
              M(null)
            }}
          >
            <WifiOff size={21} />
            <span className="grow">
              {offline ? 'Reconnect' : 'Simulate lost connection'}
            </span>
            <span className={'toggle' + (offline ? ' on' : '')} />
          </button>
          <button
            className="choice"
            onClick={() => {
              hideMap(!mapOff)
              M(null)
            }}
          >
            <MapPinned size={21} />
            <span className="grow">
              {mapOff ? 'Restore map' : 'Simulate map failure'}
            </span>
            <span className={'toggle' + (mapOff ? ' on' : '')} />
          </button>
        </>,
      )
    if (modal === 'help')
      return shell(
        'Get help',
        <>
          <p>
            Stop somewhere safe. Tell the coordinator your location, bundle
            number and how many blankets are with you.
          </p>
          <div className="box">
            <b>KW-104 · {label(role)}</b>
            <p>
              Ask for Neha at dispatch. This demo sends no real calls or
              messages.
            </p>
          </div>
          {role === 'volunteer' &&
          !s.help &&
          !offline &&
          !['open', 'lost', 'finished'].includes(stage) ? (
            button(
              live ? 'Flag for the coordinator' : 'Request a call in demo',
              () => run('help'),
              'primary',
              Headset,
            )
          ) : (
            <Note plain>
              {s.help
                ? 'Call requested in this demo.'
                : 'Use your organisation’s dispatch number if the app is offline.'}
            </Note>
          )}
        </>,
      )
    if (modal === 'cancelPickup' && stage === 'claimed')
      return shell(
        'Cancel before pickup?',
        <>
          <p>
            Cancel only if you have not taken any blankets. This releases the
            reservation for another volunteer.
          </p>
          {button(
            'Release reservation',
            () => run('cancelPickup'),
            'primary',
            Undo2,
          )}
        </>,
      )
    if (modal === 'claim')
      return shell(
        'Reserve KW-104?',
        <>
          <p>
            You’ll collect {pickup.n} blankets from Udaan and take them to{' '}
            {names[pickup.at]}
            {fieldMode ? '' : ' before 7:30 pm'}.
          </p>
          {button('Confirm pickup claim', () => run('claim'), 'primary', Check)}
        </>,
      )
    if (modal === 'accept' || modal === 'decline' || modal === 'propose') {
      const decline = modal === 'decline',
        propose = modal === 'propose',
        choice = decline ? makePlan(s, false) : plan
      return shell(
        propose
          ? 'Send this plan?'
          : decline
            ? 'Decline this plan?'
            : 'Take this route?',
        <>
          <p>
            {propose
              ? `${driver} can review this plan when parked. The new stop stays unconfirmed until accepted.`
              : decline
                ? 'Keep the extra blankets with you. The centre will count them back into stock.'
                : 'Count the blankets at each stop. Wait for confirmation before leaving.'}
          </p>
          <FieldTrip.Provider value={decline ? undefined : trip}>
            <Stops route={choice} s={s} />
          </FieldTrip.Provider>
          {!propose && (
            <label className="tick">
              <input
                type="checkbox"
                checked={parked}
                onChange={(e) => P(e.target.checked)}
              />
              I’m safely parked
            </label>
          )}
          <button
            className="primary"
            disabled={offline || (!propose && !parked)}
            onClick={() =>
              run(propose ? 'propose' : decline ? 'decline' : 'accept')
            }
          >
            {propose
              ? 'Send for approval'
              : decline
                ? 'Decline & plan return'
                : 'Confirm route'}
            <Check size={18} />
          </button>
        </>,
      )
    }
    if (modal === 'report')
      return shell(
        'Report handover?',
        <>
          <p>
            Only continue if you handed <b>{t.n} blankets</b> to the caretaker{' '}
            at {names[t.at]}. They’ll confirm the count separately.
          </p>
          {button(
            'I handed over ' + t.n,
            () => run('report'),
            'primary',
            Check,
          )}
          <button className="switchline" onClick={() => popup('help')}>
            Something went wrong
          </button>
        </>,
      )
    if (modal === 'count')
      return shell(
        'Update ' + names[site] + ' need',
        <NumForm
          mustChange
          initial={s.demand[site]}
          min={site === 'seva' ? s.other : 0}
          max={99}
          text="How many blankets are still missing?"
          submit="Save count"
          helper={(v) => {
            if (v === s.demand[site])
              return 'Enter the new shortage before incoming deliveries.'
            const next = act(s, site === 'asha' ? 'recount' : 'recountSeva', v)
            if (next.stage === 'open' && stage === 'claimed')
              return 'The pickup will be cancelled. Stock stays at Udaan.'
            if (next.stage === 'changed' || next.reviewAfterReceipt)
              return 'Dispatch will review the remaining route before another handover.'
            return (
              incoming(next, site) +
              ' already allocated. ' +
              gap(next, site) +
              ' still to arrange.'
            )
          }}
          onSend={(n) => run(site === 'asha' ? 'recount' : 'recountSeva', n)}
        />,
      )
    if (modal === 'pickup')
      return shell(
        'Release KW-104',
        <>
          <p>
            Check the bundle label and volunteer. {driver} is assigned{' '}
            {pickup.n}
            blankets.
          </p>
          <NumForm
            min={1}
            max={pickup.n}
            initial={undefined}
            text={`How many did ${driver} collect?`}
            submit="Confirm release"
            helper={(v) =>
              30 - v + ' remain on the shelf. ' + v + ` will be with ${driver}.`
            }
            onSend={(n) => run('pickup', n)}
          />
        </>,
      )
    if (modal === 'return')
      return shell(
        'Count the return',
        <>
          <p>
            Expected {t.n}. For a mismatch, keep the return open and contact
            dispatch.
          </p>
          <NumForm
            min={t.n}
            max={t.n}
            initial={undefined}
            text="How many did Udaan count back?"
            submit="Confirm return"
            helper={(v) => v + ' will be available at Udaan.'}
            onSend={(n) => run('return', n)}
          />
        </>,
      )
    if (modal === 'phone' || modal === 'receive')
      return shell(
        'Confirm receipt · ' + ref(s),
        <>
          <p>
            {names[t.at]} · {driver} reported {t.n}.{' '}
            {modal === 'phone'
              ? 'Only submit after speaking with the caretaker at ' +
                names[t.at] +
                '.'
              : 'Count what you received, even if it differs.'}
          </p>
          <NumForm
            max={t.n}
            initial={undefined}
            text={
              modal === 'phone'
                ? 'What count did the caretaker verify?'
                : 'How many did you receive?'
            }
            submit="Confirm receipt"
            helper={(v) =>
              v < t.n
                ? t.n - v + ' will be flagged for the coordinator.'
                : 'The full handover will be confirmed.'
            }
            onSend={(n) => run(modal, n, ref(s))}
          />
        </>,
      )
    if (modal === 'close' && hand)
      return shell(
        'Authorize a replacement?',
        <>
          <p>
            {names[hand.site]} · {hand.id}. This releases the original promise
            for {hand.qty}. The search continues and no stock returns to Udaan.
          </p>
          <label className="tick">
            <input
              type="checkbox"
              checked={parked}
              onChange={(e) => P(e.target.checked)}
            />
            The caretaker at {names[hand.site]} confirmed the handover ended and
            a fresh count still shows {s.demand[hand.site]} missing, including
            these {hand.qty}.
          </label>
          <button
            className="primary"
            disabled={!parked || offline}
            onClick={() => run('close', 0, hand.id)}
          >
            Allow replacement of {hand.qty}
          </button>
        </>,
      )
    if (modal === 'handoff' && hand)
      return shell(
        'Transfer this case?',
        <>
          <p>
            Dev takes responsibility for finding {hand.qty} blankets from{' '}
            {hand.ref}. Review due by {clock(hand.due)}. Other cases stay with
            their current owner.
          </p>
          {button('Assign to Dev', () => run('handoff', 0, hand.id))}
        </>,
      )
    return null
  }
  const map =
    !noPickup &&
    role === 'volunteer' &&
    !finished &&
    !waiting &&
    !history &&
    !bad &&
    !changed &&
    stage !== 'lost'
  const canPreview =
    live && role === 'volunteer' && (stage === 'lost' || finished)
  if (canPreview && explore)
    return <MapPractice exit={() => setExplore(false)} />
  const choices = role === 'dispatch' ? (['asha', 'seva'] as Site[]) : []
  return (
    <FieldTrip.Provider value={trip}>
      <header>
        <div className="brand">
          <Mark />
          KindWays
        </div>
        <nav aria-label="Workspace">
          <button
            aria-current={!history ? 'page' : undefined}
            onClick={() => H(false)}
          >
            <Route />
            {sections[role]}
          </button>
          <button
            aria-current={history ? 'page' : undefined}
            onClick={() => H(!history)}
            aria-label={history ? 'Back to ' + sections[role] : 'Activity'}
          >
            {history ? <ArrowLeft /> : <History />}
            <span>{history ? 'Back' : 'Activity'}</span>
          </button>
        </nav>
        <div className="tools">
          {live ? (
            <>
              <span className="livePerson">
                <b>{live.me.name}</b>
                <small>{label(role)}</small>
              </span>
              <button className="demo" onClick={live.logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                className="demo"
                onClick={() => popup('scenes')}
                aria-label="Demo scenarios"
              >
                <FlaskConical size={16} />
                Demo
                <ChevronDown size={15} />
              </button>
              <button
                className="profile"
                aria-label={
                  'Switch demo view, ' + person[role] + ', ' + label(role)
                }
                onClick={() => popup('roles')}
              >
                <Avatar name={person[role]} />
                <span>
                  <b>{person[role]}</b>
                  <small>{label(role)}</small>
                </span>
                <ChevronDown size={17} />
              </button>
            </>
          )}
        </div>
      </header>
      {live && (
        <div className="practice">
          {canPreview ? (
            <>
              <span>Practice {live.round} · Haldwani</span>
              <button className="tryMap" onClick={() => setExplore(true)}>
                Try the map
              </button>
            </>
          ) : (
            <>
              Practice {live.round} · Haldwani · Fictional stops · Drive
              estimates
            </>
          )}
        </div>
      )}
      {!live && offline && (
        <div className="offline" role="alert">
          <WifiOff size={16} />
          Offline · Changes paused{' '}
          <button onClick={() => F(false)}>Reconnect</button>
        </div>
      )}
      <main
        className={
          (map
            ? 'maplayout'
            : history
              ? 'desk withHistory'
              : 'desk singleTask') + (offline ? ' lost' : '')
        }
      >
        {map &&
          (mapOff ? (
            <section className="noMap">
              <MapPinned />
              <h2>Map unavailable</h2>
              <p>Your stops and counts are still listed.</p>
              <button onClick={() => hideMap(false)}>Try map again</button>
            </section>
          ) : trip ? (
            <Field
              s={s}
              route={mapRoute}
              trip={trip}
              geo={geo}
              preview={offer && !bad}
              original={original}
              onPreview={() => O(!original)}
              onStop={showStop}
            />
          ) : (
            <City
              key={stage}
              s={s}
              route={mapRoute}
              preview={offer && !bad}
              original={original}
              onPreview={() => O(!original)}
              onStop={showStop}
              extra={changed}
            />
          ))}
        <div ref={side} className="panel" key={role + history + stage}>
          {mapOff && map && offer && !bad && (
            <button className="switchline" onClick={() => O(!original)}>
              View {original ? 'proposed' : 'original'} route
            </button>
          )}
          {live?.members && !history && (
            <button className="switchline" onClick={live.members}>
              <Users size={17} />
              Team access
            </button>
          )}
          {history
            ? journal()
            : role === 'volunteer'
              ? volunteer()
              : role === 'centre'
                ? centre()
                : role === 'dispatch'
                  ? dispatch()
                  : shelter()}
        </div>
        {history && (
          <aside>
            <div className="line">
              <h2>Trip summary</h2>
              <Layers size={19} />
            </div>
            {choices.map((k) => (
              <div className="mini" key={k}>
                <b>{names[k]}</b>
                <p>
                  {s.demand[k]} needed · {incoming(s, k)}{' '}
                  {waiting && t.at === k ? 'to confirm' : 'coming'}
                  {pending(s, k) > 0
                    ? ' · ' + pending(s, k) + ' under review'
                    : ''}{' '}
                  ·{' '}
                  <b>
                    {ordinary(s, k)} to arrange
                    {replacements(s, k) > 0
                      ? ' · ' + replacements(s, k) + ' approved for replacement'
                      : ''}
                  </b>
                </p>
              </div>
            ))}
            {ledger()}
            {!live && (
              <button className="switchline" onClick={() => popup('roles')}>
                Switch demo view <ArrowLeftRight size={15} />
              </button>
            )}
          </aside>
        )}
      </main>
      <div className={'toast' + (msg ? ' show' : '')} role="status">
        {msg}
      </div>
      {dialog()}
    </FieldTrip.Provider>
  )
}
import { Playground } from './Playground'
function isTour() {
  const params = new URLSearchParams(location.search)
  if (params.has('code') || params.has('error')) return ''
  return ['#demo', '#try'].includes(location.hash) ? location.hash : ''
}
function Root() {
  const [tour, setTour] = useState(isTour)
  useEffect(() => {
    const sync = () => setTour(isTour())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  function exit() {
    history.replaceState(null, '', location.pathname + location.search)
    setTour('')
    window.scrollTo(0, 0)
  }
  if (tour === '#demo') return <Playground exit={exit} />
  if (tour) return <Tour exit={exit} />
  return connected ? <Live App={App} /> : <App />
}
createRoot(document.getElementById('root')!).render(<Root />)
