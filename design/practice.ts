import {
  act,
  fresh,
  ref,
  openCase,
  unresolved,
  reserved,
  type State,
  type Action,
  type Site,
} from './model.ts'

export const stops = [
  {
    name: 'Asha Night Shelter',
    contact: 'Meera',
    road: 'Bareilly Road',
    point: [2747, -1303],
    need: 30,
    priority: 'Urgent',
  },
  {
    name: 'Seva Shelter',
    contact: 'Arjun',
    road: 'Devalchor Road',
    point: [347, 633],
    need: 20,
    priority: 'High',
  },
  {
    name: 'Umeed Foundation',
    contact: 'Nisha',
    road: 'Kamalwaganja Road',
    point: [-2671, -1362],
    need: 15,
    priority: 'Normal',
  },
  {
    name: 'Sahara Shelter',
    contact: 'Kabir',
    road: 'Bareilly Road',
    point: [1968, 2486],
    need: 25,
    priority: 'High',
  },
  {
    name: 'Nayi Disha Centre',
    contact: 'Anu',
    road: 'Kaladhungi Road',
    point: [-1170, -3385],
    need: 10,
    priority: 'Normal',
  },
] as const
export type Driver = 'Riya' | 'Rahul'
export type Actor = Driver | 'Neha' | 'Imran' | number
export type World = {
  need: number[]
  supply: number
  delivered: number
  batch: number
  pair: Record<Site, number>
  driver?: Driver
  s: State
  log: { actor: string; what: string; batch: number }[]
}
export const who = (actor: Actor) =>
  typeof actor === 'number' ? stops[actor].contact : actor
export const title = (actor: Actor) =>
  typeof actor === 'number'
    ? stops[actor].name
    : actor === 'Imran'
      ? 'NGO · Udaan Centre'
      : actor === 'Neha'
        ? 'Coordinator'
        : 'Volunteer'
export const received = (w: World) => w.s.received.asha + w.s.received.seva
export const shelf = (w: World) =>
  w.supply - w.delivered - w.s.released + w.s.returned
export const free = (w: World) => shelf(w) - reserved(w.s)
export const qty = (w: World) => Math.min(30, free(w), w.need[w.pair.asha])
export const slot = (w: World, id: number) =>
  id === w.pair.asha ? 'asha' : id === w.pair.seva ? 'seva' : undefined
export const idFor = (w: World) => 'KW-' + w.batch
export const done = (w: World) =>
  w.s.stage === 'finished' && !w.s.cases.some(openCase)
export function work(w: World): Actor {
  const s = w.s,
    t = s.route[0]
  if (s.stage === 'claimed' || (s.stage === 'driving' && t.at === 'centre'))
    return 'Imran'
  if (s.stage === 'changed') return 'Neha'
  if (s.stage === 'receipt' && t.at !== 'centre') return w.pair[t.at]
  if (s.stage === 'finished' && !done(w))
    return s.cases.some((c) => c.status === 'located') ? 'Imran' : 'Neha'
  return w.driver ?? 'Riya'
}
function record(w: World, actor: Actor, what: string) {
  w.log = [{ actor: who(actor), what, batch: w.batch }, ...w.log].slice(0, 100)
  return w
}
export function select(w: World, id: number): World {
  if (!stops[id] || !(w.s.stage === 'open' || done(w))) return w
  const partner = w.need.findIndex((n, i) => i !== id && n > 0)
  const alt = partner >= 0 ? partner : id === 0 ? 1 : 0
  const s = fresh()
  s.demand = { asha: w.need[id], seva: w.need[alt] }
  s.events = [{ minute: 387, who: 'Imran', what: 'Ready' }]
  return {
    ...w,
    pair: { asha: id, seva: alt },
    driver: undefined,
    s,
    batch: w.batch + Number(done(w)),
    supply: w.supply,
    delivered: w.delivered + received(w),
  }
}
export function create(): World {
  return select(
    {
      s: fresh(),
      batch: 104,
      need: stops.map((x) => x.need),
      pair: { asha: 0, seva: 1 },
      supply: 60,
      delivered: 0,
      log: [],
    },
    0,
  )
}
export function stock(w: World, n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 99 || w.supply + n > 999) return w
  return record(
    { ...w, supply: w.supply + n },
    'Imran',
    'Added ' + n + ' blankets at Udaan.',
  )
}
export function count(w: World, id: number, n: number): World {
  if (!stops[id] || !Number.isInteger(n) || n < 0 || n > 99 || n === w.need[id])
    return w
  const role = slot(w, id)
  if (role && !done(w))
    return change(w, role === 'asha' ? 'recount' : 'recountSeva', n)
  const out = { ...w, need: [...w.need] }
  out.need[id] = n
  if (role) out.s = { ...w.s, demand: { ...w.s.demand, [role]: n } }
  return record(out, id, stops[id].name + ' now needs ' + n + '.')
}
export function claim(w: World, driver: Driver, both = false): World {
  if (w.s.stage !== 'open' || !qty(w)) return w
  // Use the shared claim transition with the physical quantity available in this exercise.
  const bounded = { ...w.s, demand: { ...w.s.demand, asha: qty(w) } }
  const s = act(bounded, 'claim')
  if (s === bounded) return w
  s.demand = { ...w.s.demand }
  const out = record(
    { ...w, s, driver },
    driver,
    'Reserved ' + reserved(s) + ' for ' + stops[w.pair.asha].name + '.',
  )
  if (!both) return out
  const other = driver === 'Riya' ? 'Rahul' : 'Riya'
  if (claim(out, other) !== out)
    throw Error('A second claim changed the reservation')
  return record(out, other, 'Second claim blocked. Only one reservation.')
}
export function change(w: World, a: Action, n = 0, key = ''): World {
  if (['claim', 'lose', 'reserve', 'cancelOther'].includes(a)) return w
  const s = act(w.s, a, n, key)
  if (s === w.s) return w
  const out = { ...w, s, need: [...w.need] }
  const primary = stops[w.pair.asha],
    secondary = stops[w.pair.seva]
  out.need[w.pair.asha] = s.demand.asha
  out.need[w.pair.seva] = s.demand.seva
  const event = s.events[0]
  let actor: Actor =
    (
      {
        Riya: w.driver || 'Riya',
        Meera: w.pair.asha,
        Arjun: w.pair.seva,
        Neha: 'Neha',
        Imran: 'Imran',
      } as Record<string, Actor>
    )[event.who] ?? 'Neha'
  let what = event.what.replace(
    /Asha Night Shelter|Seva Shelter|Riya|Meera|Arjun|KW-104/g,
    (k) =>
      ({
        'Asha Night Shelter': primary.name,
        'Seva Shelter': secondary.name,
        Riya: w.driver ?? 'Riya',
        Meera: primary.contact,
        Arjun: secondary.contact,
        'KW-104': idFor(w),
      })[k] ?? k,
  )
  if (a === 'pickup')
    what =
      'Released ' + n + ' to ' + w.driver + '. ' + shelf(out) + ' on the shelf.'
  if (a === 'cancelPickup')
    what = 'Cancelled before pickup. No stock left the centre.'
  if (s.stage === 'open') out.driver = undefined
  if (w.s.stage !== 'open' && s.stage === 'open') out.batch++
  if (
    shelf(out) + out.delivered + received(out) + s.held + unresolved(s) !==
      out.supply ||
    free(out) < 0
  )
    throw Error('Invalid practice count')
  return record(out, actor, what)
}
export const stories = [
  [
    'race',
    'Two volunteers, one pickup',
    'Run both claims and check the stock.',
  ],
  ['donation', 'A donation arrives', 'Asha now needs 10. Find a home for 20.'],
  [
    'closed',
    'Shelter closed',
    'Both approved stops are closed. Bring the load back.',
  ],
  ['missing', 'Five blankets missing', 'Riya reports 30. Meera counted 25.'],
  [
    'shift',
    'Shift change',
    'Hand off two separate cases without losing either count.',
  ],
] as const
export type Story = (typeof stories)[number][0]
export function scene(kind: Story) {
  let w = create()
  const go = (a: Action, n = 0) => {
    w = change(w, a, n, ref(w.s))
  }
  if (kind === 'race') return w
  w = claim(w, 'Riya')
  go('pickup', 30)
  if (kind === 'missing') {
    go('report')
    go('receive', 25)
    return w
  }
  if (kind === 'closed') {
    go('recountSeva', 0)
    go('recount', 0)
    return w
  }
  go('recount', 10)
  if (kind === 'shift') {
    go('propose')
    go('accept')
    go('report')
    go('receive', 15)
    go('report')
    go('receive', 8)
  }
  return w
}
