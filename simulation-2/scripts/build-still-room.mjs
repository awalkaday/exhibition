// simulation-2/scripts/build-still-room.mjs
//
// Ours. Photographs the 3D room from a few places, in every direction, for browsers
// that cannot draw 3D themselves (see src/still/StillRoom.tsx). Run it again after
// anything in the room has changed, and commit what it writes:
//
//   npm install --no-save playwright && npx playwright install chromium
//   npm run build:still-room
//
// Writes public/still/<light>/<place>-<side>.webp and rooms/still-room.json.

import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
// PLAYWRIGHT: a folder that has it, when it is installed somewhere else.
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright')

/** Where a visitor can stand. Metres, as in rooms/trait-d-union.json. */
const PLACES = [
  { id: 'door', name: 'By the doorway', x: 1.9, z: 0.6 },
  { id: 'middle', name: 'In the middle of the room', x: 1.5, z: 2.3 },
  { id: 'window', name: 'At the window', x: 2.45, z: 3.35 },
  { id: 'desk', name: 'Behind the desk', x: 3.2, z: 0.7 },
]
const SIZE = 1024    // pixels along a side of the cube
const MARGIN = 1.25  // drawn wider, then cut: ambient occlusion goes wrong along the edge of a picture

const server = await createServer({ root, server: { port: 5199 }, logLevel: 'warn' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const wide = Math.round(SIZE * MARGIN)
  const page = await browser.newPage({ viewport: { width: wide, height: wide } })
  await page.goto('http://localhost:5199/list/', { waitUntil: 'networkidle' })
  const others = await page.evaluate(async () => {
    document.body.innerHTML = '<canvas style="position:fixed;inset:0;width:100vw;height:100vh"></canvas>'
    const [{ GalleryEngine }, { loadAtlases }, { loadGallery }] = await Promise.all([
      import('/src/gallery/engine.ts'), import('/src/gallery/load.ts'), import('/src/lib/data.ts'),
    ])
    const gallery = await loadGallery()
    const nothing = () => {}
    const engine = new GalleryEngine(document.querySelector('canvas'), gallery, await loadAtlases(gallery, false, 8), false, 'high',
      { onHover: nothing, onRoom: nothing, onLock: nothing, onMode: nothing, onArrive: nothing, onLost: nothing })
    engine.resize()
    engine.renderer.setPixelRatio(1)
    engine.resize()
    gallery.photos[0].photo = gallery.photos[0].thumb.split('?')[0]   // the picture StillRoom.tsx lays over it
    engine.holdSlide(0)
    window.engine = engine
    return engine.others.map(({ project, x, y, z, yaw, tilt, w, h }) => ({ project, x, y, z, yaw, tilt, w, h }))
  })
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(3000)

  const hash = createHash('sha256')
  await rm(join(root, 'public/still'), { recursive: true, force: true })
  for (const light of ['evening', 'day']) {
    await mkdir(join(root, 'public/still', light), { recursive: true })
    for (const place of PLACES) for (let side = 0; side < 6; side++) {
      const url = await page.evaluate(({ light, place, side, margin }) => {
        const { camera, canvas, composer } = window.engine
        window.engine.setLight(light)
        camera.fov = (2 * Math.atan(margin) * 180) / Math.PI
        camera.aspect = 1
        camera.near = 0.02
        camera.updateProjectionMatrix()
        camera.position.set(place.x, 1.6, place.z)
        // Four walls, each a quarter turn to the left of the last; then up, then down.
        const quarter = Math.PI / 2
        camera.rotation.set(side === 4 ? quarter : side === 5 ? -quarter : 0, side < 4 ? side * quarter : 0, 0, 'YXZ')
        camera.updateMatrixWorld()
        composer.render()
        return canvas.toDataURL('image/png')
      }, { light, place, side, margin: MARGIN })
      const edge = Math.round((wide - SIZE) / 2)
      const file = await sharp(Buffer.from(url.split(',')[1], 'base64'))
        .extract({ left: edge, top: edge, width: SIZE, height: SIZE }).webp({ quality: 80 }).toBuffer()
      hash.update(file)
      await writeFile(join(root, 'public/still', light, `${place.id}-${side}.webp`), file)
    }
    console.log(`${light}: ${PLACES.length} places`)
  }
  const out = { version: hash.digest('hex').slice(0, 8), eye: 1.6, places: PLACES, others }
  await writeFile(join(root, 'rooms/still-room.json'), `${JSON.stringify(out, null, 2)}\n`)
} finally {
  await browser.close()
  await server.close()
}
