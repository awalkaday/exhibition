// names/scripts/photos.mjs
//
// Writes two small lists from the exhibition's own files, both in slideshow order:
//   src/photos.json  the 123 photographs' file names, the only things that can be named
//   src/marks.json   what each one shows, and the name it had before any was given online,
//                    for AIs that come through the connector (src/mcp.ts)
// `npm run photos -- --check` fails if either is behind.

import { readFile, writeFile } from 'node:fs/promises'

const show = JSON.parse(await readFile(new URL('../../simulation-2/exhibitions/simulation-2.json', import.meta.url), 'utf8'))
const order = show.slideshow.order
// The gallery's own list also knows the names that were placed by lot.
const gallery = JSON.parse(await readFile(new URL('../../simulation-2/public/data/gallery.json', import.meta.url), 'utf8'))
const marks = order.map((file, i) => {
  const p = gallery.photos[i]
  if (!p?.photo.endsWith(file)) throw new Error(`gallery.json is behind the exhibition at photograph ${i + 1}: run npm run build:gallery in simulation-2`)
  return { shows: p.alt ?? '', ...(p.name ? { name: p.name, by: p.by } : {}) }
})
let behind = false
for (const [file, list] of [['photos.json', order], ['marks.json', marks]]) {
  const out = new URL(`../src/${file}`, import.meta.url)
  const text = `${JSON.stringify(list, null, 1)}\n`
  if (process.argv.includes('--check')) {
    const ok = (await readFile(out, 'utf8').catch(() => '')) === text
    console[ok ? 'log' : 'error'](ok ? `src/${file} matches the exhibition` : `src/${file} is behind the exhibition: run npm run photos`)
    behind ||= !ok
  } else {
    await writeFile(out, text)
    console.log(`src/${file}: ${list.length} photographs`)
  }
}
if (behind) process.exit(1)
