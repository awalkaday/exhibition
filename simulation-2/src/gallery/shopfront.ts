// simulation-2/src/gallery/shopfront.ts
//
// Ours, not vendored. What makes the box a former shop: the window onto the
// street, the door beside it, and the slideshow on the back wall. All of it is
// optional — a gallery.json without `shopfront` or `screen` builds without them.

import {
  BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  SRGBColorSpace, VideoTexture, type BufferGeometry, type Material, type Texture,
} from 'three'
import type { Screen, Shopfront } from './types'

export interface Props { group: Group; play(): void; dispose(): void }

const WOOD = 0x3a241b
const PAINTED = 0xf3f1ec

/** Daylight through glass, with the shop lettering on it. Drawn mirrored: it is meant for the street. */
function glassTexture(w: number, h: number, lettering?: string): Texture | null {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.round((1024 * h) / w)
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height)
  sky.addColorStop(0, '#eef4f8')
  sky.addColorStop(0.55, '#d5dfe4')
  sky.addColorStop(1, '#b3bab8')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (lettering) {
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.fillStyle = '#23409a'   // the blue of Hectolitre's own Trait d'Union publication
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${canvas.height * 0.15}px system-ui, sans-serif`
    ctx.fillText(lettering, canvas.width / 2, canvas.height * 0.24, canvas.width * 0.8)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function buildProps(front: Shopfront | undefined, screen: Screen | undefined): Props {
  const group = new Group()
  const geometries: BufferGeometry[] = []
  const materials: Material[] = []
  const textures: Texture[] = []
  let video: HTMLVideoElement | null = null

  const keep = <M extends Material>(m: M): M => { materials.push(m); return m }
  const mesh = (g: BufferGeometry, m: Material, x: number, y: number, z: number): Mesh => {
    geometries.push(g)
    const o = new Mesh(g, m)
    o.position.set(x, y, z)
    group.add(o)
    return o
  }

  if (front) {
    const { door, window: win, z } = front
    const paint = keep(new MeshStandardMaterial({ color: PAINTED, roughness: 0.6 }))
    const box = (w: number, h: number, d: number, m: Material, x: number, y: number, depth: number) =>
      mesh(new BoxGeometry(w, h, d), m, x, y, depth)

    // The window: glass set back in the wall, a frame around it.
    const w = win.to - win.from, h = win.top - win.sill
    const cx = (win.from + win.to) / 2, cy = (win.sill + win.top) / 2
    const glass = glassTexture(w, h, win.lettering)
    if (glass) textures.push(glass)
    const pane = mesh(new PlaneGeometry(w, h), keep(new MeshBasicMaterial(
      glass ? { map: glass, toneMapped: false, fog: false } : { color: 0xd5dfe4 })), cx, cy, z + 0.2)
    pane.rotation.y = Math.PI
    const f = 0.06
    box(w, f, 0.06, paint, cx, win.top - f / 2, z + 0.16)
    box(w, f, 0.06, paint, cx, win.sill + f / 2, z + 0.16)
    box(f, h, 0.06, paint, win.from + f / 2, cy, z + 0.16)
    box(f, h, 0.06, paint, win.to - f / 2, cy, z + 0.16)
    box(w + 0.1, 0.04, 0.24, paint, cx, win.sill + 0.02, z + 0.06)   // the sill

    // The door: a panelled leaf in its frame, closed. A visit begins inside.
    const wood = keep(new MeshStandardMaterial({ color: WOOD, roughness: 0.55 }))
    const dark = keep(new MeshStandardMaterial({ color: 0x2a1912, roughness: 0.6 }))
    const brass = keep(new MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.35, metalness: 0.7 }))
    const dw = door.to - door.from, dx = (door.from + door.to) / 2
    box(dw, door.height, 0.04, wood, dx, door.height / 2, z - 0.02)
    for (const [y, ph] of [[door.height * 0.7, door.height * 0.42], [door.height * 0.24, door.height * 0.3]]) {
      box(dw * 0.66, ph, 0.02, dark, dx, y, z - 0.045)
    }
    box(0.03, 0.14, 0.05, brass, door.to - 0.07, 1.05, z - 0.06)
    const j = 0.06
    box(j, door.height + j, 0.06, paint, door.from - j / 2, (door.height + j) / 2, z - 0.03)
    box(j, door.height + j, 0.06, paint, door.to + j / 2, (door.height + j) / 2, z - 0.03)
    box(dw, j, 0.06, paint, dx, door.height + j / 2, z - 0.03)
  }

  if (screen) {
    const border = keep(new MeshBasicMaterial({ color: 0x0b0b0b }))
    mesh(new PlaneGeometry(screen.size + 0.05, screen.size + 0.05), border, screen.x, screen.y, screen.z - 0.01).rotation.y = screen.yaw
    video = document.createElement('video')
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = 'auto'
    const texture = new VideoTexture(video)
    texture.colorSpace = SRGBColorSpace
    // The file is 16:9 with black sides; only its square middle is the photograph.
    const [from, to] = screen.crop ?? [0, 1]
    texture.repeat.set(to - from, 1)
    texture.offset.set(from, 0)
    textures.push(texture)
    const material = keep(new MeshBasicMaterial({ color: 0x1a1a1a, toneMapped: false }))
    const face = mesh(new PlaneGeometry(screen.size, screen.size), material, screen.x, screen.y, screen.z)
    face.rotation.y = screen.yaw
    // Dark until there is a picture, so a slow connection never shows a white hole.
    video.addEventListener('loadeddata', () => {
      material.map = texture
      material.color.set(0xffffff)
      material.needsUpdate = true
    }, { once: true })
    video.src = `${import.meta.env.BASE_URL}${screen.src}`
  }

  return {
    group,
    /** Muted video may start by itself nearly everywhere; where it may not, the engine calls again on the first tap. */
    play() { void video?.play().catch(() => {}) },
    dispose() {
      if (video) { video.pause(); video.removeAttribute('src'); video.load() }
      for (const t of textures) t.dispose()
      for (const m of materials) m.dispose()
      for (const g of geometries) g.dispose()
    },
  }
}
