// Compare the app branding to Cognito's classic form in an isolated, inert visual test.
// No credentials or login form contents are saved.
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('preview', { recursive: true })
const site = process.env.KW_SITE
assert.ok(
  /^https:\/\/[a-z\d]+\.execute-api\.ap-south-1\.amazonaws\.com\/$/.test(site),
)
const html = await (await fetch(site)).text()
const client = html.match(/name="kw-client" content="([^"]+)"/)[1]
const host = html.match(/name="kw-host" content="([^"]+)"/)[1]
assert.equal(
  host,
  'https://kindways-' +
    new URL(site).hostname.split('.')[0] +
    '.auth.ap-south-1.amazoncognito.com',
)
const params = new URLSearchParams({
  client_id: client,
  response_type: 'code',
  scope: 'openid',
  redirect_uri: site,
  state: crypto.randomUUID(),
  code_challenge: Buffer.from(
    crypto.getRandomValues(new Uint8Array(32)),
  ).toString('base64url'),
  code_challenge_method: 'S256',
})
const f = await fetch(host + '/oauth2/authorize?' + params)
assert.ok(f.ok && new URL(f.url).origin === host)
const body = await f.text()
const styles = [...body.matchAll(/<link[^>]*href="([^"]+\.css[^"]*)"/g)].map(
  (m) => new URL(m[1].replaceAll('&amp;', '&'), host).href,
)
const sheets = await Promise.all(
  styles.map(async (url) => {
    assert.equal(new URL(url).protocol, 'https:')
    const resp = await fetch(url)
    assert.ok(resp.ok)
    console.log(new URL(url).pathname.split('/').at(-1), resp.status)
    return resp.text()
  }),
)
const folder = '../infra/branding/'
const css = readFileSync(folder + 'KindWays.css', 'utf8')
const browser = await chromium.launch()
try {
  const image = readFileSync(folder + 'KindWays.png')
  assert.ok(image.length < 100000 && css.length < 3000)
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await p.route('**/*', (r) => r.abort())
  const doc = body
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<link[^>]+>/gi, '')
  await p.setContent(doc)
  await p.evaluate(() => {
    document.querySelectorAll('form').forEach((f) => {
      f.inert = true
      f.removeAttribute('action')
    })
    document.querySelectorAll('input[type=hidden]').forEach((el) => el.remove())
  })
  for (const content of sheets) await p.addStyleTag({ content })

  const actual = await p
    .locator('.submitButton-customizable')
    .first()
    .evaluate((e) => getComputedStyle(e).backgroundColor)
  console.log('Hosted button', actual)

  const logos = await p
    .locator('img.logo-customizable')
    .evaluateAll((els) => els.map((el) => el.getAttribute('src')))
  assert.ok(logos.length, 'Expected the published logo')
  const url = new URL(logos[0], host)
  assert.ok(
    url.protocol === 'https:' &&
      (url.origin === host ||
        /\.(cloudfront\.net|amazonaws\.com|amazoncognito\.com)$/.test(
          url.hostname,
        )),
  )
  const res = await fetch(url)
  assert.ok(res.ok)
  const bytes = Buffer.from(await res.arrayBuffer())
  console.log('Live logo', bytes.length, 'matches source', bytes.equals(image))
  assert.ok(bytes.equals(image))
  await p.locator('img.logo-customizable').evaluateAll(
    async (els, src) => {
      for (const el of els) {
        el.src = src
        await el.decode()
      }
    },
    'data:image/png;base64,' + bytes.toString('base64'),
  )
  for (const [w, h] of [
    [320, 640],
    [390, 844],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    await p.screenshot({
      path: 'preview/Published-' + w + '.png',
      fullPage: true,
    })
    const info = await p.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      inputs: [...document.querySelectorAll('.inputField-customizable')]
        .filter((e) => e.clientHeight)
        .map((e) => e.getBoundingClientRect().height),
      radius: getComputedStyle(
        document.querySelector('.inputField-customizable'),
      ).borderRadius,
      submit: getComputedStyle(
        document.querySelector('.submitButton-customizable'),
      ).backgroundColor,
    }))
    console.log(w, info)
    assert.ok(
      info.width <= w &&
        info.inputs.length >= 2 &&
        info.inputs.every((h) => h >= 46),
    )
    assert.equal(info.radius, '10px')
    assert.equal(info.submit, 'rgb(89, 52, 202)')
  }
} finally {
  await browser.close()
}
