import { mkdirSync } from 'node:fs'
const out = process.env.KW_CAPTURE_DIR || 'captures'
mkdirSync(out, { recursive: true })
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(pathToFileURL(resolve('preview/KindWays.html')).href)
  const shot = async (n) =>
    p.screenshot({
      style: '.toast{visibility:hidden}',
      path: out + '/' + n + '.png',
      fullPage: true,
      animations: 'disabled',
    })
  const check = async (n) => {
    const { violations } = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze()
    console.log(
      n,
      JSON.stringify(
        violations.map((v) => [v.id, v.nodes.map((x) => x.target).slice(0, 4)]),
      ),
    )
    if (violations.length) errors.push(n + ' AXE')
  }
  const click = async (name) =>
    p.getByRole('button', { name, exact: typeof name === 'string' }).click()
  const wait = async (t) => p.getByText(t, { exact: true }).first().waitFor()
  const modal = async (n) => p.locator('dialog button.primary').click()
  const confirmPlan = async (n) => {
    await click(n)
    await p.getByRole('checkbox').check()
    await modal()
  }
  const num = async (n, v) => {
    await click(n)
    await p.locator('#count').fill(String(v))
    await modal()
  }
  const scenario = async (name) => {
    await click('Demo scenarios')
    await click(name)
  }
  const width = async (width, height) => p.setViewportSize({ width, height })
  await check('offer')
  assert.equal(
    await p
      .locator('.flowLine')
      .first()
      .evaluate((el) => el.getAnimations().length),
    0,
  )
  await click('View stop details for Asha Night Shelter')
  await wait('Arrive 9 minutes before closing.')
  await check('stop details')
  await shot('details')
  await p.keyboard.press('Escape')
  await click('Details for Seva Shelter')
  await wait('Arrive 13 minutes before closing.')
  await click('Back to route')
  await click('Original')
  await wait('Your original trip')
  await click('See proposed route')
  await click('Accept route')
  await check('parked')
  await shot('decision')
  await p.keyboard.press('Escape')
  await confirmPlan('Accept route')
  await shot('leg')
  await check('leg')
  for (const [site, n] of [
    ['Seva Shelter', 20],
    ['Asha Night Shelter', 10],
  ]) {
    await click('Report handover')
    await modal()
    await click('Confirm as ' + site)
    await num('Count & confirm', n)
    await click('View as Volunteer')
  }
  await wait('Deliveries complete')
  console.log('PASS split delivery')
  await scenario(/One bundle/)
  await click(/Rahul claims first/)
  await wait('Pickup taken')
  await click('Restart pickup demo')
  await click('Claim this pickup')
  await modal()
  await click('Confirm as the centre')
  await shot('centre')
  await check('centre')
  await num('Confirm pickup', 30)
  await click('View as Volunteer')
  await click('Update need as Asha')
  await shot('shelter')
  await check('shelter')
  await num('Update need', 10)
  await click('View as Coordinator')
  await click('Send route to Riya')
  await modal()
  await click('View as Volunteer')
  await confirmPlan('Decline')
  await click('Report handover')
  await modal()
  await click(/Confirm as Asha/)
  await num('Count & confirm', 10)
  await click('View as Volunteer')
  await click('Count return as centre')
  await num('Count returned blankets', 20)
  await click('View as Volunteer')
  await wait('Deliveries complete')
  console.log('PASS claim, recount, decline and return')
  await scenario(/A disputed/)
  await num('Count & confirm', 25)
  await click('View as Coordinator')
  await check('review')
  await confirmPlan('Review replacement')
  await wait('Replacement allowed. Search still open.')
  await click('Resolve discrepancy')
  await confirmPlan('Found with Riya')
  await click('Count return as centre')
  await num('Count recovered blankets', 5)
  await wait('5')
  await click('Activity')
  await check('activity')
  await p
    .getByText(/Counted 5 back into stock/)
    .first()
    .waitFor()
  await width(1366, 880)
  await scenario(/Shift change/)
  await check('shift')
  await shot('shift')
  await p.getByRole('button', { name: 'Hand off to Dev' }).first().click()
  await click('Assign to Dev')
  await p.getByRole('button', { name: /Asha 2/ }).click()
  assert.equal(
    await p.getByRole('button', { name: 'Hand off to Dev' }).count(),
    1,
  )
  await scenario(/A disputed/)
  await click(/Switch demo view, Meera/)
  await click(/Coordinator.*Neha/)
  await num('Record verified call', 25)
  await wait('5 missing')
  assert.equal(
    await p.getByRole('button', { name: 'Record verified call' }).count(),
    0,
  )
  console.log('PASS handoff and verified call')
  await width(360, 740)
  await scenario(/An outdated/)
  await wait('Offer expired')
  await click('Review as coordinator')
  await click(/Other driver cancels/)
  await click(/Switch demo view, Neha/)
  await click(/Volunteer.*Riya/)
  await wait('Offer expired')
  await click('Demo scenarios')
  await click('Simulate lost connection')
  await click('Review as coordinator')
  assert.ok(
    await p.getByRole('button', { name: 'Send route to Riya' }).isDisabled(),
  )
  await click('Reconnect')
  await scenario(/A new stop/)
  await click('Demo scenarios')
  await click('Simulate map failure')
  await wait('Map unavailable')
  await wait('Seva Shelter')
  await click('Details for Asha Night Shelter')
  await wait('Arrive 9 minutes before closing.')
  await click('Back to route')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await scenario(/A new stop/)
  await click('Original')
  await click('Proposed')
  assert.equal(await p.locator('.flowLine').count(), 2)
  assert.ok(
    await p
      .locator('.flowLine')
      .first()
      .evaluate((el) =>
        el.getAnimations().some((x) => x.animationName === 'traceLeg'),
      ),
  )
  await p.waitForTimeout(1400)
  assert.equal(
    await p
      .locator('.flowLine')
      .last()
      .evaluate((el) => getComputedStyle(el).opacity),
    '0',
  )
  console.log('PASS recovery, stop details, map fallback and reduced motion')
  console.log('PASS replacement, stale offer, offline, list fallback')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
