// One synthetic lot, two shelters and one return desk. No real accounts or network writes.
export type Site = 'asha' | 'seva'
export type Place = Site | 'centre'
export type Role = Place | 'volunteer' | 'dispatch'
export const names = {
  asha: 'Asha Night Shelter',
  seva: 'Seva Shelter',
  centre: 'Udaan Centre',
}
export const person = {
  volunteer: 'Riya',
  asha: 'Meera',
  seva: 'Arjun',
  centre: 'Imran',
  dispatch: 'Neha',
}
export const roles = {
  volunteer: 'Volunteer',
  asha: 'Shelter',
  seva: 'Shelter',
  centre: 'Collection centre',
  dispatch: 'Coordinator',
}
export type Stop = { at: Place; n: number }
export type Case = {
  id: string
  site: Site
  qty: number
  released: boolean
  owner: string
  due: number
  status: 'missing' | 'escalated' | 'located' | 'returned' | 'received'
  ref: string
}
type Log = { what: string; who: string; minute: number; assignedTo?: string }
export function clock(minute: number) {
  return (
    (Math.floor(minute / 60) % 12 || 12) +
    ':' +
    String(minute % 60).padStart(2, '0') +
    ' pm'
  )
}
export const openCase = (c: Case) =>
  c.status !== 'received' && !(c.status === 'returned' && c.released)
export const underReview = (c: Case) =>
  c.status !== 'returned' && c.status !== 'received'
export const replacements = (s: State, site: Site) =>
  s.cases
    .filter((c) => c.site === site && c.released)
    .reduce((a, c) => a + c.qty, 0)
export const ordinary = (s: State, site: Site) =>
  Math.max(0, gap(s, site) - replacements(s, site))
export type State = {
  stage:
    | 'open'
    | 'claimed'
    | 'lost'
    | 'driving'
    | 'changed'
    | 'offer'
    | 'receipt'
    | 'finished'
  demand: Record<Site, number>
  other: number
  held: number
  received: Record<Site, number>
  released: number
  returned: number
  route: Stop[]
  cases: Case[]
  events: Log[]
  rev: number
  offerRev: number
  attempt: number
  help: boolean
  // Preserve accepted quantities separately from the route being offered.
  protectedStops?: Stop[]
  previousRoute?: Stop[]
  reviewAfterReceipt?: boolean
  declinedExtra?: boolean
  lastSite?: Site
  ready?: Partial<Record<Site, number>>
}
export type Action =
  | 'claim'
  | 'lose'
  | 'pickup'
  | 'recount'
  | 'recountSeva'
  | 'cancelPickup'
  | 'readyAsha'
  | 'readySeva'
  | 'propose'
  | 'reserve'
  | 'cancelOther'
  | 'accept'
  | 'decline'
  | 'report'
  | 'receive'
  | 'phone'
  | 'close'
  | 'handoff'
  | 'locate'
  | 'escalate'
  | 'recover'
  | 'recheck'
  | 'return'
  | 'help'
export function fresh(): State {
  return {
    stage: 'open',
    demand: { asha: 30, seva: 20 },
    other: 0,
    held: 0,
    received: { asha: 0, seva: 0 },
    released: 0,
    returned: 0,
    route: [],
    cases: [],
    events: [
      { minute: 387, who: 'Meera', what: 'Asha requested 30 blankets.' },
      { minute: 385, who: 'Imran', what: 'Bundle KW-104 ready at Udaan.' },
    ],
    rev: 0,
    offerRev: 0,
    attempt: 0,
    help: false,
  }
}
export const pickupStop = (s: State): Stop => {
  if (s.stage === 'claimed' || s.stage === 'lost')
    return s.route[0] ?? { at: 'asha', n: 0 }
  const at: Site = s.demand.asha > 0 ? 'asha' : 'seva'
  return {
    at,
    n: Math.min(30, Math.max(0, s.demand[at] - (at === 'seva' ? s.other : 0))),
  }
}
export const reserved = (s: State) =>
  ['claimed', 'lost'].includes(s.stage) ? pickupStop(s).n : 0
export function canRecount(s: State, site: Site) {
  return (
    s.stage !== 'lost' &&
    s.stage !== 'finished' &&
    !(s.stage === 'receipt' && s.route[0].at === site) &&
    !s.cases.some((c) => c.site === site && openCase(c))
  )
}
const capacityAt = (s: State, at: Site) =>
  Math.max(0, s.demand[at] - (at === 'seva' ? s.other : 0) - pending(s, at))
function trimmed(s: State, route: Stop[]): Stop[] {
  return route
    .map(({ at, n }) => ({
      at,
      n: at === 'centre' ? n : Math.min(n, capacityAt(s, at)),
    }))
    .filter((x) => x.n > 0)
}
export function makePlan(s: State, split = true): Stop[] {
  // An offer is provisional. A decline keeps valid prior commitments, with all surplus returned.
  const base =
    s.protectedStops ??
    (s.stage === 'offer' ? [{ at: 'asha' as const, n: s.held }] : s.route)
  const keep = trimmed(s, base)
  const heldAt = (site: Site) => keep.find((x) => x.at === site)?.n || 0
  let a = heldAt('asha'),
    b = heldAt('seva')
  if (split) {
    const eligible = (site: Site) =>
      (s.attempt === 0 && !s.declinedExtra) || base.some((x) => x.at === site)
    if (eligible('asha')) a = Math.min(s.held - b, capacityAt(s, 'asha'))
    if (eligible('seva')) b = Math.min(s.held - a, capacityAt(s, 'seva'))
  }
  return (
    [
      { at: 'seva', n: b },
      { at: 'asha', n: a },
      { at: 'centre', n: s.held - a - b },
    ] as Stop[]
  ).filter((x) => x.n > 0)
}
export const pending = (s: State, at: Site) =>
  s.cases
    .filter((c) => c.site === at && !c.released && c.status !== 'received')
    .reduce((n, c) => n + c.qty, 0)
export const incoming = (s: State, at: Site) =>
  (s.stage === 'offer' ? makePlan(s, false) : s.route)
    .filter((t) => t.at === at)
    .reduce((n, t) => n + t.n, 0) + (at === 'seva' ? s.other : 0)
export const gap = (s: State, at: Site) =>
  Math.max(0, s.demand[at] - incoming(s, at) - pending(s, at))
export const unresolved = (s: State) =>
  s.cases.filter(underReview).reduce((n, c) => n + c.qty, 0)
export const ref = (s: State) => 'H–' + (1040 + s.attempt)
export const stale = (s: State) => s.stage === 'offer' && s.rev !== s.offerRev
export const picked = (s: State) => s.released > 0
export const available = (s: State) =>
  30 - s.released - reserved(s) + s.returned
export function act(state: State, a: Action, num = 0, key = ''): State {
  const s = structuredClone(state)
  const t = s.route[0]
  // A deterministic clock for the fictional evening. No timers, location or device clock.
  const minutes = s.events[0].minute
  const eta = t?.at === 'seva' ? 422 : s.attempt ? 441 : 432
  const minute = Math.max(
    minutes + 1,
    a === 'report' ? eta : a === 'return' ? 453 : 0,
  )
  const log = (who: string, what: string, assignedTo?: string) =>
    s.events.unshift({ who, what, minute, assignedTo })
  const advance = () => {
    s.route.shift()
    s.stage = s.route.length ? 'driving' : 'finished'
  }
  const review = () => {
    const base =
      s.protectedStops ??
      (state.stage === 'offer' ? makePlan(state, false) : s.route)
    if (!s.previousRoute) s.previousRoute = structuredClone(base)
    s.protectedStops = trimmed(s, base)
    s.route = s.protectedStops.filter((x) => x.at !== 'centre')
    s.stage = 'changed'
    s.rev++
  }
  const releaseReservation = () => {
    s.stage = 'open'
    s.route = []
    s.help = false
  }
  if (a === 'readyAsha' || a === 'readySeva') {
    const site = a === 'readyAsha' ? 'asha' : 'seva'
    const amount = s.route.find((x) => x.at === site)?.n
    if (!amount || s.ready?.[site] || !['claimed', 'driving'].includes(s.stage))
      return state
    s.ready = { ...s.ready, [site]: amount }
    log(
      person[site],
      names[site] + ' is ready for ' + amount + '. Receipt still required.',
    )
  } else if (
    a === 'help' &&
    !s.help &&
    !['open', 'finished', 'lost'].includes(s.stage)
  ) {
    s.help = true
    log('Riya', 'Requested a call from dispatch.')
  } else if ((a === 'claim' || a === 'lose') && s.stage === 'open') {
    const stop = pickupStop(s)
    if (!stop.n) return state
    s.stage = a === 'claim' ? 'claimed' : 'lost'
    s.route = [stop]
    log(
      a === 'claim' ? 'Riya' : 'Rahul',
      'Reserved KW-104 for ' +
        names[stop.at] +
        '. ' +
        stop.n +
        ' blankets set aside.',
    )
  } else if (a === 'cancelPickup' && s.stage === 'claimed') {
    releaseReservation()
    log(
      'Riya',
      'Cancelled pickup before release. All 30 blankets remain at Udaan.',
    )
  } else if (
    a === 'pickup' &&
    s.stage === 'claimed' &&
    Number.isInteger(num) &&
    num >= 1 &&
    num <= t.n
  ) {
    s.released = s.held = num
    s.route = [{ at: t.at, n: num }]
    s.stage = 'driving'
    log(
      'Imran',
      num + ' blankets released to Riya. ' + (30 - num) + ' left at Udaan.',
    )
  } else if (a === 'recount' || a === 'recountSeva') {
    const site = a === 'recount' ? 'asha' : 'seva'
    if (
      !canRecount(s, site) ||
      !Number.isInteger(num) ||
      num < 0 ||
      num > 99 ||
      num === s.demand[site] ||
      (site === 'seva' && num < s.other)
    )
      return state
    s.demand[site] = num
    let note = ''
    if (s.stage === 'claimed' && site === t.at) {
      t.n = Math.min(t.n, num)
      if (!t.n) {
        releaseReservation()
        note = ' Pickup cancelled before release.'
      } else note = ' Reserved for pickup: ' + t.n + '.'
    } else if (s.stage === 'offer' || s.stage === 'changed') {
      review()
      note = ' Dispatch must review the latest count.'
    } else if (s.stage === 'driving' || s.stage === 'receipt') {
      const assigned = s.route.find((x) => x.at === site)
      const exceeds = assigned && assigned.n > capacityAt(s, site)
      const spare =
        s.route.some((x) => x.at === 'centre') &&
        assigned &&
        assigned.n < capacityAt(s, site)
      if (exceeds || spare) {
        if (s.stage === 'receipt') {
          // Keep the open handover unchanged. Replan the rest after the receipt.
          if (!s.reviewAfterReceipt)
            s.previousRoute = structuredClone(s.route.slice(1))
          s.route = trimmed(s, s.route)
          s.reviewAfterReceipt = true
        } else review()
        note = ' Dispatch must review the remaining route.'
      }
    }
    log(
      person[site],
      names[site] + ' counted again. ' + num + ' blankets still needed.' + note,
    )
  } else if (a === 'propose' && (s.stage === 'changed' || stale(s))) {
    s.route = makePlan(s)
    s.offerRev = s.rev
    s.stage = 'offer'
    log(
      'Neha',
      'Proposed ' +
        s.route.map((x) => x.n + ' to ' + names[x.at]).join(', ') +
        '.',
    )
  } else if (
    (a === 'reserve' || a === 'cancelOther') &&
    s.stage === 'offer' &&
    s.other === (a === 'reserve' ? 0 : 15)
  ) {
    s.other = a === 'reserve' ? 15 : 0
    s.rev++
    log(
      'Dispatch',
      s.other
        ? 'Another driver reserved 15 for Seva.'
        : 'The other driver cancelled. Review the route again.',
    )
  } else if (
    (a === 'accept' || a === 'decline') &&
    s.stage === 'offer' &&
    !stale(s)
  ) {
    if (a === 'decline') s.route = makePlan(s, false)
    if (a === 'decline') s.declinedExtra = true
    delete s.previousRoute
    delete s.protectedStops
    s.stage = 'driving'
    log(
      'Riya',
      a === 'accept'
        ? 'Accepted the revised route.'
        : 'Declined the extra stop. Udaan will take the surplus back.',
    )
  } else if (a === 'report' && s.stage === 'driving' && t.at !== 'centre') {
    s.attempt++
    s.stage = 'receipt'
    log(
      'Riya',
      ref(s) +
        ' · Reported handing over ' +
        t.n +
        ' at ' +
        names[t.at] +
        '. Awaiting their count.',
    )
  } else if (
    (a === 'receive' || a === 'phone') &&
    s.stage === 'receipt' &&
    key === ref(s) &&
    t.at !== 'centre' &&
    Number.isInteger(num) &&
    num >= 0 &&
    num <= t.n
  ) {
    const place = t.at
    s.received[place] += num
    s.demand[place] = Math.max(0, s.demand[place] - num)
    s.held -= t.n
    if (t.n > num)
      s.cases.push({
        id: 'C–' + (41 + s.attempt),
        site: place,
        qty: t.n - num,
        released: false,
        owner: 'Neha',
        due: minute + 20,
        status: 'missing',
        ref: key,
      })
    log(
      a === 'phone' ? 'Neha by phone' : person[place],
      key +
        ' · ' +
        names[place] +
        ' confirmed ' +
        num +
        ' of ' +
        t.n +
        '.' +
        (num < t.n ? ' ' + (t.n - num) + ' need investigation.' : ''),
    )
    s.lastSite = place
    advance()
    if (s.reviewAfterReceipt && s.held > 0) {
      delete s.reviewAfterReceipt
      review()
    }
  } else if (
    a === 'return' &&
    s.stage === 'driving' &&
    t.at === 'centre' &&
    t.n === num
  ) {
    s.held -= num
    s.returned += num
    advance()
    log('Imran', 'Udaan counted ' + num + ' blankets back into stock.')
  } else if (
    ['close', 'handoff', 'locate', 'recover', 'escalate', 'recheck'].includes(a)
  ) {
    const c = s.cases.find((c) => c.id === key)
    if (!c || !openCase(c)) return state
    if (a === 'close' && !c.released) {
      c.released = true
      log(
        person.dispatch,
        c.id + ' · Replacement authorized for ' + c.qty + '.',
        c.owner,
      )
    } else if (a === 'handoff' && c.owner === 'Neha') {
      c.owner = 'Dev'
      log(
        person.dispatch,
        c.id + ' · Dev took over the case for ' + c.qty + '.',
        c.owner,
      )
    } else if (
      a === 'locate' &&
      (c.status === 'missing' || c.status === 'escalated')
    ) {
      c.status = 'located'
      log(
        person.dispatch,
        c.id + ' · Riya found ' + c.qty + '. Return to Udaan for a count.',
        c.owner,
      )
    } else if (a === 'escalate' && c.status === 'missing') {
      c.status = 'escalated'
      log(person.dispatch, c.id + ' · Flagged for urgent follow-up.', c.owner)
    } else if (a === 'recover' && c.status === 'located' && num === c.qty) {
      c.status = 'returned'
      s.returned += num
      log(
        person.centre,
        c.id + ' · Counted ' + num + ' back into stock.',
        c.owner,
      )
    } else if (
      a === 'recheck' &&
      !c.released &&
      (c.status === 'missing' || c.status === 'escalated') &&
      num === c.qty
    ) {
      c.status = 'received'
      s.received[c.site] += num
      s.demand[c.site] -= num
      log(
        person.dispatch,
        c.ref +
          ' · ' +
          person[c.site] +
          ' verified the remaining ' +
          num +
          ' from the original handover.',
        c.owner,
      )
    } else return state
  } else return state
  if (s.ready)
    for (const site of ['asha', 'seva'] as Site[]) {
      if (
        s.ready[site] !== s.route.find((x) => x.at === site)?.n ||
        s.stage === 'changed' ||
        s.stage === 'offer'
      )
        delete s.ready[site]
    }
  return s
}
export const scenes = [
  ['offer', 'A new stop', 'Decide whether to take a detour.'],
  ['claim', 'One bundle, two drivers', 'Choose who gets the pickup.'],
  ['shelter', 'A smaller request', 'Count again and send a new plan.'],
  ['short', 'A disputed handover', 'Resolve a 30 versus 25 count.'],
  ['shift', 'Shift change', 'Review two independent cases.'],
  ['stale', 'An outdated offer', 'Seva now has 15 more coming.'],
] as const
export function start(scene: string): { s: State; role: Role } {
  let s = fresh()
  function go(a: Action, n = 0) {
    s = act(s, a, n, ref(s))
  }
  if (scene === 'claim') return { s, role: 'volunteer' }
  go('claim')
  go('pickup', 30)
  if (scene === 'shelter') return { s, role: 'asha' }
  if (scene === 'short') {
    go('report')
    return { s, role: 'asha' }
  }
  go('recount', 10)
  go('propose')
  if (scene === 'shift') {
    go('accept')
    go('report')
    go('receive', 15)
    go('report')
    go('receive', 8)
    return { s, role: 'dispatch' }
  }
  if (scene === 'stale') go('reserve')
  return { s, role: 'volunteer' }
}
