// simulation-2/scripts/build-cards.mjs
//
// The pictures that social networks and chat apps show with a link: one 1200 x 630
// card per page, in ../assets/cards/, plus a 1280 x 640 one for the GitHub repository.
// Run by hand after changing a text or a picture, and commit the result:
//
//   npm run build:cards      (needs the Inter typeface installed)

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ASSETS = resolve(ROOT, '../assets')
const OUT = join(ASSETS, 'cards')
const W = 1200, H = 630
await mkdir(OUT, { recursive: true })
const show = JSON.parse(await readFile(join(ROOT, 'exhibitions/simulation-2.json'), 'utf8'))
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** Darkens the foot of a picture and writes two or three lines on it. */
const words = (small, big, under, w = W, h = H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stop-opacity="0"/><stop offset="0.72" stop-opacity="0.82"/><stop offset="1" stop-opacity="0.95"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <g font-family="Inter" fill="#fff"><text x="60" y="${h - 58 - 52 - big.length * 66}" font-size="30" fill="#ddd">${esc(small)}</text>
  ${big.map((l, i) => `<text x="60" y="${h - 58 - 52 - (big.length - 1 - i) * 66}" font-size="58" font-weight="700">${esc(l)}</text>`).join('')}
  <text x="60" y="${h - 50}" font-size="30" fill="#ddd">${esc(under)}</text></g></svg>`)
/** awalkaday.art and Hectolitre, joined by a hyphen. */
const pair = await sharp(join(ASSETS, 'awalkaday-hectolitre.svg')).resize(280).png().toBuffer()
const shade = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="340"><defs><radialGradient id="s" cx="1" cy="0" r="1"><stop offset="0.35" stop-opacity="0.8"/><stop offset="1" stop-opacity="0"/></radialGradient></defs><rect width="640" height="340" fill="url(#s)"/></svg>')
const logos = (w = W) => [{ input: shade, left: w - 640, top: 0 }, { input: pair, left: w - 280 - 50, top: 44 }]
const write = async (name, image) => writeFile(join(OUT, name), await image.jpeg({ quality: 84, mozjpeg: true }).toBuffer())

const evening = join(ASSETS, 'trait-dunion-evening.jpg')
const title = ['Born of many marks,', 'Named by few minds']
await write('room.jpg', sharp(evening).resize(W, H).linear(1.25, 6).composite([{ input: words('Simulation #2', title, 'Walk into the virtual room · exhibition.awalkaday.art') }, ...logos()]))
await write('github.jpg', sharp(evening).resize(1280, 640).linear(1.25, 6).composite([{ input: words('Simulation #2', title, 'exhibition.awalkaday.art', 1280, 640) }, ...logos(1280)]))

// Eighteen marks, side by side. The white mount around each photograph is cut away.
const COLS = 6, ROWS = 3, cw = W / COLS, ch = H / ROWS
const picks = [3, 8, 10, 11, 21, 34, 39, 45, 46, 54, 55, 57, 61, 67, 75, 76, 81, 50]
const tiles = await Promise.all(picks.map(async (n, i) => {
  const mounted = await sharp(join(ROOT, 'public/photos', show.slideshow.order[n - 1])).extract(show.crop).toBuffer()
  const { data } = await sharp(mounted).trim({ threshold: 30 }).toBuffer({ resolveWithObject: true })
  return { input: await sharp(data).resize(cw, ch, { fit: 'cover' }).toBuffer(), left: (i % COLS) * cw, top: Math.floor(i / COLS) * ch }
}))
const wall = await sharp({ create: { width: W, height: H, channels: 3, background: '#111' } }).composite(tiles).png().toBuffer()
await write('list.jpg', sharp(wall).composite([{ input: words('Simulation #2', ['123 marks left by strangers.', 'Give one a name.'], 'exhibition.awalkaday.art') }]))

await write('documentation.jpg', sharp(join(ROOT, 'public/documentation/044.jpg')).resize(W, H, { fit: 'cover' })
  .composite([{ input: words('Simulation #2, as it stood', ["Trait d'Union, Hectolitre, Brussels"], 'September 2026 · exhibition.awalkaday.art') }, ...logos()]))

// This photograph already carries its title, in the artist's hand.
const first = await sharp(resolve(ROOT, '../Simulation-1/1697c518-3d27-4ba0-8aa8-b421f836d10f.jpg')).metadata()
const s = first.width
await write('simulation-1.jpg', sharp(resolve(ROOT, '../Simulation-1/1697c518-3d27-4ba0-8aa8-b421f836d10f.jpg'))
  .extract({ left: Math.round(s * 0.2), top: Math.round(s * 0.3425), width: Math.round(s * 0.6), height: Math.round(s * 0.315) }).resize(W, H))
console.log(`cards written to ${OUT}`)
