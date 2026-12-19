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
}
export type Action =
  | 'claim'
  | 'lose'
  | 'pickup'
  | 'recount'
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
export function makePlan(s: State, split = true): Stop[] {
  const a = Math.min(s.held, s.demand.asha)
  const b = split
    ? Math.min(s.held - a, Math.max(0, s.demand.seva - s.other))
    : 0
  return (
    [
      { at: 'seva', n: b },
      { at: 'asha', n: a },
      { at: 'centre', n: s.held - a - b },
    ] as Stop[]
  ).filter((e) => e.n > 0)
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
  (s.stage === 'open' ? 30 : picked(s) ? 30 - s.released : 0) + s.returned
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
  const changed = () => {
    s.route = makePlan(s, false).filter((x) => x.at !== 'centre')
    s.stage = 'changed'
    s.rev++
  }
  if (a === 'help' && !s.help) {
    s.help = true
    log('Riya', 'Requested a call from dispatch.')
  } else if ((a === 'claim' || a === 'lose') && s.stage === 'open') {
    s.stage = a === 'claim' ? 'claimed' : 'lost'
    s.route = [{ at: 'asha', n: 30 }]
    log(
      s.stage === 'claimed' ? 'Riya' : 'Rahul',
      'Reserved KW-104 for Asha. 30 blankets set aside.',
    )
  } else if (
    a === 'pickup' &&
    s.stage === 'claimed' &&
    Number.isInteger(num) &&
    num >= 1 &&
    num <= 30
  ) {
    s.released = s.held = num
    s.route = [{ at: 'asha', n: num }]
    s.stage = 'driving'
    log(
      'Imran',
      num + ' blankets released to Riya. ' + (30 - num) + ' left at Udaan.',
    )
  } else if (
    a === 'recount' &&
    s.stage === 'driving' &&
    s.attempt === 0 &&
    s.route.length === 1 &&
    t.at === 'asha' &&
    Number.isInteger(num) &&
    num >= 0 &&
    num <= 99
  ) {
    s.demand.asha = num
    if (num < s.held) changed()
    log('Meera', 'Asha counted again. ' + num + ' blankets still needed.')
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
    advance()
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
