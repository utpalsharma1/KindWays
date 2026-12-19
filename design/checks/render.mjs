import { mkdirSync } from 'node:fs'
const out = process.env.KW_CAPTURE_DIR || 'captures'
mkdirSync(out, { recursive: true })
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
page.on('pageerror', (e) => console.log(e.message))
await page.goto(pathToFileURL(resolve('preview/KindWays.html')).href)
for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [360, 740],
  [320, 640],
  [1024, 768],
  [768, 1024],
  [1366, 768],
]) {
  await page.setViewportSize({ width, height })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: out + '/design-' + width + '.png' })
  if (await page.evaluate(() => document.body.scrollWidth > window.innerWidth))
    throw Error('Overflow ' + width)
  console.log(
    width,
    await page.evaluate(() => [
      document.body.scrollWidth,
      document.body.scrollHeight,
      document.querySelector('.panel')?.scrollHeight,
    ]),
  )
}
await browser.close()
