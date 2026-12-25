// simulation-2/scripts/build-gallery.mjs
//
// Puts a show in a room. Reads exhibitions/<show>.json and rooms/<room>.json and
// writes what the app loads: public/data/gallery.json, the texture atlas of what
// hangs on the walls, the room's own pictures, and one small picture per
// photograph for the list version. Then the same show in French and Dutch,
// gallery.fr.json and gallery.nl.json, from exhibitions/<show>.fr.json and .nl.json:
// only their words differ.
//
//   npm run build:gallery                        (exhibitions/simulation-2.json)
//   npm run build:gallery -- exhibitions/x.json

import { access, copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, 'public/data')
const PHOTOS = join(ROOT, 'public/photos')
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'))
const fail = (msg) => { console.error(`build-gallery: ${msg}`); process.exit(1) }
const round = (n) => Math.round(n * 1e4) / 1e4
/**
 * A picture's address with a version drawn from its contents. The same name with other
 * contents would go on showing the old picture to whoever has been here before.
 */
const versioned = async (file) => `${file}?v=${createHash('sha256').update(await readFile(join(ROOT, 'public', file))).digest('hex').slice(0, 8)}`
const hex = (c) => Number.parseInt(c.slice(1), 16)

const show = await readJson(resolve(ROOT, process.argv[2] ?? 'exhibitions/simulation-2.json'))
const room = await readJson(join(ROOT, 'rooms', `${show.room}.json`))
const PICTURES = join(ROOT, 'rooms', room.id)
const { width: W, depth: D, height: H } = room

for (const d of ['prints', 'room']) {
  await rm(join(DATA, d), { recursive: true, force: true })
  await mkdir(join(DATA, d), { recursive: true })
}
for (const f of await readdir(DATA)) if (/^atlas-.*\.jpg$/.test(f)) await rm(join(DATA, f))

// ---- the photographs, in slideshow order ----
const files = new Set((await readdir(PHOTOS)).filter((f) => /\.jpe?g$/i.test(f)))
const { order, ...slideshow } = show.slideshow
if (new Set(order).size !== order.length) fail('a photograph is in the slideshow order twice')
for (const f of [...order, ...Object.keys(show.names), ...Object.keys(show.descriptions)]) if (!files.has(f)) fail(`no such photo: ${f}`)
// Names nobody can place yet are drawn by lot among the photographs without one.
// Each name goes where its hash comes out lowest, so adding a name elsewhere
// does not reshuffle the rest.
const names = { ...show.names }
for (const name of show.lots?.names ?? []) {
  const draw = (f) => createHash('sha256').update(`${show.lots.seed} ${name} ${f}`).digest('hex')
  const [winner] = order.filter((f) => !names[f]).sort((a, b) => (draw(a) < draw(b) ? -1 : 1))
  if (winner) names[winner] = { name, by: 'visitor', how: 'lot' }
}
const photos = []
for (const [i, file] of order.entries()) {
  const thumb = `data/prints/${String(i + 1).padStart(3, '0')}.jpg`
  const image = sharp(join(PHOTOS, file))
  await (show.crop ? image.extract(show.crop) : image).resize(640).jpeg({ quality: 76, mozjpeg: true }).toFile(join(ROOT, 'public', thumb))
  photos.push({ photo: `photos/${file}`, thumb: await versioned(thumb), alt: show.descriptions[file], ...names[file] })
}

// ---- what can be walked up to: the sheets, the label, the projection ----
const OFF = 0.012
const paintings = show.hangings.map((h, i) => {
  // `along` is measured from the corner where the two hanging walls meet.
  const at = h.wall === 'first' ? { x: OFF, z: h.along, yaw: Math.PI / 2 } : { x: h.along, z: OFF, yaw: 0 }
  if (h.along - h.w / 2 < 0) fail(`${h.slug} runs into the corner`)
  return {
    project: i + 1, slug: h.slug, name: h.name, artist: show.artist, year: 2026, room: room.id, ...at,
    y: h.y, w: h.w, h: h.h, tile: i, bare: true, alt: h.text, photo: h.image,
    kind: h.kind, what: h.what, transcript: h.transcript, names: h.names,
  }
})
const s = room.screen
paintings.unshift({
  project: paintings.length + 1, slug: 'slideshow', name: slideshow.name, artist: show.artist, year: show.year, room: room.id,
  // The lit square in the middle of the screen: what a visitor steps up to.
  x: s.x, y: s.y, z: round(D - 0.14), yaw: Math.PI, w: s.h * 0.95, h: s.h * 0.95, tile: paintings.length, bare: true, slideshow: true,
})

// ---- atlas ----
const SIZE = 4096, COLS = 3, GUTTER = 8, CELL = Math.floor(SIZE / COLS), TILE = CELL - 2 * GUTTER
if (show.hangings.length + 1 > COLS * COLS) fail(`at most ${COLS * COLS - 1} things can hang on the walls`)
const layers = await Promise.all(show.hangings.map(async (h, i) => ({
  // Filled to the tile's edge: the engine crops each tile to the hanging's own proportions.
  input: await sharp(join(PICTURES, `${h.image}.jpg`)).resize(
    Math.round(h.w >= h.h ? TILE : (TILE * h.w) / h.h), Math.round(h.w >= h.h ? (TILE * h.h) / h.w : TILE), { fit: 'fill' }).toBuffer(),
  left: Math.round((i % COLS) * CELL + GUTTER + (h.w >= h.h ? 0 : (TILE * (1 - h.w / h.h)) / 2)),
  top: Math.round(Math.floor(i / COLS) * CELL + GUTTER + (h.w >= h.h ? (TILE * (1 - h.h / h.w)) / 2 : 0)),
})))
const sheet = await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#d8d0c6' } }).composite(layers).png().toBuffer()
await sharp(sheet).jpeg({ quality: 86, mozjpeg: true }).toFile(join(DATA, 'atlas-0.jpg'))
await sharp(sheet).resize(SIZE / 2).jpeg({ quality: 84, mozjpeg: true }).toFile(join(DATA, 'atlas-0-small.jpg'))
const pictures = {}
for (const f of await readdir(PICTURES)) {
  await copyFile(join(PICTURES, f), join(DATA, 'room', f))
  pictures[f.replace(/\.jpg$/, '')] = await versioned(`data/room/${f}`)
}
for (const p of paintings) if (p.photo) p.photo = pictures[p.photo]
const atlas = async (f) => (await versioned(`data/${f}`)).replace('data/', '')

// The soundscape plays once its file is there; until then the room credits it and links to it.
const laptop = show.laptop && { ...show.laptop, src: await versioned(show.laptop.src), poster: await versioned(show.laptop.poster) }
if (laptop?.sound) {
  const { src, ...credit } = laptop.sound
  const here = await access(join(ROOT, 'public', src)).then(() => true, () => false)
  laptop.sound = here ? { ...credit, src: await versioned(src) } : credit
  if (!here) console.warn(`build-gallery: no public/${src} yet, so the laptop stays silent`)
}

const T = 0.15   // half a wall's thickness (WALL_T / 2 in constants.ts)
const paint = hex(room.plaster)
const { id, title, stoneFrom, lowCeiling, doorway, window: win, screen, ceilingProjection, platform, objects } = room
const built = {
  generatedAt: new Date(0).toISOString(),   // fixed, so rebuilding the same show changes nothing in git
  title: show.title, subtitle: show.subtitle, artist: show.artist, untitled: show.untitled, suggest: show.suggest, documentation: show.documentation,
  counts: { paintings: paintings.length, artists: 1, soloRooms: 0, years: [show.year, 2026] },
  atlas: { size: SIZE, tile: TILE, gutter: GUTTER, cols: COLS, files: [await atlas('atlas-0.jpg')], small: [await atlas('atlas-0-small.jpg')] },
  // Just inside the curtain, facing the window, as a visitor came in.
  spawn: { x: (doorway.from + doorway.to) / 2 - 0.35, z: 0.6, yaw: 0.12 },
  about: show.about,
  laptop, ceiling: show.ceiling && { ...show.ceiling, photo: pictures[room.ceilingProjection.image] },
  rooms: [{ id, kind: 'lobby', title, rect: { x: 0, z: 0, w: W, d: D }, h: H, unlit: true, ceiling: hex(room.ceiling), entry: { x: 1.9, z: 0.6, yaw: 0.12 } }],
  walls: [
    { x1: -T, z1: -T, x2: W + T, z2: -T, y0: 0, y1: H, paint },
    { x1: -T, z1: D + T, x2: W + T, z2: D + T, y0: 0, y1: H, paint: 0x77756f },
    { x1: -T, z1: -T, x2: -T, z2: D + T, y0: 0, y1: H, paint },
    { x1: W + T, z1: -T, x2: W + T, z2: D + T, y0: 0, y1: H, paint },
  ],
  paintings, signs: [], photos, slideshow: { ...slideshow, src: await versioned(slideshow.src) },
  interior: { width: W, depth: D, height: H, stoneFrom, lowCeiling, doorway, window: win, screen, ceilingProjection, platform, pictures, objects },
}
const save = (file, g) => writeFile(join(DATA, file), `${JSON.stringify(g, null, 1)}\n`)
await save('gallery.json', built)
console.log(`${title}: ${paintings.length} things to walk up to, ${photos.length} photographs, ${photos.filter((p) => p.name).length} named`)

// ---- the same show in other languages ----
// Each file holds only words; whatever it leaves out stays in English. Visitors' names
// and notes, and the transcriptions of the papers on the wall, stay as written.
const showFile = resolve(ROOT, process.argv[2] ?? 'exhibitions/simulation-2.json')
for (const lang of ['fr', 'nl']) {
  const words = await readJson(showFile.replace(/\.json$/, `.${lang}.json`)).catch(() => null)
  if (!words) continue
  const g = structuredClone(built)
  g.lang = lang
  for (const k of ['subtitle', 'untitled']) if (words[k]) g[k] = words[k]
  // `key` keeps the English heading, so that the pages can still find a block by it.
  g.about = built.about.map((b, i) => {
    const w = words.about?.[i] ?? {}
    return { ...b, ...w, key: b.heading, link: b.link && { ...b.link, ...w.link } }
  })
  if (g.laptop && words.laptop) Object.assign(g.laptop, words.laptop)
  if (g.ceiling && words.ceiling) Object.assign(g.ceiling, words.ceiling)
  if (words.slideshow?.name) g.slideshow.name = words.slideshow.name
  g.documentation = built.documentation?.map((d, i) => {
    const w = words.documentation?.[i] ?? {}
    return { ...d, heading: w.heading ?? d.heading, note: w.note ?? d.note,
      photos: d.photos.map((p, j) => ({ ...p, caption: w.captions?.[j] ?? p.caption })) }
  })
  for (const p of g.paintings) {
    if (p.slideshow) { if (words.slideshow?.name) p.name = words.slideshow.name; continue }
    const w = words.hangings?.[p.slug]
    if (w) { if (w.name) p.name = w.name; if (w.text) p.alt = w.text; if (w.what) p.what = w.what }
  }
  const missing = []
  for (const p of g.photos) {
    const file = p.photo.replace('photos/', '')
    if (words.descriptions?.[file]) p.alt = words.descriptions[file]
    else missing.push(file)
  }
  if (missing.length) console.warn(`build-gallery: ${lang}: ${missing.length} descriptions still in English (${missing.slice(0, 3).join(', ')}…)`)
  await save(`gallery.${lang}.json`, g)
  console.log(`gallery.${lang}.json written`)
}
