import {
  useLayoutEffect,
  useRef,
  useState,
  useMemo,
  type ReactNode,
} from 'react'
import {
  ArrowRight,
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  History,
  Home,
  Layers,
  Menu,
  RotateCcw,
  Undo2,
  Warehouse,
  X,
  Users,
  HandHeart,
  CloudSnow,
  Search,
} from 'lucide-react'
import { Avatar, Mark, Building } from './Art'
import { Field } from './Field'
import { sites, type Point } from './roads'
import { useTrip, usePosition } from './trip'
import {
  makePlan,
  reserved,
  ref,
  canRecount,
  openCase,
  unresolved,
  incoming,
  pending,
  type Action,
  type Site,
  type Stop,
  type Place,
} from './model'
import {
  change,
  who,
  title,
  stops,
  work,
  create,
  claim,
  select,
  count,
  stock,
  free,
  shelf,
  received,
  slot,
  idFor,
  qty,
  scene,
  stories,
  done,
  type Actor,
  type World,
  type Story,
} from './practice'
import './playground.css'

function Sheet({
  heading,
  close,
  children,
}: {
  heading: string
  close: () => void
  children: ReactNode
}) {
  const box = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = box.current!
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node.showModal()
    return () => {
      node.close()
      document.body.style.overflow = before
    }
  }, [])
  return (
    <dialog
      className="pgSheet"
      ref={box}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      aria-labelledby="pgDialogTitle"
      onClick={(e) => {
        if (e.target === box.current) close()
      }}
    >
      <div>
        <div className="pgRow">
          <h2 id="pgDialogTitle">{heading}</h2>
          <button className="pgIcon" aria-label="Close panel" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Count({
  label,
  min = 0,
  max,
  start,
  save,
  text,
  unchanged,
}: {
  label: string
  min?: number
  max: number
  start: number
  save: (n: number) => void
  text: string
  unchanged?: number
}) {
  const [value, set] = useState(String(start))
  const n = Number(value)
  const valid = value !== '' && n >= min && n <= max && Number.isInteger(n)
  return (
    <form
      className="pgForm"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid && n !== unchanged) save(n)
      }}
    >
      <label htmlFor="pgCount">{label}</label>
      <div className="pgNumber">
        <button
          aria-label="One fewer"
          type="button"
          disabled={!valid || n <= min}
          onClick={() => set(String(n - 1))}
        >
          −
        </button>
        <input
          id="pgCount"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => {
            if (/^\d{0,3}$/.test(e.target.value)) set(e.target.value)
          }}
          onFocus={(e) => e.target.select()}
        />
        <button
          aria-label="One more"
          type="button"
          disabled={n >= max}
          onClick={() => set(String(Math.max(min, n + 1)))}
        >
          +
        </button>
      </div>
      {unchanged !== undefined && unchanged > 10 && (
        <button className="pgText" type="button" onClick={() => set('10')}>
          Try a donation · Only 10 needed
        </button>
      )}
      {!valid && (
        <p role="alert">
          Enter a count from {min} to {max}.
        </p>
      )}
      {n === unchanged && valid && (
        <p>Enter a different count to update the request.</p>
      )}
      <button className="primary" disabled={!valid || n === unchanged}>
        {text}
        {valid ? ' · ' + n : ''}
        <Check size={18} />
      </button>
    </form>
  )
}
const scenarios = [Users, HandHeart, CloudSnow, Search, ArrowLeftRight]
const intents = {
  roles: 'Switch role',
  requests: 'Shelter requests',
  stories: 'Try a scenario',
  reset: 'Reset the demo?',
  history: 'Activity',
  stock: 'Add stock',
  need: 'Update need',
  stop: 'Stop details',
  phone: 'Confirm by phone',
  case: 'Review discrepancy',
  cancel: 'Cancel pickup?',
  more: 'Demo tools',
}
type Panel = keyof typeof intents
const choices: Actor[] = ['Riya', 'Rahul', 'Imran', 'Neha', 0, 1, 2, 3, 4]
const prim = (text: string, fn: () => void) => (
  <button className="primary" onClick={fn}>
    {text} <ArrowRight size={18} />
  </button>
)
const sec = (text: string, fn: () => void) => (
  <button className="secondary" onClick={fn}>
    {text}
  </button>
)
const tag = (text: string) => <div className="pgTag">{text}</div>
function Face({ actor }: { actor: Actor }) {
  return (
    <span
      className={'pgFace ' + (typeof actor === 'number' ? 'shelter' : actor)}
    >
      <Avatar name={who(actor)} />
    </span>
  )
}
function RoleLine({
  actor,
  go,
  active = false,
}: {
  actor: Actor
  go: () => void
  active?: boolean
}) {
  return (
    <button className="pgLine" onClick={go}>
      <Face actor={actor} />
      <span>
        <b>{who(actor)}</b>
        <small>{title(actor)}</small>
      </span>
      {active ? <Check size={19} /> : <ChevronRight size={17} />}
    </button>
  )
}

export function Playground({ exit }: { exit: () => void }) {
  const [w, set] = useState(create),
    [actor, as] = useState<Actor>('Riya'),
    [panel, open] = useState<Panel>(),
    [original, compare] = useState(false),
    [editing, edit] = useState(0),
    [incident, pick] = useState(''),
    [pin, inspect] = useState<Place>('centre'),
    [note, tell] = useState(''),
    [demo, tour] = useState<Story>()
  const { s, pair, driver } = w,
    { stage, route } = s
  const first = route[0],
    task = work(w),
    inbox = w.need.filter((n) => n > 0).length,
    finished = done(w)
  const ready = stage === 'open',
    canSelect = ready || finished,
    playing = actor === 'Riya' || actor === 'Rahul'
  const cases = s.cases.filter(openCase),
    selected = cases.find((c) => c.id === incident)
  const siteId = pair.asha,
    hot = stops[siteId],
    size = qty(w)
  const labels = {
    asha: hot.name,
    seva: stops[pair.seva].name,
    centre: 'Udaan Centre',
  }
  const locations = useMemo(() => {
    const place = (id: number) => ({
      point: [...stops[id].point] as Point,
      road: stops[id].road,
    })
    return {
      centre: sites.centre,
      asha: place(pair.asha),
      seva: place(pair.seva),
    }
  }, [pair.asha, pair.seva])
  const preview =
    (stage === 'changed' || stage === 'offer') && !!s.previousRoute?.length
  const planned = stage === 'changed' ? makePlan(s) : route
  const visible: Stop[] =
    preview && original
      ? s.previousRoute!
      : ready
        ? [{ at: 'asha', n: size }]
        : planned
  const geo = usePosition(false)
  const trip = useTrip(visible.length > 0, s, visible, undefined, locations)
  const top = useRef<HTMLHeadingElement>(null)
  const [previous, remember] = useState<{
    world: World
    actor: Actor
    demo?: Story
  }>()
  const [step, jump] = useState(0)
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    if (step) top.current?.focus({ preventScroll: true })
  }, [step])
  function close() {
    open(undefined)
  }
  function show(next: World, role: Actor, message = '') {
    if (next !== w) remember({ world: w, actor, demo })
    close()
    set(next)
    as(role)
    tell(message)
    compare(false)
    jump((k) => k + 1)
  }
  function undo() {
    if (!previous) return
    show(previous.world, previous.actor, 'Last demo action undone.')
    tour(previous.demo)
    remember(undefined)
  }
  function move(next: World, message = '') {
    if (next === w) {
      close()
      tell('That action is no longer available. Check the count and try again.')
      return
    }
    show(next, work(next), message || next.log[0]?.what)
  }
  const go = (a: Action, n = 0, key = '') => move(change(w, a, n, key))
  const switchRole = (a: Actor) => show(w, a)
  const need = (id: number) => {
    edit(id)
    open('need')
  }
  function reset(kind?: Story) {
    const next = kind ? scene(kind) : create()
    tour(kind)
    show(
      next,
      work(next),
      kind
        ? stories.find((t) => t[0] === kind)![2]
        : 'Fresh requests and 60 blankets at Udaan.',
    )
  }
  const next = () => prim('Continue as ' + who(task), () => switchRole(task))
  const into = (id: number) => {
    const picked = select(w, id)
    show(picked, playing ? actor : 'Riya')
    tour(undefined)
  }
  const hand = (id: string) => {
    pick(id)
    open('case')
  }
  const remaining = free(w)
  const held = unresolved(s)
  function pairList(list: Stop[]) {
    return (
      <div className="pgRoute">
        {list.map((item, i) => (
          <div key={item.at}>
            <span>{i + 1}</span>
            <b>{labels[item.at]}</b>
            <strong>{item.n}</strong>
          </div>
        ))}
      </div>
    )
  }
  function pickup() {
    return (
      <>
        <div className="pgHeading">
          <div>
            {tag(hot.priority + ' · ' + idFor(w))}
            <h2>{hot.name}</h2>
            <p>{hot.road}</p>
          </div>
          <Building />
        </div>
        <div className="pgPair">
          <span>
            <b>{w.need[siteId]}</b>requested
          </span>
          <span>
            <b>{remaining}</b>available
          </span>
          <span>
            <b>{size}</b>to collect
          </span>
        </div>
        {size > 0 ? (
          <>
            <p>
              Collect at <b>Udaan Centre</b>. Try both claims to see who gets
              the pickup.
            </p>
            {prim('Claim as ' + who(actor), () =>
              move(claim(w, actor === 'Rahul' ? 'Rahul' : 'Riya')),
            )}
            <button
              className="secondary"
              onClick={() => {
                const d = actor === 'Rahul' ? 'Rahul' : 'Riya'
                move(
                  claim(w, d, true),
                  d +
                    ' reserved ' +
                    size +
                    '. ' +
                    (d === 'Riya' ? 'Rahul' : 'Riya') +
                    ' tried next and was blocked.',
                )
              }}
            >
              <Users size={18} />
              Try both claims
            </button>
          </>
        ) : remaining === 0 ? (
          <>
            <p>
              Udaan has no unreserved blankets. Add a donation as Imran to start
              a pickup.
            </p>
            {prim('Add stock as Imran', () => open('stock'))}
          </>
        ) : (
          <>
            <p>
              This request is covered. Choose another shelter or enter a fresh
              count.
            </p>
            {prim('Request blankets', () => need(siteId))}
          </>
        )}
        <button className="pgText" onClick={() => open('requests')}>
          Browse requests ({inbox}) <ChevronRight size={16} />
        </button>
      </>
    )
  }
  function shelter(id: number) {
    const side = slot(w, id)
    const owes = side && stage === 'receipt' && first.at === side
    const inc = side ? incoming(s, side) : 0
    const booked = side && s.route.find((x) => x.at === side)?.n
    const editingAllowed = !side || canRecount(s, side) || finished
    return (
      <>
        {tag('Shelter · ' + stops[id].road)}
        <h2>{stops[id].name}</h2>
        {owes ? (
          <>
            <p>
              {driver} reported handing over <b>{first.n}</b>. Enter what
              actually arrived. Dispatch reviews any difference.
            </p>
            <Count
              key={ref(s)}
              label="Blankets received"
              max={first.n}
              start={first.n}
              save={(n) => go('receive', n, ref(s))}
              text="Confirm receipt"
            />
          </>
        ) : (
          <>
            <div className="pgPair">
              <span>
                <b>{w.need[id]}</b>still needed
              </span>
              <span>
                <b>{inc}</b>incoming
              </span>
              <span>
                <b>{side ? pending(s, side) : 0}</b>in review
              </span>
            </div>
            {editingAllowed ? (
              <>
                <p>
                  Count the blankets still missing here. A delivery on the road
                  hasn’t arrived yet.
                </p>
                {prim(w.need[id] ? 'Update need' : 'Request blankets', () =>
                  need(id),
                )}
              </>
            ) : (
              <p>Dispatch must resolve the last count first.</p>
            )}
            {side &&
              !!booked &&
              ['driving', 'claimed'].includes(stage) &&
              (s.ready?.[side] === booked ? (
                <p>Marked ready. Confirm receipt after the handover.</p>
              ) : (
                sec('Ready to receive ' + booked, () =>
                  go(side === 'asha' ? 'readyAsha' : 'readySeva'),
                )
              ))}
            {sec('Continue as ' + who(task), () => switchRole(task))}
          </>
        )}
      </>
    )
  }
  function centre() {
    const back = stage === 'driving' && first.at === 'centre'
    const found = cases.find((c) => c.status === 'located')
    return (
      <>
        {tag('Collection centre · Rampur Road')}
        <h2>Udaan Centre</h2>
        <div className="pgPair">
          <span>
            <b>{shelf(w)}</b>on shelf
          </span>
          <span>
            <b>{reserved(s)}</b>reserved
          </span>
          <span>
            <b>{remaining}</b>available
          </span>
        </div>
        {stage === 'claimed' ? (
          <>
            <p>
              Count with <b>{driver}</b> before releasing up to {first.n} for{' '}
              {labels[first.at]}.
            </p>
            <Count
              key={first.n}
              label="Blankets collected"
              min={1}
              max={first.n}
              start={first.n}
              save={(n) => go('pickup', n)}
              text="Confirm pickup"
            />
          </>
        ) : back ? (
          <>
            <p>
              Count all {first.n} returned blankets with {driver} before
              restocking.
            </p>
            {prim('Count back ' + first.n, () => go('return', first.n))}
          </>
        ) : found ? (
          <>
            <p>
              {driver} found {found.qty} from {labels[found.site]}. Check the
              physical return first.
            </p>
            {prim('Count back ' + found.qty, () =>
              go('recover', found.qty, found.id),
            )}
          </>
        ) : (
          <>
            <p>Only a claimed pickup can leave the shelf.</p>
            {next()}
          </>
        )}
        {w.supply < 999 && sec('Add stock', () => open('stock'))}
      </>
    )
  }
  function dispatch() {
    return (
      <>
        {tag('Dispatch · ' + idFor(w))}
        <h2>
          {stage === 'changed'
            ? 'Review the new route'
            : cases.length
              ? 'Delivery review'
              : 'Delivery status'}
        </h2>
        {stage === 'changed' ? (
          <>
            <p>
              {driver} has <b>{s.held}</b> on board. {hot.name} needs{' '}
              {s.demand.asha} and {labels.seva} needs {s.demand.seva}.{' '}
              {planned.some((t) => t.at === 'centre')
                ? 'Return any surplus to Udaan.'
                : 'Check the updated stops before sending.'}
            </p>
            {pairList(planned)}
            {prim('Send route to ' + driver, () => go('propose'))}
          </>
        ) : (
          <>
            {cases.map((c) => (
              <div className="pgCase" key={c.id}>
                <b>
                  {c.id} · {labels[c.site]}
                </b>
                <p>
                  {c.qty}{' '}
                  {c.status === 'located'
                    ? 'found, awaiting a counted return'
                    : c.status === 'returned'
                      ? 'returned to Udaan'
                      : 'under review'}{' '}
                  · {c.owner}
                </p>
                <small>
                  {c.released
                    ? 'Replacement authorized'
                    : 'Replacement on hold'}{' '}
                  · Last held by {driver}
                </small>
                <button className="pgText" onClick={() => hand(c.id)}>
                  Review {c.id} <ChevronRight size={16} />
                </button>
              </div>
            ))}
            {!cases.length && (
              <p>
                {ready
                  ? 'Awaiting a volunteer.'
                  : finished
                    ? 'All counts for this delivery are settled.'
                    : stage === 'receipt'
                      ? 'The receiving shelter needs to count the handover.'
                      : driver + ' has the current assignment.'}
              </p>
            )}
            {stage === 'receipt' &&
              sec('Record phone confirmation', () => open('phone'))}
            {task !== 'Neha' && next()}
          </>
        )}
      </>
    )
  }
  function volunteer() {
    if (ready) return pickup()
    if (actor !== driver)
      return (
        <>
          {tag(idFor(w))}
          <h2>Pickup taken</h2>
          <p>{driver} has this bundle. Your availability hasn’t changed.</p>
          {next()}
        </>
      )
    if (finished)
      return (
        <>
          {tag('Delivery record · ' + idFor(w))}
          <h2>
            {s.released} of {s.released} accounted for
          </h2>
          <p>
            {received(w)} received by shelters · {s.returned} returned to Udaan.
          </p>
          {pairList(
            (['asha', 'seva'] as Site[])
              .map((at) => ({ at, n: s.received[at] }))
              .filter((x) => x.n > 0),
          )}
          {prim(inbox ? 'Choose another request' : 'Open requests', () =>
            open('requests'),
          )}
          {sec('See activity', () => open('history'))}
        </>
      )
    if (stage === 'offer')
      return (
        <>
          {tag('Route offer · ' + s.held + ' on board')}
          <h2>{route.length > 1 ? 'A change of plan' : 'New destination'}</h2>
          {pairList(route)}
          <p>
            {trip?.extra != null && !original
              ? 'About ' + trip.extra + ' extra minutes, including unloading. '
              : ''}
            Review the route while parked. Declining keeps valid commitments and
            returns the rest.
          </p>
          {prim('Accept route', () => go('accept'))}
          {JSON.stringify(makePlan(s, false)) !== JSON.stringify(route) &&
            sec('Decline extra stop', () => go('decline'))}
        </>
      )
    if (stage === 'driving' && first.at !== 'centre')
      return (
        <>
          {tag('Next stop · ' + s.held + ' on board')}
          <h2>{labels[first.at]}</h2>
          <p>
            Hand over <b>{first.n} blankets</b> to{' '}
            {stops[pair[first.at]].contact}.{' '}
            {s.ready?.[first.at] === first.n ? 'The shelter is ready. ' : ''}
            They’ll confirm the actual count.
          </p>
          {route.length > 1 && pairList(route)}
          {prim('Report handover of ' + first.n, () => go('report'))}
          {canRecount(s, first.at) &&
            sec('Change need as ' + stops[pair[first.at]].contact, () =>
              need(pair[first.at as Site]),
            )}
        </>
      )
    return (
      <>
        {tag(idFor(w))}
        <h2>
          {stage === 'claimed'
            ? 'Pickup reserved'
            : stage === 'receipt'
              ? 'Awaiting receipt'
              : stage === 'changed'
                ? 'Route on hold'
                : stage === 'finished'
                  ? 'Count under review'
                  : 'Return to Udaan'}
        </h2>
        <p>
          {stage === 'claimed'
            ? 'Wait for Imran to release the blankets.'
            : stage === 'receipt'
              ? 'Wait for the shelter to count the handover.'
              : stage === 'changed'
                ? 'Hold the load while Neha updates the route.'
                : stage === 'finished'
                  ? 'Stay available for a follow-up.'
                  : 'Imran must count the surplus before restocking.'}
        </p>
        {next()}
        {stage === 'claimed' && sec('Cancel pickup', () => open('cancel'))}
      </>
    )
  }
  const tools = (
    <>
      <button onClick={() => open('requests')}>
        <Home />
        Requests <b>{inbox}</b>
      </button>
      <button onClick={() => open('stories')}>
        <Layers />
        Scenarios
      </button>
      <button onClick={() => open('history')}>
        <History />
        Activity
      </button>
      <button onClick={() => open('reset')}>
        <RotateCcw />
        Reset
      </button>
    </>
  )
  const cap = Math.min(99, 999 - w.supply)
  const booked = slot(w, editing)
  const stopId = pin === 'centre' ? null : pair[pin]
  const previewId = booked && s.route.find((r) => r.at === booked)?.n
  const canEdit = (i: number) => {
    const site = slot(w, i)
    return !site || canRecount(s, site) || finished
  }
  function sheet() {
    if (!panel) return null
    return (
      <Sheet key={panel} heading={intents[panel]} close={close}>
        {panel === 'more' && <div className="pgOptions">{tools}</div>}
        {panel === 'roles' && (
          <>
            <p>
              See the same delivery from another person’s view. Your counts stay
              in place.
            </p>
            {choices.map((a) => (
              <RoleLine
                actor={a}
                active={actor === a}
                key={a}
                go={() => switchRole(a)}
              />
            ))}
          </>
        )}
        {panel === 'stories' && (
          <>
            <p>
              Each scenario starts a fresh practice round and replaces the
              current one.
            </p>
            {stories.map(([k, t, d], i) => {
              const Icon = scenarios[i]
              return (
                <button key={k} className="pgLine" onClick={() => reset(k)}>
                  <i>
                    <Icon size={20} />
                  </i>
                  <span>
                    <b>{t}</b>
                    <small>{d}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              )
            })}
          </>
        )}
        {panel === 'history' && (
          <>
            <p>Latest first · This demo stays in this tab.</p>
            {!w.log.length && (
              <p>
                Imran opened Udaan with 60 blankets. Five shelters requested 100
                in total.
              </p>
            )}
            {w.log.map((item, i) => (
              <div key={i} className="pgLog">
                <b>
                  {item.actor} · KW-{item.batch}
                </b>
                <p>{item.what}</p>
              </div>
            ))}
          </>
        )}
        {panel === 'reset' && (
          <>
            <p>
              Restore the five requests and 60 blankets at Udaan. This clears
              this tab’s practice history.
            </p>
            {prim('Reset demo', () => reset())}
            {sec('Keep playing', close)}
          </>
        )}
        {panel === 'requests' && (
          <>
            <p>
              {canSelect
                ? 'Choose a delivery or edit a request as its caretaker. One pickup can take up to 30 blankets.'
                : 'Finish the assigned pickup before taking another. Caretakers can still update their needs.'}
            </p>
            {stops.map((place, i) => {
              const role = slot(w, i)
              const inc = role ? incoming(s, role) : 0
              return (
                <div className="pgRequest" key={place.name}>
                  <div className="pgRow">
                    <b>{place.name}</b>
                    <strong>{w.need[i]}</strong>
                  </div>
                  <small>
                    {place.road} · {w.need[i] ? place.priority : 'Covered'}
                    {inc > 0 ? ' · ' + inc + ' incoming' : ''}
                  </small>
                  <div className="pgRow">
                    {canSelect && !!w.need[i] && (
                      <button onClick={() => into(i)}>
                        View pickup <ArrowRight size={14} />
                      </button>
                    )}
                    <button disabled={!canEdit(i)} onClick={() => need(i)}>
                      {canEdit(i)
                        ? (w.need[i] ? 'Edit as ' : 'Request as ') +
                          place.contact
                        : 'Count in review'}
                    </button>
                  </div>
                </div>
              )
            })}
            <div className="pgRow">
              <b>Udaan · {remaining} available</b>
              {cap > 0 && (
                <button className="pgText" onClick={() => open('stock')}>
                  Add stock
                </button>
              )}
            </div>
          </>
        )}
        {panel === 'stock' && (
          <>
            <p>
              Imran · Udaan Centre has {shelf(w)} on the shelf, including{' '}
              {reserved(s)} reserved. Count the new donation separately.
            </p>
            <Count
              label="New blankets"
              min={1}
              max={cap}
              start={Math.min(20, cap)}
              text="Add stock"
              save={(n) => move(stock(w, n))}
            />
          </>
        )}
        {panel === 'need' && (
          <>
            <p>
              {stops[editing].contact} · {stops[editing].name} currently needs{' '}
              {w.need[editing]}. Set zero if the shelter is covered or closed.
            </p>
            {previewId && stage === 'driving' && (
              <p>Reduce the count below {previewId} to trigger a new route.</p>
            )}
            <Count
              label="How many are still needed?"
              max={99}
              start={w.need[editing]}
              unchanged={w.need[editing]}
              text="Save request"
              save={(n) => {
                const updated = count(w, editing, n)
                if (updated.s.stage === 'open' && n > 0)
                  show(
                    select(updated, editing),
                    playing ? actor : 'Riya',
                    updated.log[0].what,
                  )
                else move(updated)
              }}
            />
          </>
        )}
        {panel === 'cancel' && (
          <>
            <p>
              Release the reservation so another volunteer can claim it. All{' '}
              {shelf(w)} blankets stay at Udaan.
            </p>
            {prim('Release reservation', () => go('cancelPickup'))}
          </>
        )}
        {panel === 'phone' && (
          <>
            <p>
              Only after calling {labels[first.at]} and verifying the count for{' '}
              {ref(s)}. This closes the same handover.
            </p>
            <Count
              label="Verified quantity"
              max={first.n}
              start={first.n}
              text="Record verified count"
              save={(n) => go('phone', n, ref(s))}
            />
          </>
        )}
        {panel === 'stop' && (
          <>
            <h3>{labels[pin]}</h3>
            <p>
              {locations[pin].road} ·{' '}
              {stopId == null
                ? shelf(w) + ' on shelf, ' + remaining + ' available.'
                : w.need[stopId] + ' still needed at this shelter.'}
            </p>
            <RoleLine
              actor={stopId ?? 'Imran'}
              go={() => switchRole(stopId ?? 'Imran')}
            />
          </>
        )}
        {panel === 'case' && selected && (
          <>
            <p>
              {selected.id} · {labels[selected.site]} counted{' '}
              {s.received[selected.site]}. {selected.qty}{' '}
              {selected.status === 'returned'
                ? 'returned'
                : selected.status === 'located'
                  ? 'found'
                  : 'unconfirmed'}
              . Assigned to {selected.owner}.
            </p>
            {selected.status === 'located' &&
              prim('Count return as Imran', () => switchRole('Imran'))}
            {['missing', 'escalated'].includes(selected.status) && (
              <>
                {prim('Found with ' + driver, () =>
                  go('locate', 0, selected.id),
                )}
                {!selected.released &&
                  sec('Shelter confirmed all ' + selected.qty, () =>
                    go('recheck', selected.qty, selected.id),
                  )}
              </>
            )}
            {!selected.released && (
              <>
                <p>
                  Only after a fresh count and closure of the handover.
                  Authorizing a replacement never adds stock.
                </p>
                {sec('Authorize replacement of ' + selected.qty, () =>
                  go('close', 0, selected.id),
                )}
              </>
            )}
            {selected.owner === 'Neha' &&
              sec('Hand off to Dev', () => go('handoff', 0, selected.id))}
            {selected.status === 'missing' &&
              sec('Escalate case', () => go('escalate', 0, selected.id))}
          </>
        )}
      </Sheet>
    )
  }

  const bins = [
    { text: 'Available', value: remaining, color: '#6544d3' },
    { text: 'Reserved', value: reserved(s), color: '#c99027' },
    { text: 'In transit', value: s.held, color: '#347add' },
    { text: 'Received', value: w.delivered + received(w), color: '#148564' },
    ...(held ? [{ text: 'In review', value: held, color: '#d84b37' }] : []),
  ]
  const acting =
    typeof actor === 'number'
      ? shelter(actor)
      : actor === 'Imran'
        ? centre()
        : actor === 'Neha'
          ? dispatch()
          : volunteer()
  return (
    <main className="pg">
      <div className="pgTop">
        <div className="brand">
          <Mark />
          KindWays
        </div>
        <span className="pgBadge">Demo</span>
        <div className="pgNav">{tools}</div>
        <button
          className="pgIcon pgSmall"
          onClick={() => open('more')}
          aria-label="Demo tools"
        >
          <Menu size={21} />
        </button>
        <button className="pgExit" onClick={exit}>
          Exit <X size={17} />
        </button>
      </div>
      <div className="pgWrap">
        <div className="pgRow pgTitle">
          <h1 tabIndex={-1} ref={top}>
            {demo
              ? stories.find((x) => x[0] === demo)![1]
              : 'Haldwani blanket run'}
          </h1>
          <span>Practice only · Resets on refresh</span>
          <button className="pgScenes" onClick={() => open('stories')}>
            <Layers size={16} />
            Scenarios
          </button>
        </div>
        <div className="pgGrid">
          <div className="pgMap">
            {trip && visible.length > 0 && (!ready || size > 0) ? (
              <Field
                key={JSON.stringify([visible, siteId, pair.seva, s.lastSite])}
                s={s}
                trip={trip}
                geo={geo}
                route={visible}
                locations={locations}
                labels={labels}
                original={original}
                preview={preview}
                onPreview={() => compare(!original)}
                allowLocation={false}
                onStop={(k) => {
                  inspect(k)
                  open('stop')
                }}
              />
            ) : (
              <div className="pgFinal">
                {finished ? (
                  <CircleCheck />
                ) : cases.length ? (
                  <Search />
                ) : (
                  <Warehouse />
                )}
                <b>
                  {finished
                    ? 'Trip accounted for'
                    : cases.length
                      ? held + ' under review'
                      : 'Udaan Centre'}
                </b>
                <p>
                  {received(w)} received · {s.returned} returned · {shelf(w)} at
                  Udaan
                </p>
                <button className="pgText" onClick={() => open('history')}>
                  See activity <History size={17} />
                </button>
              </div>
            )}
          </div>
          <div className="pgCard">
            <button
              className="pgPicker"
              onClick={() => open('roles')}
              aria-label={'Switch role, ' + who(actor) + ', ' + title(actor)}
            >
              <Face actor={actor} />
              <span>
                <b>{who(actor)}</b>
                <small>{title(actor)}</small>
              </span>
              <strong>
                Switch role <ChevronDown size={16} />
              </strong>
            </button>
            <div className="pgBody" key={step}>
              {note && (
                <div className="pgNote" role="status">
                  <CircleCheck size={17} />
                  <span>{note}</span>
                  {previous && (
                    <button onClick={undo} aria-label="Undo last demo action">
                      <Undo2 size={14} />
                      Undo
                    </button>
                  )}
                </div>
              )}
              {acting}
            </div>
          </div>
          <div className="pgLedger">
            <div className="pgRow">
              <h2>
                <Warehouse size={19} /> Udaan Centre
              </h2>
              <span>{w.supply} blankets</span>
            </div>
            <div className="pgBar" aria-hidden="true">
              {bins.map((x) => (
                <span
                  key={x.text}
                  style={{
                    width: (100 * x.value) / w.supply + '%',
                    background: x.color,
                  }}
                />
              ))}
            </div>
            <div className="pgStats">
              {bins.map((x) => (
                <div key={x.text}>
                  <b>{x.value}</b>
                  <small>
                    <i style={{ background: x.color }} />
                    {x.text}
                  </small>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="pgFoot">
          <span>
            Fictional shelters · One active pickup · Estimated travel times
          </span>
          <button
            onClick={() => {
              location.hash = 'try'
            }}
          >
            Try the guided walkthrough <ArrowRight size={15} />
          </button>
        </div>
      </div>
      {sheet()}
    </main>
  )
}
