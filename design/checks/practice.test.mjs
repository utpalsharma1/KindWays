import assert from 'node:assert/strict'
import test from 'node:test'
import {
  create,
  claim,
  count,
  change,
  select,
  free,
  shelf,
  received,
  done,
  stock,
  scene,
  stops,
} from '../practice.ts'
import { ref, reserved, unresolved } from '../model.ts'

function balance(w) {
  assert.equal(
    free(w) +
      reserved(w.s) +
      w.s.held +
      received(w) +
      w.delivered +
      unresolved(w.s),
    w.supply,
  )
  assert.equal(shelf(w), free(w) + reserved(w.s))
  assert.ok(
    [free(w), ...w.need, w.s.held].every((n) => Number.isInteger(n) && n >= 0),
  )
  return w
}
test('each guest begins independently, works through all five requests and replenishes stock', () => {
  let w = create(),
    other = create()
  for (const [id, stop] of stops.entries()) {
    if (id === 2) {
      // Only ten remain for a request of fifteen. Exercise the cap before restocking.
      const capped = balance(claim(select(w, id), 'Riya'))
      assert.equal(reserved(capped.s), 10)
      assert.equal(free(capped), 0)
      const cancelled = balance(change(capped, 'cancelPickup'))
      assert.equal(free(cancelled), 10)
      w = stock(cancelled, 40)
    }
    w = balance(select(w, id))
    w = balance(claim(w, 'Rahul', true))
    assert.equal(w.driver, 'Rahul')
    assert.equal(claim(w, 'Riya'), w)
    assert.equal(w.log[0].actor, 'Riya')
    assert.equal(reserved(w.s), stop.need)
    w = balance(change(w, 'pickup', stop.need))
    w = balance(change(w, 'report'))
    const key = ref(w.s)
    w = balance(change(w, 'receive', stop.need, key))
    assert.equal(change(w, 'phone', stop.need, key), w)
    assert.equal(w.need[id], 0)
    assert.ok(done(w))
  }
  assert.equal(shelf(w), 0)
  assert.equal(received(w) + w.delivered, 100)
  w = select(count(w, 2, 18), 2)
  assert.equal(claim(w, 'Riya'), w)
  w = balance(claim(stock(w, 7), 'Riya'))
  assert.equal(reserved(w.s), 7)
  assert.equal(free(w), 0)
  assert.deepEqual(create(), other)
})
test('edited demand and counted returns preserve stock at every shelter and pickup size', () => {
  for (let id = 0; id < stops.length; id++) {
    for (let n = 1; n <= 30; n++) {
      let w = select(count(create(), id, 45), id)
      w = balance(claim(w, 'Riya'))
      w = balance(change(w, 'pickup', n))
      w = balance(count(w, id, 0))
      w = balance(change(w, 'propose'))
      w = balance(change(w, 'decline'))
      assert.deepEqual(w.s.route, [{ at: 'centre', n }])
      w = balance(change(w, 'return', n))
      assert.equal(free(w), 60)
      assert.ok(done(w))
    }
  }
})
test('two independent discrepancies keep the next round closed until physically settled', () => {
  let w = balance(scene('shift'))
  assert.equal(unresolved(w.s), 7)
  assert.equal(select(w, 3), w)
  for (const c of w.s.cases) {
    w = balance(change(w, 'handoff', 0, c.id))
    w = balance(change(w, 'close', 0, c.id))
    assert.equal(done(w), false)
    const previous = shelf(w)
    w = balance(change(w, 'locate', 0, c.id))
    assert.equal(shelf(w), previous)
    w = balance(change(w, 'recover', c.qty, c.id))
    assert.equal(shelf(w), previous + c.qty)
  }
  assert.ok(done(w))
  assert.equal(shelf(select(w, 3)), 37)
})
