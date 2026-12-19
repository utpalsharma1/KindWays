import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const libs = [
  '@fontsource-variable/plus-jakarta-sans',
  '@fontsource-variable/inter',
  'lucide-react',
  'react',
  'react-dom',
  'scheduler',
]
const notices = libs
  .map(
    (lib) =>
      lib + '\n' + readFileSync('node_modules/' + lib + '/LICENSE', 'utf8'),
  )
  .join('\n\n')
const page = readFileSync('dist/index.html', 'utf8')
const exportPage = page.replace(
  '</body>',
  () =>
    '<script type="text/plain" id="dependency-licenses">' +
    notices.replace(/<\/script/gi, '<\\/script') +
    '</script>\n</body>',
)
mkdirSync('preview', { recursive: true })
writeFileSync('preview/KindWays.html', exportPage)
