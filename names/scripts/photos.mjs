// names/scripts/photos.mjs
//
// Writes src/photos.json: the 123 photographs' file names, in slideshow order, taken
// from the exhibition's own file. The service needs nothing else from it, and a small
// list keeps the Worker small. `npm run photos -- --check` fails if the list is behind.

import { readFile, writeFile } from 'node:fs/promises'

const show = JSON.parse(await readFile(new URL('../../simulation-2/exhibitions/simulation-2.json', import.meta.url), 'utf8'))
const out = new URL('../src/photos.json', import.meta.url)
const text = `${JSON.stringify(show.slideshow.order, null, 1)}\n`
if (process.argv.includes('--check')) {
  if ((await readFile(out, 'utf8').catch(() => '')) !== text) { console.error('src/photos.json is behind the exhibition: run npm run photos'); process.exit(1) }
  console.log('src/photos.json matches the exhibition')
} else {
  await writeFile(out, text)
  console.log(`src/photos.json: ${show.slideshow.order.length} photographs`)
}
