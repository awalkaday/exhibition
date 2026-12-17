// simulation-2/src/gallery/interior.ts
//
// Ours, not vendored. Trait d'Union as it stood on 12-13 September 2026: the
// doorway with its curtain, the projection in the shop window, the second one on
// the ceiling, stone, and the furniture. Positions come from rooms/<room>.json.
// The doorway, cabinet and ceiling projection carry straightened photographs; the
// stone is drawn here; the furniture is plain boxes and cylinders.

import { BASE } from '../lib/base'
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, PointLight, SRGBColorSpace, Shape, ShapeGeometry, SphereGeometry, TextureLoader, Vector3, VideoTexture,
  type BufferGeometry, type Material, type Object3D, type Texture,
} from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import type { Ceiling, Interior, Laptop, Light, Painting, Photo, Slideshow } from './types'
import type { Obstacle } from './collide'

export interface Props {
  group: Group
  obstacles: Obstacle[]
  setLight(light: Light): void
  play(): void
  /** Which photograph is showing, from 0. */
  slide(): number
  /** Show one photograph and hold it there. */
  hold(slide: number): void
  release(): void
  /** The laptop's screen, as something to step up to, and what can be pointed at. */
  laptop?: { painting: Painting; meshes: Mesh[]; play(): void; stop(): void; listen(): void; mute(off: boolean): void }
  /** The projection overhead, likewise. */
  ceiling?: { painting: Painting; mesh: Mesh }
  dispose(): void
}

/** The laptop's screen in metres, in the proportions of the video; and its number among the things to step up to. */
const SCREEN_W = 0.31, SCREEN_H = 0.176
const LAPTOP = 100, CEILING = 101

/** The same stones every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

/** Slabs of odd marble, cut to fit: the floor with large ones, the walls with small. Splits a rectangle until pieces are small enough. */
function stone(w: number, h: number, piece: number, palette: string[], seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const scale = 1024 / Math.max(w, h)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')!
  const rand = seeded(seed)
  ctx.fillStyle = '#22201d'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const cut = (x: number, y: number, cw: number, ch: number) => {
    const big = piece * (0.45 + rand() * 1.25)
    if (Math.max(cw, ch) > big * 1.6 || cw * ch > big * big * 1.5) {
      const at = 0.35 + rand() * 0.3
      if (cw > ch) { cut(x, y, cw * at, ch); cut(x + cw * at, y, cw * (1 - at), ch) }
      else { cut(x, y, cw, ch * at); cut(x, y + ch * at, cw, ch * (1 - at)) }
      return
    }
    const px = x * scale + 1, py = y * scale + 1, pw = cw * scale - 2, ph = ch * scale - 2
    ctx.save()
    ctx.beginPath()
    ctx.rect(px, py, pw, ph)
    ctx.clip()
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)]
    ctx.fill()
    for (let i = 0; i < 14; i++) {   // clouds
      const r = (0.15 + rand() * 0.5) * Math.max(pw, ph), x0 = px + rand() * pw, y0 = py + rand() * ph
      const cloud = ctx.createRadialGradient(x0, y0, 0, x0, y0, r)
      const ink = rand() < 0.5 ? '255,246,230' : '18,14,10'
      cloud.addColorStop(0, `rgba(${ink},${0.05 + rand() * 0.07})`)
      cloud.addColorStop(1, `rgba(${ink},0)`)
      ctx.fillStyle = cloud
      ctx.fillRect(px, py, pw, ph)
    }
    for (let i = 0; i < 2; i++) {   // thin broken veins
      ctx.strokeStyle = `rgba(235,225,210,${0.05 + rand() * 0.12})`
      ctx.lineWidth = 0.6 + rand()
      ctx.beginPath()
      let x1 = px + rand() * pw, y1 = py + rand() * ph
      const turn = rand() * Math.PI
      ctx.moveTo(x1, y1)
      for (let k = 0; k < 7; k++) {
        x1 += Math.cos(turn + rand() - 0.5) * pw * 0.14
        y1 += Math.sin(turn + rand() - 0.5) * ph * 0.14
        ctx.lineTo(x1, y1)
      }
      ctx.stroke()
    }
    ctx.restore()
  }
  cut(0, 0, w, h)
  return canvas
}
const FLOOR = ['#8d8575', '#7c7568', '#978e7d', '#3b3a3b', '#2f2e30', '#454345', '#6a4a42', '#5e5a55', '#857c6d']
const MOSAIC = ['#26282b', '#1f2124', '#33363a', '#8c8474', '#a39a88', '#5a3d36', '#6d4a40', '#b8b0a0', '#2c2e31', '#4d4a45']

/**
 * One half of the window's foot, `cols` wide: two rows of ribbed glass blocks and a
 * third sunk into the floor, with the street behind them. `vents` are the columns of
 * the top row that hold an air vent instead.
 */
function glassBlocks(cols: number, vents: number[], seed: number): HTMLCanvasElement {
  const B = 128, SUNK = 28
  const canvas = document.createElement('canvas')
  canvas.width = cols * B
  canvas.height = 2 * B + SUNK
  const ctx = canvas.getContext('2d')!
  const rand = seeded(seed)
  ctx.fillStyle = '#191715'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) {
    const x = i * B + 5, y = j * B + 4, w = B - 10, h = B - 8
    if (j === 0 && vents.includes(i)) {
      ctx.fillStyle = '#2b2624'
      ctx.fillRect(x, y, w, h)
      for (const k of [0.16, 0.5, 0.82]) {
        const slat = ctx.createLinearGradient(0, y + h * k - 10, 0, y + h * k + 12)
        slat.addColorStop(0, '#2b2624'); slat.addColorStop(0.5, '#b9b0aa'); slat.addColorStop(1, '#2b2624')
        ctx.fillStyle = slat
        ctx.fillRect(x + 4, y + h * k - 10, w - 8, 22)
      }
      continue
    }
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 7)
    ctx.clip()
    const light = 222 + rand() * 26
    ctx.fillStyle = `rgb(${light},${light + 2},${light - 1})`
    ctx.fillRect(x, y, w, h)
    for (let k = 0; k < 4; k++) {   // the street, out of focus behind the glass
      const at = x + rand() * w, spread = 12 + rand() * 30
      const shape = ctx.createLinearGradient(at - spread, 0, at + spread, 0)
      const ink = rand() < 0.6 ? '95,92,90' : '255,255,255'
      shape.addColorStop(0, `rgba(${ink},0)`); shape.addColorStop(0.5, `rgba(${ink},${0.1 + rand() * 0.16})`); shape.addColorStop(1, `rgba(${ink},0)`)
      ctx.fillStyle = shape
      ctx.fillRect(x, y, w, h)
    }
    for (let k = 0; k < 13; k++) {   // ribs, upright in front and level behind
      const rx = x + ((k + 0.5) * w) / 13
      ctx.fillStyle = 'rgba(70,80,78,0.2)'
      ctx.fillRect(rx, y, 2.2, h)
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.fillRect(rx + 2.2, y, 1.6, h)
      ctx.fillStyle = 'rgba(70,80,78,0.09)'
      ctx.fillRect(x, y + ((k + 0.5) * h) / 13, w, 2)
    }
    ctx.strokeStyle = 'rgba(96,128,116,0.75)'   // the green of the thick edge
    ctx.lineWidth = 9
    ctx.strokeRect(x, y, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.lineWidth = 2
    ctx.strokeRect(x + 9, y + 9, w - 18, h - 18)
    ctx.restore()
  }
  return canvas
}

/** Old dark boards, side by side along the length. */
function boards(w: number, d: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const scale = 400
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(d * scale)
  const ctx = canvas.getContext('2d')!
  const rand = seeded(21)
  const wide = 0.14 * scale
  for (let y = 0; y < canvas.height; y += wide) {
    const k = rand() * 14
    ctx.fillStyle = `rgb(${38 + k * 0.8},${28 + k * 0.6},${23 + k * 0.5})`
    ctx.fillRect(0, y, canvas.width, wide)
    for (let i = 0; i < 34; i++) {   // grain, and years of shoes
      ctx.fillStyle = rand() < 0.65 ? `rgba(18,11,7,${0.1 + rand() * 0.2})` : `rgba(120,98,82,${0.04 + rand() * 0.08})`
      ctx.fillRect(rand() * canvas.width - 80, y + rand() * wide, 60 + rand() * 420, 0.7 + rand() * 1.6)
    }
    ctx.fillStyle = '#120c08'
    ctx.fillRect(0, y, canvas.width, 2.5)
    ctx.fillRect(rand() * canvas.width, y, 2.5, wide)
  }
  return canvas
}

export function buildInterior(room: Interior | undefined, show: Slideshow | undefined, photos: Photo[], fine: boolean, tour?: Laptop, overhead?: Ceiling): Props {
  const group = new Group()
  const geometries: BufferGeometry[] = []
  const materials: Material[] = []
  const textures: Texture[] = []
  const obstacles: Obstacle[] = []
  const extra: Array<() => void> = []
  /** What changes between evening and day, each with its own two values. */
  const moods: Array<(dark: boolean) => void> = []
  const lamp = (l: PointLight, evening: number, day: number) => moods.push((dark) => { l.intensity = dark ? evening : day })
  const tone = (m: MeshBasicMaterial, evening: number, day: number) => moods.push((dark) => { m.color.set(dark ? evening : day) })
  let video: HTMLVideoElement | null = null
  let lit: MeshBasicMaterial | null = null
  let moving: VideoTexture | null = null
  let still: CanvasTexture | null = null
  let laptop: Props['laptop']
  let ceiling: Props['ceiling']
  const seconds = show?.seconds ?? 5
  /** The photograph being held, or -1 while the slideshow runs. */
  let held = -1
  const project = (picture: Texture) => {
    if (!lit) return
    lit.map = picture
    lit.color.set(0xf4f2ee)
    lit.needsUpdate = true
  }

  const keep = <M extends Material>(m: M): M => { materials.push(m); return m }
  /** A still picture on the laptop until somebody comes to look; the video is only fetched then. */
  const onLaptop = (t: Laptop, face: Mesh, reach: Mesh, screen: MeshBasicMaterial): Props['laptop'] => {
    const poster = loader.load(`${BASE}${t.poster}`)
    poster.colorSpace = SRGBColorSpace
    poster.anisotropy = 8
    textures.push(poster)
    const showing = (map: Texture, color: number) => { screen.map = map; screen.color.set(color); screen.needsUpdate = true }
    showing(poster, 0xa8a8a8)
    let film: HTMLVideoElement | null = null
    let texture: VideoTexture | null = null
    const VOLUME = 0.7
    let sound: HTMLAudioElement | null = null
    let muted = false
    const FADE = 900   // ms
    /** By the clock, so that a slow device is not left with music after the visitor has gone. */
    const fade = (a: HTMLAudioElement, to: number, then?: () => void) => {
      const from = a.volume, began = performance.now()
      const timer = window.setInterval(() => {
        const k = Math.min(1, (performance.now() - began) / FADE)
        if (to > 0 && sound !== a) { window.clearInterval(timer); return }   // it is being faded out by now
        a.volume = from + (to - from) * k
        if (k === 1) { window.clearInterval(timer); then?.() }
      }, 40)
    }
    // Nobody wants to look for the tab that is playing music.
    const hush = () => { if (sound) { if (document.hidden) sound.pause(); else void sound.play().catch(() => {}) } }
    document.addEventListener('visibilitychange', hush)
    extra.push(() => { document.removeEventListener('visibilitychange', hush); sound?.pause() })
    const stop = () => {
      const s = sound
      sound = null
      if (s) fade(s, 0, () => { s.pause(); s.removeAttribute('src'); s.load() })
      if (film) { film.pause(); film.removeAttribute('src'); film.load() }
      texture?.dispose()
      film = texture = null
      showing(poster, 0xa8a8a8)
      if (held < 0) void video?.play().catch(() => {})
    }
    return {
      painting: {
        project: LAPTOP, slug: 'laptop', name: t.name, artist: '', year: 2024, room: '', kind: 'laptop', alt: t.text, photo: t.src,
        x: 0, z: 0, yaw: 0, tile: 0, w: SCREEN_W, h: SCREEN_H,
      },
      meshes: [face, reach],
      play() {
        if (film) return
        video?.pause()   // one film at a time is easier on a modest computer
        const v = film = document.createElement('video')
        Object.assign(v, { muted: true, loop: true, playsInline: true })
        const moving = texture = new VideoTexture(v)
        moving.colorSpace = SRGBColorSpace
        moving.repeat.set(0.984, 0.984)   // clear of the very edge, where decoders leave a green line
        moving.offset.set(0.008, 0.008)
        v.addEventListener('loadeddata', () => { if (film === v) showing(moving, 0xffffff) }, { once: true })
        v.src = `${BASE}${t.src}`
        void v.play().catch(() => {})
      },
      stop,
      /** Called from the click itself: some browsers allow sound at no other moment. */
      listen() {
        if (sound || !t.sound?.src) return
        const a = sound = new Audio(`${BASE}${t.sound.src}`)
        a.loop = true
        a.volume = 0
        a.muted = muted
        void a.play().then(() => { if (sound === a) fade(a, VOLUME) }, () => {})
      },
      mute(off) { muted = off; if (sound) sound.muted = off },
    }
  }
  const matte = (color: number, roughness = 0.7, metalness = 0) => keep(new MeshStandardMaterial({ color, roughness, metalness }))
  const add = (parent: Object3D, g: BufferGeometry, m: Material, x: number, y: number, z: number): Mesh => {
    geometries.push(g)
    const o = new Mesh(g, m)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const box = (parent: Object3D, m: Material, w: number, h: number, d: number, x: number, y: number, z: number) =>
    add(parent, new BoxGeometry(w, h, d), m, x, y, z)
  const rod = (parent: Object3D, m: Material, r: number, h: number, x: number, y: number, z: number, top = r) =>
    add(parent, new CylinderGeometry(top, r, h, 20), m, x, y, z)
  const drawn = (canvas: HTMLCanvasElement) => {
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
    textures.push(t)
    return t
  }
  const loader = new TextureLoader()
  const photo = (name: string) => {
    const t = loader.load(`${BASE}${room!.pictures[name]}`)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
    textures.push(t)
    return t
  }

  if (room) {
    const { width: W, depth: D, height: H, stoneFrom: S, lowCeiling: L, window: win, screen, doorway } = room
    const black = matte(0x171615, 0.6)
    const grey = matte(0x8e8d8a, 0.8)

    // ---- shell ----
    const floor = add(group, new PlaneGeometry(W, D), keep(new MeshStandardMaterial({ map: drawn(stone(W, D, 0.62, FLOOR, 11)), roughness: 0.55 })), W / 2, 0.002, D / 2)
    floor.rotation.x = -Math.PI / 2
    // The desk's corner has a wooden floor, with a strip of mosaic where the stone meets it.
    const p = room.platform
    if (p) {
      const pw = p.to - p.from
      const wood = keep(new MeshStandardMaterial({ map: drawn(boards(pw, p.depth)), roughness: 0.7 }))
      box(group, matte(0x2a1b13, 0.8), pw, 0.012, p.depth, p.from + pw / 2, 0.006, p.depth / 2)
      add(group, new PlaneGeometry(pw, p.depth), wood, p.from + pw / 2, 0.0135, p.depth / 2).rotation.x = -Math.PI / 2
      const cream = matte(0x9a917f, 0.6), slate = matte(0x35353a, 0.6)
      box(group, cream, 0.2, 0.008, p.depth, p.from - 0.1, 0.004, p.depth / 2)
      for (let z = 0.05; z < p.depth - 0.04; z += 0.1) for (const side of [0, 1]) {
        box(group, slate, 0.05, 0.002, 0.05, p.from - 0.045 - side * 0.11, 0.0085, z + side * 0.05)
      }
    }
    // Towards the street the plaster stops, the walls turn to stone and the ceiling drops.
    box(group, matte(0x75726d, 0.9), W, H - L, D - S, W / 2, (H + L) / 2, (S + D) / 2)
    for (const z of [S + 0.45, S + 1.05]) box(group, black, W, 0.04, 0.04, W / 2, L - 0.12, z)
    const wallStone = add(group, new PlaneGeometry(D - S, L), keep(new MeshStandardMaterial({ map: drawn(stone(D - S, L, 0.3, MOSAIC, 5)), roughness: 0.45 })), 0.006, L / 2, (S + D) / 2)
    wallStone.rotation.y = Math.PI / 2
    box(group, matte(0xd9d4c6, 0.6), 0.1, 0.4, 0.34, 0.05, 1.5, S + 0.75)   // the fuse box
    const farStone = add(group, new PlaneGeometry(D - S, L), wallStone.material as Material, W - 0.006, L / 2, (S + D) / 2)
    farStone.rotation.y = -Math.PI / 2

    // The old mirror above the stone, with its broken lower edge.
    const span = D - S
    const edge = new Shape()
    edge.moveTo(-span / 2, 1.32)
    edge.bezierCurveTo(-span / 2 + 0.55, 1.3, -0.1, 1.15, 0.12, 0.9)
    edge.lineTo(span / 2, 0.86)
    edge.lineTo(span / 2, L)
    edge.lineTo(-span / 2, L)
    const glass = new ShapeGeometry(edge, 16)
    geometries.push(glass)
    const mirror = new Reflector(glass, { textureWidth: fine ? 1024 : 512, textureHeight: fine ? 1024 : 512, color: 0x9a9d9c, clipBias: 0.003 })
    // Facing into the room, so the shape's left is the window end: turn it round.
    glass.scale(-1, 1, 1)
    const index = glass.getIndex()!
    for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); index.setX(i, index.getX(i + 2)); index.setX(i + 2, a) }
    mirror.position.set(W - 0.012, 0, (S + D) / 2)
    mirror.rotation.y = -Math.PI / 2
    group.add(mirror)
    extra.push(() => mirror.dispose())

    // ---- the doorway and its curtain, as photographed ----
    const cx = (doorway.from + doorway.to) / 2, dw = doorway.to - doorway.from
    add(group, new PlaneGeometry(dw, doorway.height), keep(new MeshStandardMaterial({ map: photo(doorway.image), roughness: 1 })), cx, doorway.height / 2, 0.008)
    box(group, matte(0xd8d4cb), dw + 0.3, 0.05, 0.02, cx, doorway.height + 0.05, 0.01)
    box(group, matte(0x6d675c, 0.8), dw, 0.03, 0.12, cx, 0.015, 0.06)

    // ---- the window: glass blocks at the foot, a shelf, the screen, curtains ----
    const ww = win.to - win.from, wx = (win.from + win.to) / 2
    box(group, matte(0x2b2a29), ww + 0.12, L, 0.03, wx, L / 2, D - 0.015)
    // Seen from inside, the mirror is on the left, so the far end of x comes first.
    const block = 0.185, pier = ww - 12 * block, rows = (2 + 28 / 128) * block
    const street = (blocks: HTMLCanvasElement, x: number) => {
      const m = keep(new MeshBasicMaterial({ map: drawn(blocks), toneMapped: false }))
      tone(m, 0xa89c88, 0xffffff)   // street lamps in the evening, the street itself by day
      add(group, new PlaneGeometry(6 * block, rows), m, x, rows / 2 + 0.004, D - 0.034).rotation.y = Math.PI
    }
    street(glassBlocks(6, [0, 5], 31), win.to - 3 * block)
    street(glassBlocks(6, [0, 5], 47), win.from + 3 * block)
    box(group, matte(0x2a2522, 0.95), pier, rows, 0.05, win.from + 6 * block + pier / 2, rows / 2, D - 0.045)
    // The old air duct, down from the first vent.
    const duct = matte(0x8b8078, 0.6, 0.2)
    rod(group, duct, 0.05, 0.34, win.to - 0.075, 0.17, D - 0.1)
    rod(group, duct, 0.05, 0.1, win.to - 0.075, 0.345, D - 0.075).rotation.x = Math.PI / 2
    // What passes through falls on the stone in front.
    const daylight = new PointLight(0xe8e4d8, 0.9, 2.6, 2)
    daylight.position.set(wx, 0.3, D - 0.42)
    group.add(daylight)
    lamp(daylight, 0.5, 0.9)
    // The hall's coloured lamps, through the curtain.
    const hall = new PointLight(0x8a4dff, 0, 2.6, 2)
    hall.position.set(cx - 0.35, 1.5, 0.35)
    group.add(hall)
    lamp(hall, 0.55, 0)
    box(group, black, ww + 0.1, 0.05, 0.34, wx, win.shelf, D - 0.17)
    box(group, black, ww + 0.1, 0.14, 0.05, wx, win.shelf - 0.09, D - 0.05)
    box(group, grey, 0.09, L, 0.12, win.to + 0.05, L / 2, D - 0.06)
    box(group, grey, 0.38, L, 0.1, win.from - 0.19, L / 2, D - 0.05)
    const folds = document.createElement('canvas')
    folds.width = 1024
    folds.height = 64
    const ctx = folds.getContext('2d')!
    const rand = seeded(3)
    for (let x = 0; x < 1024;) {
      const w = 12 + rand() * 34
      const g = ctx.createLinearGradient(x, 0, x + w, 0)
      g.addColorStop(0, '#5d5c59'); g.addColorStop(0.5, '#8b8a86'); g.addColorStop(1, '#565552')
      ctx.fillStyle = g
      ctx.fillRect(x, 0, w + 1, 64)
      x += w
    }
    const top = screen.y + screen.h / 2
    add(group, new PlaneGeometry(ww, L - top + 0.1), keep(new MeshStandardMaterial({ map: drawn(folds), roughness: 1 })), wx, (L + top - 0.1) / 2, D - 0.08).rotation.y = Math.PI
    box(group, matte(0xb4a999, 0.8), screen.w + 0.06, screen.h + 0.06, 0.03, screen.x, screen.y, D - 0.117)
    const unlit = keep(new MeshBasicMaterial({ color: 0x6f6d6a }))   // the projector's black, which is never black
    tone(unlit, 0x3b3a39, 0x6f6d6a)
    add(group, new PlaneGeometry(screen.w, screen.h), unlit, screen.x, screen.y, D - 0.134).rotation.y = Math.PI

    if (show) {
      video = document.createElement('video')
      Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto' })
      const texture = new VideoTexture(video)
      texture.colorSpace = SRGBColorSpace
      const [from, to] = show.crop
      texture.repeat.set(to - from, 1)
      texture.offset.set(from, 0)
      textures.push(texture)
      moving = texture
      const picture = lit = keep(new MeshBasicMaterial({ color: 0x8a8885, toneMapped: false }))
      const side = screen.h * 0.95
      add(group, new PlaneGeometry(side, side), picture, screen.x, screen.y, D - 0.146).rotation.y = Math.PI
      video.addEventListener('loadeddata', () => { if (held < 0) project(texture) }, { once: true })
      video.src = `${BASE}${show.src}`
      const glow = new PointLight(0xf2f4ff, 1.6, 5, 2)
      glow.position.set(screen.x, screen.y, D - 0.7)
      group.add(glow)
      lamp(glow, 3.4, 1.6)
    }

    const c = room.ceilingProjection
    // The photograph was balanced for lamplight; the projector's own light was a cold blue.
    const beam = keep(new MeshBasicMaterial({ map: photo(c.image), toneMapped: false }))
    beam.color.setRGB(0.92, 1.32, 1.75)
    const spin = ((180 + c.turn) * Math.PI) / 180
    const above = add(group, new PlaneGeometry(c.w, c.h), beam, c.x, H - 0.01, c.z)
    above.rotation.set(Math.PI / 2, 0, spin)
    // The light that strays onto the plaster around it.
    const halo = document.createElement('canvas')
    halo.width = halo.height = 256
    const h2 = halo.getContext('2d')!
    const soft = h2.createRadialGradient(128, 128, 40, 128, 128, 128)
    soft.addColorStop(0, 'rgba(170,205,255,0.34)'); soft.addColorStop(0.5, 'rgba(170,205,255,0.12)'); soft.addColorStop(1, 'rgba(170,205,255,0)')
    h2.fillStyle = soft
    h2.fillRect(0, 0, 256, 256)
    const around = add(group, new PlaneGeometry(c.w * 2.1, c.h * 2.6), keep(new MeshBasicMaterial({ map: drawn(halo), transparent: true, depthWrite: false, toneMapped: false })), c.x, H - 0.006, c.z)
    around.rotation.copy(above.rotation)
    const spill = new PointLight(0xa9cdff, 0.5, 2.4, 2)
    spill.position.set(c.x, H - 0.45, c.z)
    group.add(spill)
    lamp(spill, 0.55, 0.2)
    if (overhead) {
      ceiling = { mesh: above, painting: {
        project: CEILING, slug: 'ceiling', name: overhead.name, artist: '', year: 2026, room: '', kind: 'ceiling', alt: overhead.text, photo: overhead.photo,
        // Seen standing underneath, head back; a hair short of straight up keeps the way up clear.
        x: c.x, y: H - 0.01, z: c.z, yaw: -spin, tilt: -1.56, reach: [1.15, 2.4], tile: 0, w: c.w, h: c.h,
      } }
    }

    // ---- furniture: each piece is built facing +z, then turned ----
    const oak = matte(0x8a5a2c, 0.55), oakDark = matte(0x6a4020, 0.6), cane = matte(0xb98d50, 0.8), bamboo = matte(0xc08a45, 0.5)
    const leather = matte(0x5a1a20, 0.5), legs = matte(0x4a3626, 0.6), steel = matte(0xb9bcbe, 0.3, 0.8), white = matte(0xe9e8e4, 0.5)
    const orange = matte(0xd8601c, 0.45), mustard = matte(0xb98a3c, 0.85), dark = matte(0x1c1c1e, 0.5)
    const pieces: Record<string, { r: number; build(g: Group): void }> = {
      cabinet: { r: 0.5, build: (g) => {
        box(g, matte(0x4a2012, 0.45), 1.1, 1.94, 0.4, 0, 0.97, 0)
        add(g, new PlaneGeometry(1.12, 1.94), keep(new MeshStandardMaterial({ map: photo('cabinet'), roughness: 0.5 })), 0, 0.97, 0.202)
        box(g, matte(0x3a180d, 0.45), 1.2, 0.08, 0.48, 0, 1.96, 0)
        box(g, dark, 1.2, 1.05, 0.06, 0, 2.55, -0.16)   // the old door it stands against
        box(g, matte(0xb9a58e), 0.8, 0.2, 0.02, 0, 2.15, -0.12)
      } },
      redChair: { r: 0.12, build: (g) => {
        box(g, leather, 0.46, 0.09, 0.44, 0, 0.45, 0)
        box(g, leather, 0.44, 0.36, 0.06, 0, 0.83, -0.2)
        for (const x of [-0.19, 0.19]) { box(g, legs, 0.045, 0.98, 0.045, x, 0.49, -0.2); box(g, legs, 0.05, 0.41, 0.05, x, 0.205, 0.18) }
        box(g, legs, 0.38, 0.035, 0.03, 0, 0.16, 0)
        for (const x of [-0.19, 0.19]) box(g, legs, 0.03, 0.035, 0.36, x, 0.12, 0)
      } },
      stool: { r: 0.1, build: (g) => {
        rod(g, leather, 0.17, 0.07, 0, 0.74, 0)
        for (let i = 0; i < 4; i++) {
          const a = Math.PI / 4 + (i * Math.PI) / 2
          const leg = box(g, dark, 0.03, 0.73, 0.03, Math.cos(a) * 0.155, 0.36, Math.sin(a) * 0.155)
          leg.rotation.set(-Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09)
        }
        for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; box(g, dark, i % 2 ? 0.24 : 0.02, 0.02, i % 2 ? 0.02 : 0.24, Math.cos(a) * 0.12, 0.26, Math.sin(a) * 0.12) }
        // The orange donkey cart that held the red markers.
        rod(g, orange, 0.035, 0.075, 0.05, 0.825, 0, 0.055)
        box(g, orange, 0.07, 0.05, 0.035, -0.05, 0.825, 0)
        box(g, orange, 0.035, 0.05, 0.03, -0.085, 0.865, 0)
        for (const z of [-0.05, 0.05]) rod(g, dark, 0.026, 0.012, 0.05, 0.803, z).rotation.x = Math.PI / 2
        rod(g, matte(0xc01818), 0.008, 0.1, 0.06, 0.9, 0).rotation.z = -0.2
      } },
      projectorStand: { r: 0.2, build: (g) => {
        for (const x of [-0.21, 0.21]) for (const z of [-0.17, 0.17]) rod(g, bamboo, 0.018, 0.98, x, 0.49, z)
        for (const y of [0.14, 0.97]) for (const z of [-0.17, 0.17]) box(g, bamboo, 0.44, 0.03, 0.03, 0, y, z)
        box(g, cane, 0.02, 0.8, 0.33, -0.21, 0.55, 0)
        box(g, cane, 0.42, 0.8, 0.012, 0, 0.55, -0.17)
        box(g, bamboo, 0.46, 0.02, 0.38, 0, 0.985, 0)
        box(g, white, 0.3, 0.09, 0.25, 0, 1.045, 0)
        rod(g, dark, 0.035, 0.02, 0.07, 1.045, 0.13).rotation.x = Math.PI / 2
        rod(g, keep(new MeshBasicMaterial({ color: 0xeaf2ff, toneMapped: false })), 0.026, 0.024, 0.07, 1.045, 0.13).rotation.x = Math.PI / 2
      } },
      desk: { r: 0.42, build: (g) => {
        box(g, oak, 1.2, 0.04, 0.6, 0, 0.76, 0)
        for (const x of [-0.42, 0.42]) box(g, oakDark, 0.34, 0.5, 0.52, x, 0.47, 0)
        box(g, oakDark, 0.5, 0.12, 0.5, 0, 0.67, 0)
        box(g, oak, 1.2, 0.13, 0.04, 0, 0.84, 0.28)
        for (const x of [-0.59, 0.59]) box(g, oak, 0.03, 0.1, 0.58, x, 0.82, 0)
        for (const x of [-0.6, 0.6]) for (const z of [-0.27, 0.29]) rod(g, steel, 0.014, 0.74, x, 0.37, z)
        box(g, white, 0.62, 0.003, 0.42, 0.04, 0.783, -0.04)
        box(g, steel, 0.34, 0.018, 0.23, 0.05, 0.793, -0.05)
        const lid = box(g, dark, 0.34, 0.22, 0.012, 0.05, 0.9, 0.095)
        lid.rotation.x = 0.25
        const screen = keep(new MeshBasicMaterial({ color: 0xb9bac6, toneMapped: false }))
        const face = add(lid, new PlaneGeometry(SCREEN_W, SCREEN_H), screen, 0, 0, -0.007)
        face.rotation.y = Math.PI
        if (tour) {
          // Unseen, and roomier than the laptop: it is a small thing to hit from the door, or with a thumb.
          const reach = box(g, dark, 0.5, 0.34, 0.42, 0.05, 0.95, 0)
          reach.visible = false
          laptop = onLaptop(tour, face, reach, screen)
        }
        // The small round projector, throwing the website on the ceiling.
        rod(g, white, 0.048, 0.15, 0.36, 0.855, 0.02)
        rod(g, keep(new MeshBasicMaterial({ color: 0xdfeeff, toneMapped: false })), 0.02, 0.004, 0.36, 0.933, 0.02)
      } },
      officeChair: { r: 0.16, build: (g) => {
        box(g, mustard, 0.44, 0.06, 0.42, 0, 0.47, 0)
        box(g, mustard, 0.38, 0.22, 0.04, 0, 0.86, -0.2).rotation.x = -0.1
        box(g, dark, 0.05, 0.36, 0.02, 0, 0.64, -0.21)
        rod(g, dark, 0.025, 0.36, 0, 0.26, 0)
        for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; const f = box(g, dark, 0.28, 0.03, 0.04, Math.cos(a) * 0.14, 0.07, -Math.sin(a) * 0.14); f.rotation.y = a }
      } },
      lamp: { r: 0.05, build: (g) => {
        const cream = matte(0xd9cfb4, 0.5)
        rod(g, cream, 0.12, 0.025, 0, 0.0125, 0)
        rod(g, cream, 0.01, 1.32, 0, 0.66, 0)
        box(g, cream, 0.2, 0.018, 0.018, -0.1, 1.32, 0)
        const shade = rod(g, keep(new MeshStandardMaterial({ color: 0xd9cfb4, roughness: 0.5, side: DoubleSide })), 0.085, 0.13, -0.2, 1.29, 0.02, 0.035)
        shade.rotation.z = -0.35
        add(g, new SphereGeometry(0.035, 12, 8), keep(new MeshBasicMaterial({ color: 0xffe2ae, toneMapped: false })), -0.215, 1.24, 0.02)
        const light = new PointLight(0xffb45e, 1.7, 3.2, 2)
        light.position.set(-0.24, 1.15, 0.05)
        g.add(light)
        lamp(light, 2.6, 1.7)
      } },
    }
    for (const o of room.objects) {
      const piece = pieces[o.kind]
      if (!piece) { console.warn(`interior: no such object: ${o.kind}`); continue }
      const g = new Group()
      piece.build(g)
      g.position.set(o.x, 0, o.z)
      g.rotation.y = (o.turn * Math.PI) / 180
      group.add(g)
      obstacles.push({ x: o.x, z: o.z, r: piece.r })
    }
  }

  // Only now does every piece stand where it belongs.
  if (laptop) {
    const face = laptop.meshes[0]
    face.updateWorldMatrix(true, false)
    const at = face.getWorldPosition(new Vector3())
    const out = face.getWorldDirection(new Vector3())
    Object.assign(laptop.painting, { x: at.x, y: at.y, z: at.z, yaw: Math.atan2(out.x, out.z), tilt: Math.asin(out.y) })
  }

  return {
    group,
    obstacles,
    laptop,
    ceiling,
    setLight(light) { for (const m of moods) m(light === 'evening') },
    /** Muted video may start by itself nearly everywhere; where it may not, the engine calls again on the first tap. */
    play() { if (held < 0) void video?.play().catch(() => {}) },
    slide: () => (held >= 0 ? held : video ? Math.floor((video.currentTime + 0.05) / seconds) : 0),
    /** The photograph itself rather than a place in the video: sharper, and jumping in a video needs the server's help. */
    hold(n) {
      held = n
      video?.pause()
      const image = new Image()
      image.onload = () => {
        if (held !== n) return   // the visitor has moved on
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = Math.min(1600, image.naturalWidth)
        canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
        const old = still
        still = new CanvasTexture(canvas)
        still.colorSpace = SRGBColorSpace
        project(still)
        old?.dispose()
      }
      image.src = `${BASE}${photos[n].photo}`
    },
    release() {
      held = -1
      if (moving && video && video.readyState >= 2) project(moving)
      void video?.play().catch(() => {})
    },
    dispose() {
      if (video) { video.pause(); video.removeAttribute('src'); video.load() }
      still?.dispose()
      laptop?.stop()
      for (const f of extra) f()
      for (const t of textures) t.dispose()
      for (const m of materials) m.dispose()
      for (const g of geometries) g.dispose()
    },
  }
}
