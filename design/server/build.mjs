import { build } from 'esbuild'
import { zipSync } from 'fflate'
import { writeFileSync, readFileSync } from 'node:fs'
const bundle = await build({
  entryPoints: ['server/index.mjs'],
  write: false,
  platform: 'node',
  target: 'node24',
  format: 'cjs',
  bundle: true,
  minify: true,
})
const page = readFileSync('preview/KindWays.html')
if (!page.includes('kw.oauth') || !page.includes('type="module"'))
  throw Error('Unexpected app output')
const zip = zipSync({
  'index.js': bundle.outputFiles[0].contents,
  'app.html': page,
})
writeFileSync('dist/kindways.zip', zip)
console.log('Packaged signed-in application', zip.length, 'bytes')
