import { chromium } from '@playwright/test'
import { readFileSync, copyFileSync } from 'node:fs'

const out = process.env.KW_CAPTURE_DIR || 'captures'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1306, height: 944 } })
  const shots = ['centre', 'shelter', 'design-390'].map(
    (name) =>
      '<figure><img alt="" src="data:image/png;base64,' +
      readFileSync(out + '/' + name + '.png').toString('base64') +
      '"></figure>',
  )
  await page.setContent(
    '<style>body{margin:0;display:flex;background:#f1efea;gap:30px;justify-content:center;align-items:center;height:100vh}figure{margin:0;background:white;width:390px;height:844px;border-radius:28px;overflow:hidden;box-shadow:0 10px 25px #24173818,0 0 0 1px #27183f10}</style>' +
      shots.join(''),
  )
  await page.screenshot({ path: 'preview/Mobile.png' })
  for (const [file, target] of [
    ['design-1440', 'Route'],
    ['shift', 'Dispatch'],
  ]) {
    copyFileSync(out + '/' + file + '.png', 'preview/' + target + '.png')
  }
} finally {
  await browser.close()
}
