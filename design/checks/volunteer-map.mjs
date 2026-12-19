// Offline check of map state transitions in the signed-in shell. No AWS calls.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { act, fresh, ref } from '../model.ts'
const browser = await chromium.launch({
  args: [
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
  ],
})
const html = readFileSync('preview/KindWays.html', 'utf8').replace(
  '<head>',
  '<head><meta name="kw-client" content="local"><meta name="kw-host" content="https://fixture.invalid">',
)
const origin = 'https://kw.invalid'
const errors = []
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    permissions: ['geolocation'],
    geolocation: { latitude: 29.1714, longitude: 79.4886, accuracy: 5 },
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => sessionStorage.setItem('kw.access', 'local-only'))
  let state = fresh(),
    v = 0
  function change(action, n = 0) {
    const next = act(state, action, n, ref(state))
    assert.notEqual(next, state, action)
    state = next
    v++
  }
  await p.route('**/*', (r) => {
    const req = r.request()
    if (req.url() === origin + '/')
      return r.fulfill({ contentType: 'text/html', body: html })
    if (req.url() === origin + '/state')
      return r.fulfill({
        json: {
          v,
          round: 1,
          state,
          me: { name: 'Riya', role: 'volunteer' },
          driver: 'Riya',
          mine: v > 0,
        },
      })
    if (req.url() === origin + '/commands') {
      const payload = req.postDataJSON()
      assert.ok(
        Object.keys(payload).every((k) =>
          ['id', 'action', 'v', 'n', 'key'].includes(k),
        ),
      )
      change(payload.action, payload.n)
      return r.fulfill({ json: { v, round: 1, what: 'Count saved' } })
    }
    errors.push('unexpected network request')
    return r.abort()
  })
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const shot = (name) => p.screenshot({ path: 'preview/' + name + '.png' })
  const load = async (name) => {
    await p.goto(origin)
    await p.getByText(name, { exact: true }).first().waitFor()
  }
  await load('Claim this pickup')
  await shot('PracticeOpen')
  await click('Locate me')
  await p.locator('.kwGps').waitFor()
  await shot('PracticeGPS')
  await click('Claim this pickup')
  await click('Confirm pickup claim')
  await p.getByText('Pickup reserved', { exact: true }).waitFor()
  assert.equal(await p.locator('.kwGps').count(), 0)
  change('pickup', 30)
  await load('Report handover')
  change('recount', 10)
  await load('The count changed')
  change('propose')
  await load('Accept route')
  await shot('PracticeOffer')
  await click('Accept route')
  await p.getByRole('checkbox').check()
  await click('Confirm route')
  for (const n of [20, 10]) {
    await p.getByText('Report handover', { exact: true }).waitFor()
    await click('Report handover')
    await p.locator('dialog button.primary').click()
    await p.waitForFunction(() => !document.querySelector('.field'))
    assert.equal(state.stage, 'receipt')
    change('receive', n)
    await load(n === 20 ? 'Report handover' : 'Deliveries complete')
  }
  assert.deepEqual(state.received, { asha: 10, seva: 20 })
  assert.equal(await p.locator('.kwGps').count(), 0)
  await click('Try the map')
  await click('Locate me')
  await p.locator('.kwGps').waitFor()
  await click('Close preview')
  assert.deepEqual(state.received, { asha: 10, seva: 20 })
  assert.equal(await p.locator('.kwGps').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline signed-in volunteer UI, GPS cleanup, pickup, changed demand, accepted split, 20 + 10 receipts',
  )
} finally {
  await browser.close()
}
