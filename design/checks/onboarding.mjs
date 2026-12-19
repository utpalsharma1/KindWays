// Offline browser test of the real web app and service logic with in-memory storage and synthetic identities.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { service, identify } from '../server/service.mjs'
import { directory } from '../server/members.mjs'
import { memory } from './store.mjs'
import assert from 'node:assert/strict'
const db = memory(),
  app = service(db),
  members = directory(db)
const home = 'https://kw.invalid/'
const html = readFileSync('preview/KindWays.html', 'utf8').replace(
  '<head>',
  '<head><meta name="kw-client" content="team"><meta name="kw-host" content="https://team.invalid"><meta name="kw-community" content="members"><meta name="kw-community-host" content="https://member.invalid">',
)
const errors = []
const browser = await chromium.launch({
  args: [
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--host-resolver-rules=MAP * ~NOTFOUND',
  ],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    offline: true,
    serviceWorkers: 'block',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => d.accept())
  page.setDefaultTimeout(3600)
  let signUp
  await page.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname
    if (url.origin === 'https://member.invalid' && path === '/signup') {
      signUp = url
      return route.fulfill({ body: 'test' })
    }
    if (url.origin + '/' !== home) {
      errors.push(url.origin)
      return route.abort()
    }
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: html })
    const name = req.headers().authorization?.slice(7)
    const member = path.startsWith('/community/')
    assert.equal(member, name === 'newcomer')
    const user = member ? await members.resolve(name) : identify(name, name)
    try {
      let json
      if (req.method() === 'GET')
        json = url.searchParams.has('members')
          ? await members.list(user)
          : user.access
            ? user
            : await app.read(user)
      else {
        const cmd = req.postDataJSON()
        if (cmd.action === 'apply')
          json = await members.apply(name, cmd, 'test@example.org')
        else if (cmd.action === 'approve')
          json = await members.decide(user, cmd)
        else json = await app.send(user, cmd)
      }
      return route.fulfill({ json })
    } catch (e) {
      errors.push(e.message)
      return route.fulfill({
        json: { error: e.message },
        status: e.status || 500,
      })
    }
  })
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => btn(name).click()
  const show = (t) => page.getByText(t, { exact: true }).first().waitFor()
  async function shot(name) {
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    )
    await page.screenshot({
      path: 'preview/P2' + name + '.png',
      fullPage: true,
    })
  }
  async function login(name) {
    await page.evaluate((name) => {
      sessionStorage.setItem(
        'kw.pool',
        name === 'newcomer' ? 'community' : 'team',
      )
      sessionStorage.setItem('kw.access', name)
    }, name)
    await page.reload()
    await btn('Sign out').waitFor()
  }
  async function count(action, n) {
    await click(action)
    await page.locator('#count').fill(String(n))
    await page.locator('dialog button.primary').click()
  }
  await page.goto(home)
  await btn('Create account').waitFor()
  await shot('Home')
  await click('Create account')
  await click('Continue to sign-up')
  assert.equal(signUp.searchParams.get('code_challenge_method'), 'S256')
  assert.equal(signUp.searchParams.get('client_id'), 'members')
  assert.equal(signUp.searchParams.get('scope'), 'openid email')
  await page.goto(home)
  await login('newcomer')
  await page.getByLabel('Display name').fill('Aditi')
  await page.getByRole('button', { name: /Volunteer Collect/ }).click()
  await shot('Request')
  await click('Request access')
  await show('Awaiting approval')
  assert.equal(await btn('Claim this pickup').count(), 0)
  await login('neha')
  await click('Team access')
  await btn('Approve').waitFor()
  await shot('Admin')
  await click('Approve')
  await btn('Remove access').waitFor()
  await login('newcomer')
  await click('Claim this pickup')
  await click('Confirm pickup claim')
  await show('Pickup reserved')
  await shot('Reserved')
  await login('meera')
  await btn('Ready to receive 30').waitFor()
  await shot('Ready')
  await click('Ready to receive 30')
  await page.getByText(/You marked the shelter ready/).waitFor()
  await login('imran')
  await count('Confirm pickup', 30)
  await page
    .getByText(/30 released to Aditi/)
    .first()
    .waitFor()
  await login('meera')
  await count('Update need', 10)
  await page.getByText(/Dispatch is reviewing/).waitFor()
  await login('neha')
  await click('Send route to Aditi')
  await click('Send for approval')
  await show('Awaiting Aditi')
  await login('newcomer')
  await click('Accept route')
  await page.getByRole('checkbox').check()
  await click('Confirm route')
  await btn('Report handover').waitFor()
  for (const [shelter, n] of [
    ['arjun', 20],
    ['meera', 10],
  ]) {
    await click('Report handover')
    await click('I handed over ' + n)
    await show('Awaiting receipt')
    await login(shelter)
    await count('Count & confirm', n)
    await page.getByText(n + ' received from KW-104', { exact: true }).waitFor()
    await login('newcomer')
  }
  await show('Deliveries complete')
  assert.deepEqual((await app.read(identify('i', 'imran'))).state.received, {
    asha: 10,
    seva: 20,
  })
  assert.deepEqual(errors, [])
  console.log(
    'PASS public signup redirect, request, approval, volunteer claim, readiness, pickup, recount, split, both confirmed receipts',
  )
} finally {
  await browser.close()
}
