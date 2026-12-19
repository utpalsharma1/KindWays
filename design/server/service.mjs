import { createHash } from 'node:crypto'
import {
  act,
  fresh,
  available,
  reserved,
  pickupStop,
  incoming,
  unresolved,
  openCase,
  ref,
} from '../model.ts'

const roles = {
  riya: 'volunteer',
  rahul: 'volunteer',
  imran: 'centre',
  meera: 'asha',
  arjun: 'seva',
  neha: 'dispatch',
}
const allowed = {
  volunteer: ['claim', 'cancelPickup', 'accept', 'decline', 'report', 'help'],
  centre: ['pickup', 'return', 'recover'],
  asha: ['recount', 'readyAsha', 'receive'],
  seva: ['receive', 'readySeva', 'recountSeva'],
  dispatch: [
    'propose',
    'phone',
    'close',
    'handoff',
    'locate',
    'escalate',
    'recheck',
    'again',
  ],
}
export class Denied extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
function requireThat(
  test,
  status = 409,
  message = 'The trip changed. Review the latest count.',
) {
  if (!test) throw new Denied(status, message)
}
export function identify(id, username) {
  requireThat(
    typeof id === 'string' && id.length > 0 && Object.hasOwn(roles, username),
    403,
    'This account has no assigned site.',
  )
  return {
    id,
    username,
    name: username[0].toUpperCase() + username.slice(1),
    role: roles[username],
  }
}
const fail = 'Invalid command.'
const keys = ['trip', 'lot', 'asha', 'seva', 'riya', 'rahul']
const blank = () => ({
  v: 0,
  round: 1,
  owner: null,
  driver: '',
  state: fresh(),
})
const pk = (key) => 'KW104#' + key
const locked = (s) => s.stage !== 'finished' || unresolved(s) > 0
function materialize(snapshot) {
  const { v, round, owner, driver, state } = snapshot
  const { demand, other, released, returned, ...trip } = state
  const held = reserved(state)
  return {
    trip: { round, owner, driver, ...trip },
    lot: { released, returned, reserved: held, available: available(state) },
    asha: { need: demand.asha, incoming: incoming(state, 'asha') },
    seva: { need: demand.seva, other, incoming: incoming(state, 'seva') },
    riya: { capacity: 30, busy: driver === 'Riya' && locked(state) },
    rahul: { capacity: 30, busy: driver === 'Rahul' && locked(state) },
  }
}
function hydrate(records) {
  if (records.every((x) => !x)) return blank()
  requireThat(
    records.every((x) => x && x.v === records[0]?.v),
    503,
    'Inventory unavailable. Try again.',
  )
  const [trip, lot, asha, seva] = records.map((x) => x.data)
  const { round, owner, driver, ...s } = trip
  return {
    v: records[0].v,
    round,
    owner,
    driver,
    state: {
      ...s,
      demand: { asha: asha.need, seva: seva.need },
      other: seva.other,
      released: lot.released,
      returned: lot.returned,
    },
  }
}
function validate(state) {
  const counts = [
    available(state),
    reserved(state),
    state.held,
    state.received.asha,
    state.received.seva,
    unresolved(state),
  ]
  requireThat(
    counts.every((n) => Number.isInteger(n) && n >= 0) &&
      counts.reduce((a, b) => a + b, 0) === 30,
    422,
    'Count does not balance.',
  )
  if (['driving', 'offer', 'receipt'].includes(state.stage)) {
    const assigned = state.route.reduce((sum, x) => sum + x.n, 0)
    requireThat(
      state.route.every((x) => Number.isInteger(x.n) && x.n > 0) &&
        (state.reviewAfterReceipt
          ? assigned <= state.held
          : assigned === state.held),
      422,
      'Invalid route count.',
    )
  }
  for (const site of ['asha', 'seva'])
    requireThat(
      incoming(state, site) <= state.demand[site],
      422,
      'Delivery exceeds the request.',
    )
}
function view(snapshot, user) {
  const { v, round, driver, owner } = snapshot
  let state = snapshot.state
  const mine = owner === user.id
  if (user.role === 'volunteer' && owner && !mine) {
    state = {
      ...fresh(),
      stage: 'lost',
      route: [],
      events: [
        {
          who: driver,
          minute: state.events[0].minute,
          what: 'Claimed KW-104.',
        },
      ],
    }
  }
  return {
    v,
    round,
    driver,
    me: { name: user.name, role: user.role, sessionKey: user.id },
    mine,
    state,
  }
}
function decode(body) {
  requireThat(
    body &&
      typeof body === 'object' &&
      !Array.isArray(body) &&
      Object.keys(body).every((k) =>
        ['id', 'action', 'v', 'n', 'key'].includes(k),
      ),
    400,
    fail,
  )
  const { id, action, v, n = 0, key = '' } = body
  requireThat(
    typeof id === 'string' &&
      /^[a-f0-9-]{36}$/i.test(id) &&
      Number.isSafeInteger(v) &&
      v >= 0 &&
      typeof action === 'string' &&
      Number.isInteger(n) &&
      n >= 0 &&
      n <= 99 &&
      typeof key === 'string' &&
      key.length <= 50,
    400,
    fail,
  )
  return { id, action, v, n, key }
}
function transition(last, user, cmd, records) {
  const { action: a, n, key, v } = cmd
  requireThat(
    allowed[user.role].includes(a),
    403,
    'Your account cannot perform this action.',
  )
  const before = last.state
  requireThat(
    v === last.v,
    409,
    a === 'claim' && last.owner
      ? 'This pickup is already taken.'
      : 'Your view changed. Please review the latest counts.',
  )
  if (a === 'again') {
    requireThat(before.stage === 'finished' && !before.cases.some(openCase))
    return { ...blank(), v: v + 1, round: last.round + 1 }
  }
  if (user.role === 'volunteer') {
    if (a === 'claim') {
      const capacity = (user.guard
        ? undefined
        : records[user.username === 'riya' ? 4 : 5]?.data) || {
        capacity: 30,
        busy: false,
      }
      const stop = pickupStop(before)
      requireThat(
        before.stage === 'open' &&
          !last.owner &&
          !capacity.busy &&
          stop.n > 0 &&
          capacity.capacity >= stop.n &&
          available(before) >= stop.n &&
          before.demand[stop.at] - incoming(before, stop.at) >= stop.n,
        409,
        'Pickup unavailable.',
      )
    } else
      requireThat(
        last.owner === user.id,
        403,
        'Only the assigned driver can change this trip.',
      )
  }
  if (a === 'receive' || a === 'phone') {
    requireThat(before.stage === 'receipt' && key === ref(before))
    if (a === 'receive')
      requireThat(
        before.route[0].at === user.role,
        403,
        'This receipt belongs to another shelter.',
      )
  }
  if (a === 'recount' || a === 'recountSeva') {
    const site = a === 'recount' ? 'asha' : 'seva'
    requireThat(
      before.demand[site] !== n,
      409,
      'This is already the latest count.',
    )
  }
  const state = act(before, a, n, key)
  requireThat(state !== before)
  // A shelter editing an open request never becomes its driver.
  const owner =
    a === 'claim' ? user.id : state.stage === 'open' ? null : last.owner
  const driver = a === 'claim' ? user.name : owner ? last.driver : ''

  const event = state.events[0]
  event.who = user.name
  event.what = event.what.replaceAll(
    'Riya',
    driver || last.driver || 'the driver',
  )
  event.at = new Date().toISOString()
  state.events = state.events.slice(0, 60)
  validate(state)
  return { state, v: v + 1, owner, driver, round: last.round }
}
const digest = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex')
export function service(db) {
  const read = () => db.read(keys.map(pk))
  return {
    async read(user) {
      return view(hydrate(await read()), user)
    },
    async send(user, payload) {
      const cmd = decode(payload)
      const cmdKey = pk('command#' + user.id + '#' + cmd.id)
      const hash = digest(cmd)
      function replay(item) {
        requireThat(
          item.hash === hash,
          409,
          'This request ID was used with different details.',
        )
        return item.result
      }
      const saved = await db.get(cmdKey)
      if (saved) return replay(saved)
      const records = await read()
      const last = hydrate(records)
      let next
      try {
        next = transition(last, user, cmd, records)
      } catch (err) {
        const retry = await db.get(cmdKey)
        if (retry) return replay(retry)
        throw err
      }
      const projected = materialize(next)
      const writes = keys.map((k) => ({
        pk: pk(k),
        v: next.v,
        data: projected[k],
      }))
      const result = {
        v: next.v,
        round: next.round,
        what:
          cmd.action === 'again'
            ? 'New practice delivery started.'
            : next.state.events[0].what,
      }
      const audit = {
        pk: pk('event#' + next.v),
        round: next.round,
        actor: user.id,
        who: user.name,
        action: cmd.action,
        key: cmd.key,
        n: cmd.n,
        at: new Date().toISOString(),
        ...result,
      }
      writes.push({ pk: cmdKey, hash, result }, audit)
      const scoped = (key) => pk('round#' + last.round + '#' + key)
      if (cmd.action === 'claim')
        writes.push({
          pk: scoped('reservation#' + next.v),
          actor: user.id,
          qty: reserved(next.state),
          site: next.state.route[0].at,
        })
      if (cmd.action === 'report')
        writes.push({
          pk: scoped('attempt#' + ref(next.state)),
          ...last.state.route[0],
          actor: user.id,
        })
      if (['receive', 'phone'].includes(cmd.action))
        writes.push({
          pk: scoped('receipt#' + cmd.key),
          qty: cmd.n,
          actor: user.id,
          site: last.state.route[0].at,
        })
      for (const c of next.state.cases)
        writes.push({ pk: scoped('case#' + c.id + '#' + next.v), ...c })
      if (cmd.action === 'again')
        writes.push({ pk: scoped('closed'), data: last })
      try {
        await db.commit(
          writes,
          last.v,
          keys.length,
          user.guard ? [user.guard] : [],
        )
      } catch (err) {
        const retry = await db.get(cmdKey)
        if (retry) return replay(retry)
        if (
          err.name === 'TransactionCanceledException' ||
          err.name === 'Conflict'
        )
          throw new Denied(
            409,
            'Someone updated this pickup. Check its current status.',
          )
        throw err
      }
      return result
    },
  }
}
