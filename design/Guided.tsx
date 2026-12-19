import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  RotateCcw,
  X,
  Clock3,
  MapPin,
  Truck,
  CircleCheck,
  PackageCheck,
  Route,
  Warehouse,
} from 'lucide-react'
import { Mark, Avatar } from './Art'
import { WinterRoad } from './WinterRoad'
import { Field } from './Field'
import { usePosition, useTrip } from './trip'
import {
  act,
  available,
  fresh,
  makePlan,
  names,
  person,
  ref,
  clock,
  type State,
  type Action,
  type Place,
  type Stop,
} from './model'
import './guided.css'

function Logo() {
  return (
    <div className="brand">
      <Mark />
      KindWays
    </div>
  )
}
export function Welcome({
  login,
  join,
}: {
  login: () => void
  join?: () => void
}) {
  return (
    <main className="kwGuide kwHome">
      <div className="kwHead">
        <Logo />
        {join && (
          <button className="kwCreate" onClick={join}>
            Create account
          </button>
        )}
        <button className="secondary" onClick={login}>
          Sign in <ArrowRight size={17} />
        </button>
      </div>
      <div className="kwHero">
        <div className="kwIntro">
          <div className="kwKicker">
            <MapPin size={17} /> Haldwani &nbsp;&middot;&nbsp; Winter relief
          </div>
          <h1>
            Every blanket <em>counts.</em>
          </h1>
          <p>
            Pick up blankets in Haldwani. When a shelter’s needs change, help
            the driver find a new home for every spare blanket.
          </p>
          <div className="pgLaunch">
            <button
              className="primary"
              onClick={() => {
                location.hash = 'demo'
              }}
            >
              Explore demo <ArrowRight size={20} />
            </button>
            <button
              className="pgQuick"
              onClick={() => {
                location.hash = 'try'
              }}
            >
              <Clock3 size={17} />
              Try a delivery
            </button>
          </div>
          <small>Free play or a 1-minute walkthrough · No sign-in needed</small>
        </div>
        <div className="kwPoster">
          <WinterRoad />
        </div>
      </div>
    </main>
  )
}

function Claims({ s }: { s: State }) {
  const claimed = s.stage === 'claimed'
  return (
    <div className="kwClaims">
      <div className="kwBundle">
        <WinterRoad compact />
      </div>
      <div className="kwClaimList">
        <div className="kwId">
          <span>Udaan Centre</span>
          <b>KW-104</b>
        </div>
        {['Riya', 'Rahul'].map((name, i) => (
          <div className="kwClaimRow" key={name}>
            <Avatar name={name} />
            <b>{name}</b>
            <span className={claimed && !i ? 'kwWin' : ''}>
              {claimed ? (
                i ? (
                  'Pickup taken'
                ) : (
                  <>
                    <Check size={16} />
                    Reserved
                  </>
                )
              ) : (
                'Ready to claim'
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Receipt({ s }: { s: State }) {
  const n = s.received.asha + s.received.seva + s.returned
  return (
    <div className="kwBill">
      <div className="kwId">
        <span>Delivery record</span>
        <b>KW-104</b>
      </div>
      <div className="kwTotal">
        <CircleCheck size={34} />
        <b>{n}/30</b>
      </div>
      <p>blankets accounted for</p>
      <div className="kwLedger">
        {(['seva', 'asha', 'centre'] as const).map((at) => {
          const count = at === 'centre' ? s.returned : s.received[at]
          return (
            count > 0 && (
              <div key={at}>
                {at === 'centre' ? <Warehouse /> : <PackageCheck />}
                {at === 'centre' ? 'Back at Udaan' : names[at]}
                <b>{count}</b>
              </div>
            )
          )
        })}
      </div>
      <details>
        <summary>View activity</summary>
        {[...s.events].reverse().map((e) => (
          <div key={e.minute} className="kwEvent">
            <b>
              {clock(e.minute)} &middot; {e.who}
            </b>
            <p>{e.what}</p>
          </div>
        ))}
      </details>
    </div>
  )
}

const phases = ['Pickup', 'Recount', 'Route', 'Deliver', 'Finish']
export function Tour({ exit }: { exit: () => void }) {
  const [past, save] = useState<State[]>(() => [fresh()])
  const s = past[past.length - 1],
    stage = s.stage,
    stop = s.route[0]
  const [original, compare] = useState(false)
  const [pin, select] = useState<Place>()
  const [count, recount] = useState(10)
  const title = useRef<HTMLHeadingElement>(null)
  const claimed = stage === 'claimed',
    opening = stage === 'open' || claimed,
    done = stage === 'finished',
    offer = stage === 'offer',
    receipt = stage === 'receipt'
  const first = stage === 'driving' && s.rev === 0
  const phase = opening
    ? 0
    : first
      ? 1
      : stage === 'changed' || offer
        ? 2
        : done
          ? 4
          : 3
  const preview = offer && original
  const route: Stop[] = preview ? [{ at: 'asha', n: s.held }] : s.route
  const showMap = !opening && !done && !receipt
  const geo = usePosition(false)
  const trip = useTrip(showMap, s, route)
  const received = s.received.asha + s.received.seva
  const visible = route.find((x) => x.at === pin)
  const split = makePlan(s).find((x) => x.at === 'seva')?.n || 0
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [s])
  function change(next: State[]) {
    compare(false)
    select(undefined)
    save(next)
  }
  function go(action: Action, n = 0) {
    let next = act(s, action, n, ref(s))
    // Replay the losing request against the reservation. Live concurrency requires two signed-in users.
    if (action === 'claim') next = act(next, 'lose')
    if (next !== s) change([...past, next])
  }
  function again() {
    recount(10)
    change([fresh()])
  }
  function button(label: string, run: () => void, secondary = false) {
    return (
      <button className={secondary ? 'secondary' : 'primary'} onClick={run}>
        {label}
        {!secondary && <ArrowRight size={19} />}
      </button>
    )
  }
  let who = '',
    heading = '',
    copy: ReactNode,
    actions: ReactNode
  if (stage === 'open') {
    who = 'Riya & Rahul / Volunteers'
    heading = 'Who gets the pickup?'
    copy =
      'Asha needs 30 blankets. Riya and Rahul both want to help, but Udaan has only one bundle. What happens if they both claim it?'
    actions = button('Run both claims', () => go('claim'))
  } else if (claimed) {
    who = 'Imran / Udaan Centre'
    heading = 'One bundle. One driver.'
    copy = (
      <>
        Riya claimed it first. Rahul sees that the pickup is taken. All{' '}
        <b>30 are reserved</b> and {available(s)} are available to claim. Imran
        can now release the bundle to Riya.
      </>
    )
    actions = button('Give Riya 30 blankets', () => go('pickup', 30))
  } else if (first) {
    who = 'Meera / Asha Night Shelter'
    heading = 'Asha needs fewer blankets.'
    copy = (
      <>
        Riya has all <b>{s.held}</b> blankets. A local donation just arrived at
        Asha. How many does the shelter still need?
      </>
    )
    actions = (
      <>
        <div
          className="kwOptions"
          role="group"
          aria-label="Blankets still needed at Asha"
        >
          {[10, 15, 20].map((n) => (
            <button
              key={n}
              onClick={() => recount(n)}
              aria-pressed={count === n}
            >
              {n === count && <Check size={16} />}
              {n}
            </button>
          ))}
        </div>
        <div className="kwCountHint" aria-live="polite">
          {count} for Asha &middot; {s.held - count} left to place
        </div>
        {button('Update need to ' + count, () => go('recount', count))}
      </>
    )
  } else if (stage === 'changed') {
    who = 'Neha / Coordinator'
    heading = split + ' blankets can go elsewhere.'
    copy = (
      <>
        Keep <b>{s.demand.asha} for Asha</b>. Seva still needs {s.demand.seva},
        so Neha can offer Riya another stop for the remaining {split}.
      </>
    )
    actions = button('Offer a stop at Seva', () => go('propose'))
  } else if (offer) {
    who = 'Riya / Volunteer'
    heading = preview ? 'The original route' : 'Can you make one more stop?'
    copy = preview ? (
      <>
        The original route takes all 30 to Asha
        {trip?.steps[0]?.minutes != null
          ? ' in about ' + trip.steps[0].minutes + ' minutes'
          : ''}
        . Asha now needs only <b>{s.demand.asha}</b>. Compare the proposed route
        before deciding.
      </>
    ) : (
      <>
        Drop <b>{split} at Seva</b>, then <b>{s.demand.asha} at Asha</b>.{' '}
        {trip?.extra != null
          ? 'Stopping adds about ' +
            trip.extra +
            ' minutes before reaching Asha. '
          : ''}
        If you decline, take the extra blankets back to Udaan.
      </>
    )
    actions = preview ? (
      button('View proposed route', () => {
        compare(false)
        select(undefined)
      })
    ) : (
      <>
        {button('Accept extra stop', () => go('accept'))}
        {button('Decline and return surplus', () => go('decline'), true)}
      </>
    )
  } else if (done) {
    who = 'Delivery complete'
    heading = s.returned
      ? 'Every blanket accounted for.'
      : 'Two shelters. One trip.'
    copy = s.returned ? (
      <>
        Asha received {received}. Udaan counted {s.returned} back into stock.
        Seva still needs {s.demand.seva}.
      </>
    ) : (
      <>
        Seva received {s.received.seva} and Asha received {s.received.asha}.{' '}
        {s.demand.seva
          ? 'Seva still needs ' + s.demand.seva + ' more.'
          : 'Both shelters have everything they asked for.'}
      </>
    )
    actions = (
      <>
        {button('Try the other route', () =>
          change(past.slice(0, past.findIndex((x) => x.stage === 'offer') + 1)),
        )}
        {button('Start again', again, true)}
      </>
    )
  } else if (receipt) {
    who = person[stop.at] + ' / ' + names[stop.at]
    heading = 'Confirm the count.'
    copy = (
      <>
        Riya reported handing over <b>{stop.n} blankets</b>. The shelter counted
        the same number. Only the confirmed count goes into the delivery record.
      </>
    )
    actions = button('Confirm ' + stop.n + ' received', () =>
      go('receive', stop.n),
    )
  } else if (stop.at === 'centre') {
    who = 'Imran / Udaan Centre'
    heading = 'Count the return.'
    copy = (
      <>
        Asha confirmed {received}. Riya brought the extra{' '}
        <b>{stop.n} blankets</b> back to Udaan. Count them before making them
        available again.
      </>
    )
    actions = button('Count ' + stop.n + ' back into stock', () =>
      go('return', stop.n),
    )
  } else {
    who = 'Riya / Volunteer'
    heading = 'Next up, ' + names[stop.at] + '.'
    copy = (
      <>
        {received > 0 ? (
          <>
            The first shelter confirmed <b>{received}</b>.{' '}
          </>
        ) : null}
        Riya has <b>{s.held} blankets</b> on board. Hand over {stop.n} at this
        stop
        {route[1]
          ? ' and keep ' + route[1].n + ' for ' + names[route[1].at]
          : ''}
        . The shelter will confirm the count.
      </>
    )
    actions = button('Hand over ' + stop.n, () => go('report'))
  }
  return (
    <main className="kwGuide kwTry">
      <div className="kwHead">
        <Logo />
        <div className="kwTag">Guided simulation</div>
        <button className="kwExit" onClick={exit}>
          Exit <X size={18} />
        </button>
      </div>
      <div className="kwProgress">
        <button
          disabled={past.length === 1}
          aria-label="Previous step"
          onClick={() => change(past.slice(0, -1))}
        >
          <ArrowLeft size={18} />
        </button>
        <ol aria-label="Delivery progress">
          {phases.map((label, i) => (
            <li
              key={label}
              aria-current={i === phase ? 'step' : undefined}
              className={i <= phase ? 'active' : ''}
            >
              <span>{label}</span>
            </li>
          ))}
        </ol>
        <button
          aria-label="Restart delivery"
          title="Restart delivery"
          onClick={again}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      <div className="kwSpread">
        <div className={'kwVisual' + (showMap ? ' withMap' : '')}>
          {opening ? (
            <Claims s={s} />
          ) : done ? (
            <Receipt s={s} />
          ) : receipt ? (
            <div className="kwBill kwHandover">
              <div className="kwId">
                <span>Handover</span>
                <b>{ref(s)}</b>
              </div>
              <div className="kwTotal">
                <PackageCheck size={35} />
                <b>{stop.n}</b>
              </div>
              <p>blankets at {names[stop.at]}</p>
              <div className="kwLedger">
                <div>
                  <Truck />
                  Riya reported<b>{stop.n}</b>
                </div>
                <div>
                  <Clock3 />
                  Shelter count<b>Pending</b>
                </div>
              </div>
            </div>
          ) : (
            trip && (
              <>
                <Field
                  key={stage + stop.at}
                  s={s}
                  route={route}
                  trip={trip}
                  geo={geo}
                  preview={offer}
                  original={preview}
                  onPreview={() => {
                    compare(!original)
                    select(undefined)
                  }}
                  onStop={(at) => select(pin === at ? undefined : at)}
                  allowLocation={false}
                />
                {visible && (
                  <button
                    className="kwPinNote"
                    onClick={() => select(undefined)}
                  >
                    {names[visible.at]} &middot; {visible.n} blankets{' '}
                    <X size={16} />
                  </button>
                )}
              </>
            )
          )}
        </div>
        <div className="kwScript" key={past.length}>
          <div className="kwKicker">
            {done ? (
              <CircleCheck size={17} />
            ) : offer ? (
              <Route size={17} />
            ) : (
              <MapPin size={17} />
            )}
            {who}
          </div>
          <h1 tabIndex={-1} ref={title}>
            <span className="kwSr">
              {phases[phase]}. {who}.{' '}
            </span>
            {heading}
          </h1>
          <p>{copy}</p>
          <div className="kwChoices">{actions}</div>
        </div>
      </div>
      <div className="kwFoot">
        Practice only &middot; Fictional stops &middot; No changes to live
        deliveries
      </div>
    </main>
  )
}
