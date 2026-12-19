import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  reducedMotion: 'no-preference',
})
await page.goto(pathToFileURL(resolve('preview/KindWays.html')).href)
await page.evaluate(() => document.fonts.ready)
const fps = 24
const processVideo = spawn(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    String(fps),
    '-vcodec',
    'png',
    '-i',
    'pipe:0',
    '-an',
    '-vcodec',
    'libx264',
    '-threads',
    '3',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    'preview/Route-demo.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const output = once(processVideo, 'exit')
const frame = async (img) => {
  if (!processVideo.stdin.write(img)) await once(processVideo.stdin, 'drain')
}
const tap = async (name) => {
  await page.getByRole('button', { name, exact: true }).tap()
}
async function clip(seconds, hold) {
  const n = Math.ceil(seconds * fps)
  let img
  for (let i = 0; i <= n; i++) {
    await page.evaluate(
      (t) => {
        for (const a of document.getAnimations()) {
          if (a instanceof CSSAnimation) {
            a.pause()
            a.currentTime = t
          }
        }
      },
      (1000 * i) / fps,
    )
    img = await page.screenshot()
    await frame(img)
  }
  for (let i = 0; i < fps * hold; i++) await frame(img)
}
try {
  await tap('Original')
  await clip(0.85, 1.25)
  await tap('Proposed')
  await clip(1.35, 1.25)
  await tap('View stop details for Asha Night Shelter')
  await clip(0.3, 1.75)
  await tap('Back to route')
  await clip(0.1, 1)
} finally {
  processVideo.stdin.end()
  await browser.close()
}
if ((await output)[0] !== 0) throw Error('Encoding failed')
console.log('Route-demo.mp4 created')
