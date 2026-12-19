import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const b = await chromium.launch()
const origin = 'https://kindways.test'
const html = readFileSync('preview/KindWays.html', 'utf8')
const errors = []
try {
  const c = await b.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    permissions: ['geolocation'],
  })
  const p = await c.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(6000)
  await p.route('**/*', (r) => {
    if (r.request().url() === origin + '/?haldwani')
      return r.fulfill({ status: 200, contentType: 'text/html', body: html })
    errors.push('Unexpected outside request')
    return r.abort()
  })
  await p.goto(origin + '/?haldwani')
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const shot = async (name) =>
    p.screenshot({ path: 'preview/' + name + '.png', animations: 'disabled' })
  const stats = () => p.locator('.kwStats').innerText()
  await p.locator('.field').waitFor()
  await p.evaluate(() => document.fonts.ready)
  await shot('Haldwani')
  console.log('proposed', await stats())
  const { violations } = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  for (const v of violations)
    console.log(
      v.id,
      v.nodes.slice(0, 3).map((x) => x.target),
    )
  await click('Original')
  console.log('direct', await stats())
  assert.match(await stats(), /5.39 km/)
  await click('Proposed')
  await p.setViewportSize({ width: 1366, height: 800 })
  await shot('MapWide')
  await p.setViewportSize({ width: 320, height: 640 })
  await shot('MapSmall')
  await p.setViewportSize({ width: 390, height: 844 })
  const pin = p.locator('.kwGps')
  assert.equal(await pin.count(), 0)
  const walk = async (lat, longitude, accuracy = 5) =>
    c.setGeolocation({ latitude: lat, longitude, accuracy })
  await walk(29.177, 79.496)
  await click('Locate me')
  await pin.waitFor()
  const a = await stats()
  await shot('MapGps')
  await walk(29.17736, 79.49626)
  await p.waitForFunction(
    (t) => document.querySelector('.kwStats')?.innerText !== t,
    a,
  )
  const z = await stats()
  console.log('walk', a, z)
  assert.notEqual(a, z)
  await walk(29.17772, 79.49652)
  await p.waitForFunction(
    (t) => document.querySelector('.kwStats')?.innerText !== t,
    z,
  )
  console.log('continued', await stats())
  await click('Follow my location')
  await click('Expand map')
  await shot('MapFull')
  await click('Fit route')
  await click('Close full map')
  await click('Stop GPS')
  assert.equal(await pin.count(), 0)
  await walk(29.21, 79.51, 200)
  await click('Locate me')
  await p.getByText(/Weak GPS/).waitFor()
  await click('Stop GPS')
  await walk(30, 79)
  await click('Locate me')
  await p.getByText(/Outside the Haldwani/).waitFor()
  await c.clearPermissions()
  await c.grantPermissions([])
  await click('Locate me')
  await p.getByText(/Location blocked/).waitFor()
  await p.locator('.kwStatus').click()
  await click('Map info')
  await click('Close map information')
  assert.deepEqual(errors, [])
  assert.equal(violations.length, 0)
  console.log(
    'PASS field preview, routing, phone movement, permission refusal, poor accuracy, outside region, zero external requests',
  )
} finally {
  await b.close()
}
