import { chromium } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const published = process.argv.includes('--published')
const origin = published ? process.env.KW_SITE : 'https://kw.invalid/'
const local = readFileSync('preview/KindWays.html', 'utf8')
const headers = { 'content-type': 'text/html;charset=utf-8' }
let html = local.replace(
  '<head>',
  '<head><meta name="kw-client" content="local"><meta name="kw-host" content="https://fixture.invalid">',
)
if (published) {
  assert.match(
    origin,
    /^https:\/\/[a-z\d]+\.execute-api\.ap-south-1\.amazonaws\.com\/$/,
  )
  const response = await fetch(origin)
  assert.equal(response.status, 200)
  html = await response.text()
  headers['content-security-policy'] = response.headers.get(
    'content-security-policy',
  )
  assert.ok(headers['content-security-policy'])
  assert.ok(
    html.replace(/<meta name="kw-(client|host|community|community-host)" content="[^"]+">/g, '') ===
      local,
    'Published app must match local package',
  )
}
const browser = await chromium.launch({
  args: [
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--host-resolver-rules=MAP * ~NOTFOUND',
  ],
})
const requests = [],
  errors = [],
  issues = new Set()
try {
  for (const [width, height, need] of [
    [390, 844, 10],
    [1366, 768, 15],
    [320, 650, 20],
    [768, 1024, 10],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      offline: true,
      serviceWorkers: 'block',
      reducedMotion: width === 1366 ? 'no-preference' : 'reduce',
    })
    const p = await context.newPage()
    p.setDefaultTimeout(5000)
    p.on('pageerror', (e) => errors.push(e.message))
    await context.route('**/*', (route) => {
      const req = route.request()
      if (req.isNavigationRequest() && req.url().split('#')[0] === origin)
        return route.fulfill({ body: html, headers })
      requests.push(new URL(req.url()).pathname)
      return route.abort()
    })
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'geolocation', {
        get() {
          throw Error('Unexpected geolocation')
        },
      })
    })
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const click = async (name) => {
      await btn(name).click()
    }
    const view = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      )
      assert.ok(
        overflow <= 1,
        name + ' horizontal overflow ' + overflow + ' at ' + width,
      )
      if (width === 390 || width === 1366 || width === 320)
        await p.screenshot({
          path: 'preview/' + name + width + '.png',
          animations: 'disabled',
          fullPage: true,
        })
      if (width === 390 && !published) {
        const result = await new AxeBuilder({ page: p })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
        for (const v of result.violations)
          for (const node of v.nodes)
            issues.add(
              v.id +
                ' ' +
                node.target.join(' ') +
                ' ' +
                node.failureSummary.slice(0, 115),
            )
      }
    }
    await p.goto(origin)
    await btn('Sign in').waitFor()
    await view('Welcome')
    await click('Try a delivery')
    await btn('Run both claims').waitFor()
    await view('Start')
    await btn('Run both claims').focus()
    await p.keyboard.press('Enter')
    await p.getByText('Pickup taken', { exact: true }).waitFor()
    await p.getByText('Reserved', { exact: true }).waitFor()
    await view('Reserved')
    await click('Give Riya 30 blankets')
    await click(String(need))
    assert.match(
      await p.locator('.kwCountHint').innerText(),
      new RegExp(30 - need + ' left to place'),
    )
    await view('Recount')
    await click('Update need to ' + need)
    await click('Offer a stop at Seva')
    await btn('Accept extra stop').waitFor()
    await view('Detour')
    await click('View stop details for Seva Shelter')
    await p.locator('.kwPinNote').click()
    await click('Original')
    assert.equal(await p.locator('.kwStroke').count(), 1)
    await click('View proposed route')
    assert.equal(await p.locator('.kwStroke').count(), 2)
    await click('Expand map')
    await p.keyboard.press('Escape')
    await click('Accept extra stop')
    await click('Hand over ' + (30 - need))
    await view('Count')
    await click('Confirm ' + (30 - need) + ' received')
    await click('Hand over ' + need)
    await click('Confirm ' + need + ' received')
    await p.getByText('30/30', { exact: true }).waitFor()
    assert.deepEqual(await p.locator('.kwLedger b').allTextContents(), [
      String(30 - need),
      String(need),
    ])
    await view('Complete')
    await p.getByText('View activity').click()
    assert.equal(await p.locator('.kwEvent').count(), 11)
    await click('Try the other route')
    await click('Decline and return surplus')
    await click('Hand over ' + need)
    await click('Confirm ' + need + ' received')
    await click('Count ' + (30 - need) + ' back into stock')
    await p.getByText('30/30', { exact: true }).waitFor()
    assert.deepEqual(await p.locator('.kwLedger b').allTextContents(), [
      String(need),
      String(30 - need),
    ])
    await view('Return')
    await click('Start again')
    await click('Run both claims')
    await click('Previous step')
    await btn('Run both claims').waitFor()
    await click('Exit')
    await btn('Sign in').waitFor()
    assert.equal(p.url(), origin)
    assert.equal(
      await p.evaluate(() => sessionStorage.length + localStorage.length),
      0,
    )
    await p.evaluate(() => sessionStorage.setItem('kw.access', 'test-only'))
    await p.goto(origin + '#try')
    await p.reload()
    await btn('Run both claims').waitFor()
    await click('Run both claims')
    await p.reload()
    await btn('Run both claims').waitFor()
    assert.equal(
      await p.evaluate(() => sessionStorage.getItem('kw.access')),
      'test-only',
    )
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
    console.log('PASS', width, need, 'both routes, replay, exit, isolation')
    await context.close()
  }
  assert.deepEqual([...issues], [])
  console.log(
    'PASS no extra requests or page errors',
    published ? 'published bundle and CSP' : 'local bundle and WCAG checks',
  )
} finally {
  await browser.close()
}
