// simulation-2/scripts/build-gallery.mjs
//
// Hangs a show in a room. Reads exhibitions/<show>.json and the rooms/<room>.json
// it names, and writes what the 3D engine loads:
//   public/data/gallery.json       walls, prints, signs, texts
//   public/data/atlas-N.jpg        the prints packed into large textures
//   public/data/atlas-N-small.jpg  the same at half size, for phones
//   public/data/prints/NNN.jpg     one picture per print, for the list version
//
//   npm run build:gallery                        (exhibitions/simulation-2.json)
//   npm run build:gallery -- exhibitions/x.json
//
// Coordinates: x runs along the street front, z from the back wall (0) to the
// street (depth). Wall faces sit exactly on the room's own measurements.

import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, 'public/data')
const PHOTOS = join(ROOT, 'public/photos')
const showPath = resolve(ROOT, process.argv[2] ?? 'exhibitions/simulation-2.json')

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'))
const fail = (msg) => { console.error(`build-gallery: ${msg}`); process.exit(1) }
const round = (n) => Math.round(n * 1e4) / 1e4

const show = await readJson(showPath)
const room = await readJson(join(ROOT, 'rooms', `${show.room}.json`))
const { width: W, depth: D, height: H, door, window: win } = room
const T = 0.15            // half a wall's thickness (WALL_T / 2 in constants.ts)
const OFF = 0.02          // how far a print stands off the wall

// ---- walls: a segment is a centre line, and the engine adds T at both ends ----
const hex = (c) => (c ? Number.parseInt(c.slice(1), 16) : undefined)
const span = (x1, x2, y0, y1) => ({ x1: round(x1 + T), z1: D + T, x2: round(x2 - T), z2: D + T, y0, y1 })
if (win.from - door.to < 2 * T || W - win.to < 0) fail('the pier between door and window must be at least 0.3 m wide')
const walls = [
  { x1: -T, z1: -T, x2: W + T, z2: -T, y0: 0, y1: H, paint: hex(show.walls.back?.paint) },
  { x1: -T, z1: -T, x2: -T, z2: D + T, y0: 0, y1: H, paint: hex(show.walls.left?.paint) },
  { x1: W + T, z1: -T, x2: W + T, z2: D + T, y0: 0, y1: H, paint: hex(show.walls.right?.paint) },
  span(-2 * T, win.from, 0, H),                       // door side, up to the window (the door leaf stands against it)
  span(win.to, W + 2 * T, 0, H),                      // the other side of the window
  span(win.from - T, win.to + T, 0, win.sill),        // below the window: keeps visitors inside
  span(win.from - T, win.to + T, win.top, H),         // above it
].map((w) => (w.x2 < w.x1 ? { ...w, x1: w.x2, x2: w.x1 } : w))

// ---- prints ----
const photos = (await readdir(PHOTOS)).filter((f) => /\.jpe?g$/i.test(f)).sort()
const { size, gap, rows } = show.print
const paintings = []
const hung = []
for (const [side, x, yaw] of [['left', OFF, Math.PI / 2], ['right', W - OFF, -Math.PI / 2]]) {
  const prints = show.walls[side]?.prints ?? []
  const cols = Math.ceil(prints.length / rows.length)
  const run = cols * size + (cols - 1) * gap
  if (run > D) fail(`${side} wall: ${cols} prints per row need ${run.toFixed(2)} m, the wall is ${D} m`)
  prints.forEach((p, i) => {
    const number = photos.indexOf(p.photo) + 1
    if (number === 0) fail(`no such photo: ${p.photo}`)
    if (paintings.some((q) => q.project === number)) fail(`hung twice: ${p.photo}`)
    const along = (D - run) / 2 + size / 2 + (i % cols) * (size + gap)
    paintings.push({
      project: number, slug: `mark-${number}`, name: p.naming?.name ?? p.name ?? show.untitled,
      artist: show.artist, year: show.year, room: room.id, alt: p.alt, photo: `photos/${p.photo}`,
      // Left to right as a visitor facing the wall reads them.
      x: round(x), z: round(side === 'left' ? D - along : along), yaw, y: rows[Math.floor(i / cols)],
      tile: paintings.length, w: size, h: size, ...(show.walls[side].paint ? { lamp: false } : {}), ...(p.naming ? { naming: p.naming } : {}),
    })
    hung.push(p.photo)
  })
}

// ---- atlases ----
const SIZE = 4096, COLS = 4, GUTTER = 8, TILE = SIZE / COLS - 2 * GUTTER, PER = COLS * COLS
await rm(join(DATA, 'prints'), { recursive: true, force: true })
for (const f of await readdir(DATA)) if (/^atlas-.*\.jpg$/.test(f)) await rm(join(DATA, f))
await mkdir(join(DATA, 'prints'), { recursive: true })
const files = [], small = []
const cropped = (photo) => { const s = sharp(join(PHOTOS, photo)); return show.crop ? s.extract(show.crop) : s }
for (let n = 0; n * PER < hung.length; n++) {
  const layers = await Promise.all(hung.slice(n * PER, (n + 1) * PER).map(async (photo, i) => ({
    // The edge is repeated into the gutter, so distant prints do not pick up their neighbours.
    input: await cropped(photo).resize(TILE, TILE, { fit: 'contain', background: '#000' })
      .extend({ top: GUTTER, bottom: GUTTER, left: GUTTER, right: GUTTER, extendWith: 'copy' }).toBuffer(),
    left: (i % COLS) * (SIZE / COLS), top: Math.floor(i / COLS) * (SIZE / COLS),
  })))
  const sheet = await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#000' } }).composite(layers).png().toBuffer()
  files.push(`atlas-${n}.jpg`); small.push(`atlas-${n}-small.jpg`)
  await sharp(sheet).jpeg({ quality: 84, mozjpeg: true }).toFile(join(DATA, files[n]))
  await sharp(sheet).resize(SIZE / 2).jpeg({ quality: 82, mozjpeg: true }).toFile(join(DATA, small[n]))
}
for (const p of paintings) {
  p.thumb = `data/prints/${String(p.project).padStart(3, '0')}.jpg`
  await cropped(p.photo.slice('photos/'.length)).resize(800).jpeg({ quality: 80, mozjpeg: true }).toFile(join(ROOT, 'public', p.thumb))
}

// ---- back wall: the title on the left, the slideshow on the right ----
const s = show.slideshow
const screen = s && { src: s.src, title: s.title, crop: s.crop, x: round(W - 0.4 - s.size / 2), y: 1.65, z: 0.03, yaw: 0, size: s.size }
const titleW = screen ? W - 0.4 - s.size - 0.5 : W - 1
const signs = [
  [show.title, 'title', 2.1, 0.32],
  ...(show.wallText ?? []).map((line, i) => [line, 'panel', 1.82 - i * 0.12, 0.11]),
].filter(([text]) => text).map(([text, kind, y, h]) => ({ text, kind, x: round(0.2 + titleW / 2), y, z: 0.01, yaw: 0, w: round(titleW), h }))

const gallery = {
  generatedAt: new Date(0).toISOString(),   // fixed, so rebuilding the same show changes nothing in git
  title: show.title, subtitle: show.subtitle, total: photos.length,
  counts: { paintings: paintings.length, artists: 1, soloRooms: 0, years: [show.year, show.year] },
  atlas: { size: SIZE, tile: TILE, gutter: GUTTER, cols: COLS, files, small },
  spawn: { x: W / 2, z: D - 0.7, yaw: Math.PI },
  about: show.about,
  rooms: [{ id: room.id, kind: 'lobby', title: room.title, rect: { x: 0, z: 0, w: W, d: D }, h: H, entry: { x: W / 2, z: D - 0.7, yaw: Math.PI } }],
  walls, paintings, signs, screen,
  shopfront: { z: D, door, window: win },
}
await writeFile(join(DATA, 'gallery.json'), `${JSON.stringify(gallery, null, 1)}\n`)
console.log(`${room.title}: ${paintings.length} prints, ${files.length} atlases`)
