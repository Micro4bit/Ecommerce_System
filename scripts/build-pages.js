const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const output = path.join(root, '.local', 'pages')
const origin = new URL(process.env.WAREHOUSE_API_ORIGIN || 'http://127.0.0.1:3000')
const local = ['127.0.0.1', 'localhost'].includes(origin.hostname)
if (origin.href !== origin.origin + '/' ||
    (origin.protocol !== 'https:' && !(local && origin.protocol === 'http:')))
  throw new Error('WAREHOUSE_API_ORIGIN must be an HTTPS origin (HTTP permitted on localhost)')

fs.mkdirSync(output, { recursive: true })
fs.cpSync(path.join(root, 'public'), output, { recursive: true })
const assets = {
  'bootstrap/css/bootstrap.min.css': 'bootstrap/dist/css/bootstrap.min.css',
  'bootstrap/js/bootstrap.bundle.min.js': 'bootstrap/dist/js/bootstrap.bundle.min.js',
  'icons/bootstrap-icons.min.css': 'bootstrap-icons/font/bootstrap-icons.min.css',
  'icons/fonts': 'bootstrap-icons/font/fonts',
  'fonts/400.css': '@fontsource/noto-sans-thai/400.css',
  'fonts/600.css': '@fontsource/noto-sans-thai/600.css',
  'fonts/700.css': '@fontsource/noto-sans-thai/700.css',
  'fonts/files': '@fontsource/noto-sans-thai/files',
  'chart/chart.umd.js': 'chart.js/dist/chart.umd.js',
  'bootstrap/LICENSE': 'bootstrap/LICENSE',
  'icons/LICENSE': 'bootstrap-icons/LICENSE',
  'fonts/LICENSE': '@fontsource/noto-sans-thai/LICENSE',
  'chart/LICENSE.md': 'chart.js/LICENSE.md',
}
for (const [destination, source] of Object.entries(assets)) {
  const target = path.join(output, destination)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.cpSync(path.join(root, 'node_modules', source), target, { recursive: true })
}
const index = path.join(output, 'index.html')
fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace(
  'name="warehouse-api-origin" content=""',
  'name="warehouse-api-origin" content="' + origin.origin + '"',
).replace('<meta charset="utf-8" />',
  '<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'self\' ' +
  origin.origin + '; img-src \'self\' data:; font-src \'self\' data:; style-src \'self\' \'unsafe-inline\'; object-src \'none\'; base-uri \'none\'; form-action \'self\'" />',
))
