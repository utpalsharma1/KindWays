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
    html.replace(
      /<meta name="kw-(client|host|community|community-host)" content="[^"]+">/g,
      '',
    ) === local,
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

    const tap = async (re) =>
      p.getByRole('button', { name: re }).first().click()
    const tools = async (re) => {
      if (width <= 880) await click('Demo tools')
      await tap(re)
    }
    const fill = async (n, button) => {
      await p.locator('#pgCount').fill(String(n))
      await tap(button)
    }
    const openScenario = async (re) => {
      await tap(/^Scenarios/)
      await tap(re)
    }
    await p.goto(origin)
    await view('PlayHome')
    await btn('Explore demo').focus()
    await p.keyboard.press('Enter')
    await btn('Try both claims').waitFor()
    await view('PlayStart')
    await click('Try both claims')
    await view('PlayRace')
    await click('Undo last demo action')
    await click('Try both claims')
    await tap(/Confirm pickup/)
    await click('Change need as Meera')
    await tap(/Try a donation/)
    await tap(/Save request/)
    await view('PlayRoute')
    await click('Original')
    await click('Proposed')
    await click('Send route to Riya')
    await click('Accept route')
    for (const n of [20, 10]) {
      await click('Report handover of ' + n)
      await tap(/Confirm receipt/)
    }
    await p.getByText('30 of 30 accounted for', { exact: true }).waitFor()
    await click('Choose another request')
    await view('PlayQueue')
    await p.getByRole('button', { name: 'View pickup' }).last().click()
    await tap(/Switch role/)
    await tap(/Rahul Volunteer/)
    await click('Claim as Rahul')
    await tap(/Confirm pickup/)
    await click('Report handover of 10')
    await tap(/Confirm receipt/)
    await p.getByText('10 of 10 accounted for', { exact: true }).waitFor()
    if (width === 390 || width === 1366) {
      await openScenario(/A donation arrives/)
      await click('Send route to Riya')
      await click('Decline extra stop')
      await click('Report handover of 10')
      await tap(/Confirm receipt/)
      await click('Count back 20')
      await p.getByText(/10 received by shelters · 20 returned/).waitFor()
      await openScenario(/Shelter closed/)
      await click('Send route to Riya')
      await click('Accept route')
      await click('Count back 30')
      await p.getByText(/0 received by shelters · 30 returned/).waitFor()
      await openScenario(/Five blankets missing/)
      await tap(/Review C/)
      await tap(/Found with/)
      await click('Count back 5')
      await tap(/Review C/)
      await tap(/Authorize replacement of/)
      await p.getByText('30 of 30 accounted for', { exact: true }).waitFor()
      await openScenario(/Shift change/)
      await view('PlayShift')
      await tap(/Review C/)
      await click('Hand off to Dev')
      await p.getByText(/under review · Dev/).waitFor()
      await tools(/^Reset/)
      await click('Reset demo')
      await tools(/^Requests/)
      await click('Add stock')
      await fill(30, /Add stock/)
      await p.getByText('90 blankets', { exact: true }).waitFor()
      await tools(/^Requests/)
      await click('Edit as Nisha')
      await fill(21, /Save request/)
      await p.getByText('Umeed Foundation', { exact: true }).first().waitFor()
      await click('Claim as Riya')
      await tap(/Confirm pickup/)
      await click('Report handover of 21')
      await tap(/Confirm receipt/)
      await p.getByText('21 of 21 accounted for', { exact: true }).waitFor()
    }
    await click('Exit')
    await btn('Sign in').waitFor()
    assert.equal(p.url(), origin)
    assert.equal(
      await p.evaluate(() => sessionStorage.length + localStorage.length),
      0,
    )
    await p.evaluate(() => sessionStorage.setItem('kw.access', 'test-only'))
    await p.goto(origin + '#demo')
    await p.reload()
    await click('Try both claims')
    await p.reload()
    await btn('Try both claims').waitFor()
    assert.equal(
      await p.evaluate(() => sessionStorage.getItem('kw.access')),
      'test-only',
    )
    assert.deepEqual(requests, [])
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      width,
      'guest workflow, repeated deliveries and isolation',
    )
    await context.close()
  }
  assert.deepEqual([...issues], [])
} finally {
  await browser.close()
}
