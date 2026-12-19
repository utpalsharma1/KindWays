import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  act,
  fresh,
  makePlan,
  ref,
  start,
  gap,
  ordinary,
  replacements,
  openCase,
  available,
  unresolved,
  incoming,
  stale,
} from '../model.ts'
function journey(...actions) {
  let s = fresh()
  for (const [action, n] of actions) {
    s = act(s, action, n, ref(s))
    balanced(s)
  }
  return s
}
function balanced(s) {
  const reserved = ['claimed', 'lost'].includes(s.stage) ? 30 : 0
  assert.equal(
    available(s) +
      reserved +
      s.held +
      s.received.asha +
      s.received.seva +
      unresolved(s),
    30,
  )
  for (const k of ['seva', 'asha'])
    assert.ok(gap(s, k) >= 0 && incoming(s, k) <= s.demand[k])
}
test('a second claim is ignored and the losing view does not get a trip', () => {
  for (const a of ['claim', 'lose']) {
    const s = journey([a])
    assert.equal(available(s), 0)
    assert.equal(act(s, 'claim'), s)
    if (a === 'lose') assert.equal(act(s, 'pickup', 30), s)
  }
})
test('28 released, two remain on the shelf, two more needed', () => {
  const s = journey(['claim'], ['pickup', 28])
  assert.equal(available(s), 2)
  assert.equal(gap(s, 'asha'), 2)
})
test('proposed 20 is not incoming until acceptance', () => {
  const { s } = start('offer')
  assert.equal(incoming(s, 'seva'), 0)
  assert.equal(gap(s, 'seva'), 20)
  assert.equal(incoming(act(s, 'accept'), 'seva'), 20)
})
test('ABA change requires a fresh offer even after the number resets', () => {
  const { s } = start('offer')
  const changed = act(s, 'reserve')
  assert.deepEqual(
    makePlan(changed).map((x) => x.n),
    [5, 10, 15],
  )
  assert.ok(stale(changed))
  const back = act(changed, 'cancelOther')
  assert.deepEqual(makePlan(back), s.route)
  assert.equal(act(back, 'accept'), back)
  assert.equal(back.held, 30)
  assert.equal(act(act(back, 'propose'), 'accept').stage, 'driving')
})
test('both confirmation channels close the same reference once, including after a new stop opens', () => {
  for (const a of ['receive', 'phone']) {
    let s = act(act(start('offer').s, 'accept'), 'report')
    const old = ref(s)
    s = act(s, a, 20, old)
    balanced(s)
    assert.equal(s.held, 10)
    assert.equal(s.received.seva, 20)
    s = act(s, 'report')
    assert.equal(act(s, a === 'receive' ? 'phone' : 'receive', 10, old), s)
    s = act(s, 'receive', 10, ref(s))
    balanced(s)
    assert.equal(s.held, 0)
    assert.equal(s.stage, 'finished')
  }
})
test('25 confirmed, 5 in review, 5 can be replaced only after explicit closure', () => {
  const three = start('short').s
  const s = act(three, 'receive', 25, ref(three))
  assert.equal(gap(s, 'asha'), 0)
  const released = act(s, 'close', 0, s.cases[0].id)
  assert.equal(gap(released, 'asha'), 5)
  assert.equal(unresolved(released), 5)
  assert.equal(available(released), 0)
  balanced(released)
})
test('independent cases retain owners and closure decisions', () => {
  const s = start('shift').s
  const a = act(act(s, 'close', 0, s.cases[0].id), 'handoff', 0, s.cases[1].id)
  assert.deepEqual(
    a.cases.map((x) => [x.qty, x.released, x.owner]),
    [
      [5, true, 'Neha'],
      [2, false, 'Dev'],
    ],
  )
  balanced(a)
})
test('decline holds surplus through counted return', () => {
  let s = act(start('offer').s, 'decline')
  assert.deepEqual(
    s.route.map((x) => x.n),
    [10, 20],
  )
  s = act(s, 'report')
  s = act(s, 'receive', 10, ref(s))
  balanced(s)
  assert.equal(available(s), 0)
  assert.equal(act(s, 'return', 19), s)
  s = act(s, 'return', 20)
  assert.equal(available(s), 20)
  balanced(s)
})
test('quantities reconcile through every pickup size and changed shortage in demo range', () => {
  for (let i = 1; i <= 30; i++)
    for (let j = 0; j < i; j++)
      for (const b of [0, 15])
        for (const answer of ['accept', 'decline']) {
          let s = journey(['claim'], ['pickup', i], ['recount', j])
          s.other = b
          s = act(act(s, 'propose'), answer)
          assert.equal(
            s.route.reduce((n, t) => t.n + n, 0),
            i,
          )
          while (s.route.length) {
            const { at, n } = s.route[0]
            if (at === 'centre') s = act(s, 'return', n)
            else {
              s = act(s, 'report')
              s = act(s, 'receive', n, ref(s))
            }
            balanced(s)
          }
          assert.equal(s.stage, 'finished')
          assert.equal(s.held, 0)
        }
})
test('The actor stays Neha when Dev owns the assigned case', () => {
  const initial = start('shift').s
  const id = initial.cases[0].id
  const s = act(act(initial, 'handoff', 0, id), 'close', 0, id)
  assert.equal(s.events[0].who, 'Neha')
  assert.equal(s.events[0].assignedTo, 'Dev')
  assert.ok(s.events[0].minute > s.events[1].minute)
})
test('28 collected and 25 received splits the shortage into 2 ordinary and 3 protected', () => {
  let s = journey(['claim'], ['pickup', 28], ['report'])
  s = act(s, 'receive', 25, ref(s))
  assert.deepEqual(
    [
      ordinary(s, 'asha'),
      replacements(s, 'asha'),
      gap(s, 'asha'),
      unresolved(s),
    ],
    [2, 0, 2, 3],
  )
  s = act(s, 'close', 0, s.cases[0].id)
  assert.deepEqual(
    [
      ordinary(s, 'asha'),
      replacements(s, 'asha'),
      gap(s, 'asha'),
      unresolved(s),
    ],
    [2, 3, 5, 3],
  )
  balanced(s)
})
test('Recovery requires a physical count, keeps a separate approval, cannot duplicate', () => {
  for (const before of [true, false]) {
    let s = start('short').s
    s = act(s, 'receive', 25, ref(s))
    const id = s.cases[0].id
    if (before) s = act(s, 'close', 0, id)
    s = act(s, 'locate', 0, id)
    assert.equal(available(s), 0)
    assert.equal(act(s, 'recover', 4, id), s)
    assert.equal(act(s, 'recheck', 5, id), s)
    s = act(s, 'recover', 5, id)
    assert.equal(available(s), 5)
    assert.equal(gap(s, 'asha'), before ? 5 : 0)
    assert.equal(act(s, 'recover', 5, id), s)
    if (!before) s = act(s, 'close', 0, id)
    assert.equal(gap(s, 'asha'), 5)
    assert.equal(s.cases.some(openCase), false)
    balanced(s)
  }
})
test('Only an open original handover can be corrected, with no effect on a second case', () => {
  const a = start('shift').s
  const id = a.cases[0].id
  const t = act(a, 'escalate', 0, id)
  const blocked = act(t, 'close', 0, id)
  assert.equal(act(blocked, 'recheck', 5, id), blocked)
  const s = act(t, 'recheck', 5, id)
  assert.equal(s.received.seva, 20)
  assert.equal(s.demand.seva, 0)
  assert.equal(act(s, 'recheck', 5, id), s)
  assert.equal(unresolved(s), 2)
  assert.deepEqual(s.cases[1], a.cases[1])
  balanced(s)
})
