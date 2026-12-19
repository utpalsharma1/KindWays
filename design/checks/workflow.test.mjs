import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import {
  act,
  fresh,
  ref,
  available,
  incoming,
  reserved,
  unresolved,
  start,
} from '../model.ts'
import { service, identify } from '../server/service.mjs'
import { directory, verifiedEmail } from '../server/members.mjs'
import { memory } from './store.mjs'
const [r, h, i, m, a, d] = [
  'riya',
  'rahul',
  'imran',
  'meera',
  'arjun',
  'neha',
].map((name) => identify('test-' + name, name))
function setup() {
  const db = memory(),
    app = service(db),
    access = directory(db)
  const send = async (actor, action, n = 0, key = '', v) =>
    app.send(actor, {
      id: randomUUID(),
      action,
      n,
      key,
      v: v ?? (await app.read(actor)).v,
    })
  return { app, access, send, db }
}
const denies = (fn, status) => assert.rejects(fn, (e) => e.status === status)
test('site is enforced, ready is not receipt, reduced reservations and cancellation release stock', async () => {
  const { send, app } = setup()
  await send(m, 'recount', 23)
  assert.equal((await app.read(r)).driver, '')
  await send(r, 'claim')
  await denies(send(a, 'recount', 2), 403)
  await denies(send(m, 'pickup', 23), 403)
  await denies(send(m, 'receive', 23), 409)
  await send(m, 'readyAsha')
  let s = (await app.read(i)).state
  assert.deepEqual(
    [reserved(s), available(s), s.held, s.received.asha, s.ready.asha],
    [23, 7, 0, 0, 23],
  )
  await send(m, 'recount', 12)
  await denies(send(i, 'pickup', 23), 409)
  assert.equal((await app.read(i)).state.ready.asha, undefined)
  await denies(send(h, 'cancelPickup'), 403)
  await send(r, 'cancelPickup')
  await send(h, 'claim')
  await send(m, 'recount', 0)
  assert.equal((await app.read(i)).driver, '')
  await send(r, 'claim')
  await send(i, 'pickup', 20)
  await denies(send(r, 'cancelPickup'), 409)
  assert.equal((await app.read(i)).state.route[0].at, 'seva')
  await send(r, 'report')
  const key = ref((await app.read(a)).state)
  await denies(send(m, 'receive', 20, key), 403)
  await send(a, 'receive', 20, key)
  assert.equal((await app.read(i)).state.received.seva, 20)
})
test('two simultaneous claims, lost-response replay and a recount racing release', async () => {
  for (let round = 0; round < 20; round++) {
    const { app, send } = setup()
    const claim = { id: randomUUID(), v: 0, action: 'claim' }
    const pair = round % 2 ? [r, h] : [h, r]
    const results = await Promise.allSettled(
      pair.map((u) => app.send(u, claim)),
    )
    assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1)
    const index = results.findIndex((x) => x.status === 'fulfilled')
    assert.deepEqual(await app.send(pair[index], claim), results[index].value)
    await denies(app.send(pair[index], { ...claim, n: 1 }), 409)
    const tasks = [
      () => send(i, 'pickup', 30, '', 1),
      () => send(m, 'recount', 8, '', 1),
    ]
    if (round % 2) tasks.reverse()
    const changes = await Promise.allSettled(tasks.map((fn) => fn()))
    assert.equal(changes.filter((x) => x.status === 'fulfilled').length, 1)
    const s = (await app.read(i)).state
    assert.ok(
      (s.held === 30 && s.demand.asha === 30) ||
        (s.held === 0 && reserved(s) === 8),
    )
  }
})
test('changing either shelter invalidates an offer even if the old need returns', async () => {
  const { send, app } = setup()
  await send(r, 'claim')
  await send(i, 'pickup', 30)
  await send(m, 'recount', 10)
  await send(d, 'propose')
  const v = (await app.read(r)).v
  await send(a, 'recountSeva', 5)
  await send(a, 'recountSeva', 20)
  await denies(send(r, 'accept', 0, '', v), 409)
  await denies(send(r, 'accept'), 409)
  await send(d, 'propose')
  await send(r, 'accept')
  await send(r, 'report')
  await denies(send(a, 'recountSeva', 1), 409)
  await send(m, 'recount', 4)
  const key = ref((await app.read(a)).state)
  await send(a, 'receive', 20, key)
  await denies(send(d, 'phone', 20, key), 409)
  await denies(send(r, 'report'), 409)
  await send(d, 'propose')
  const s = (await app.read(r)).state
  assert.deepEqual(s.route, [
    { at: 'asha', n: 4 },
    { at: 'centre', n: 6 },
  ])
  await send(r, 'accept')
  await send(r, 'report')
  await send(m, 'receive', 4, ref((await app.read(m)).state))
  await send(i, 'return', 6)
  assert.equal(available((await app.read(i)).state), 6)
})
test('accepted routes survive later recounts without oversupply, double delivery or lost custody', () => {
  for (const site of ['recount', 'recountSeva'])
    for (const n of [0, 1, 5, 10, 15, 19, 20, 21, 30, 45, 99])
      for (const choice of ['accept', 'decline']) {
        let s = act(start('offer').s, 'accept')
        s = act(s, site, n)
        if (s.stage === 'changed') s = act(act(s, 'propose'), choice)
        const seen = new Set()
        while (s.route.length) {
          const t = s.route[0]
          assert.ok(!seen.has(t.at))
          seen.add(t.at)
          for (const k of ['asha', 'seva'])
            assert.ok(incoming(s, k) <= s.demand[k])
          if (t.at === 'centre') s = act(s, 'return', t.n)
          else {
            s = act(s, 'report')
            s = act(s, 'receive', t.n, ref(s))
          }
        }
        assert.equal(s.stage, 'finished')
        assert.equal(
          available(s) + s.received.seva + s.received.asha + unresolved(s),
          30,
        )
      }
})
test('verified identity, no coordinator self-approval, stale grants blocked, safe removal', async () => {
  const { access, send, app } = setup()
  const sub = 'new-volunteer'
  assert.deepEqual(await access.resolve(sub), { access: { status: 'new' } })
  await denies(
    access.apply(sub, { role: 'dispatch', name: 'X' }, 'test@example.org'),
    400,
  )
  await access.apply(
    sub,
    { role: 'volunteer', name: 'Sam' },
    'test@example.org',
  )
  const list = await access.list(d)
  const req = {
    action: 'approve',
    id: list.people[0].id,
    revision: list.revision,
  }
  assert.equal((await access.resolve(sub)).access.status, 'pending')
  await denies(access.list(m), 403)
  await denies(access.decide(m, req), 403)
  await access.decide(d, req)
  await denies(access.decide(d, req), 409)
  const user = await access.resolve(sub)
  await denies(send(user, 'pickup', 1), 403)
  await send(user, 'claim')
  const revoke = { ...req, action: 'revoke', revision: req.revision + 1 }
  await denies(access.decide(d, revoke), 409)
  await send(user, 'cancelPickup')
  await access.decide(d, revoke)
  assert.equal((await access.resolve(sub)).access.status, 'revoked')
  await denies(send(user, 'claim'), 409)
  assert.equal((await app.read(i)).driver, '')
})
test('email must be verified for the exact subject', async () => {
  const original = globalThis.fetch
  try {
    for (const [sub, verified] of [
      ['u', false],
      ['other', true],
      ['u', 'false'],
      ['u', true],
    ]) {
      globalThis.fetch = async () =>
        Response.json({
          sub,
          email_verified: verified,
          email: 'test@example.org',
        })
      const result = verifiedEmail(
        'https://example.invalid',
        'Bearer example',
        'u',
      )
      if (sub === 'u' && verified === true)
        assert.equal(await result, 'test@example.org')
      else await denies(result, 403)
    }
  } finally {
    globalThis.fetch = original
  }
})
