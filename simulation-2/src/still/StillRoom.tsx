// simulation-2/src/still/StillRoom.tsx
//
// Ours. The same room without WebGL: photographed beforehand from a few places
// (scripts/build-still-room.mjs) and put around the visitor as the inside of a cube,
// which any browser can turn with CSS. For browsers whose 3D graphics are switched
// off, missing or broken. Everything in the room can be stepped up to, as in 3D.
//
// Directions follow three.js: x and z along the floor, y up, a camera turned by
// `turn` looks along (-sin turn, -cos turn). CSS has y pointing down.

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'react-router-dom'
import still from '../../rooms/still-room.json'
import Hud from '../gallery/Hud'
import ViewCard from '../gallery/ViewCard'
import LoadError from '../components/LoadError'
import { Threshold } from '../components/Logos'
import { words } from '../lib/words'
import { BASE } from '../lib/base'
import { loadGallery } from '../lib/data'
import type { Gallery, Light, Painting } from '../gallery/types'
import SwitchOn from './SwitchOn'

type Place = (typeof still.places)[number]
/** A place's name in the page's language. */
const placeName = (p: Place) => words().places[p.id] ?? p.name
interface Look { turn: number; pitch: number }

const HALF = 512          // half a side of the cube, px
const METRE = 80          // px; the room's far corner stays inside the cube
const FINE = 5            // things in the room are laid out this much larger, then shrunk, to stay sharp
const FOV = 70
const DRAG_PX = 6
const UP = 1.4            // how far up or down one can look, radians

const picture = (light: Light, place: Place, side: number) => `${BASE}still/${light}/${place.id}-${side}.webp?v=${still.version}`
const SIDES = [0, 1, 2, 3].map((k) => `rotateY(${k * 90}deg)`).concat('rotateX(-90deg)', 'rotateX(90deg)')

/** Where to look from a place to see a point. */
function towards(from: Place, to: { x: number; y?: number; z: number }): Look {
  const dx = to.x - from.x, dz = to.z - from.z
  return { turn: Math.atan2(-dx, -dz), pitch: Math.max(-UP, Math.min(UP, Math.atan2((to.y ?? still.eye) - still.eye, Math.hypot(dx, dz)))) }
}
const distance = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
/** The turn from a to b, the short way round. */
const between = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

/** Everything that can be stepped up to; the laptop and the ceiling were measured in the 3D room. */
function stopsOf(g: Gallery): Painting[] {
  const own = { artist: '', year: 0, room: '', tile: 0 }
  const [laptop, ceiling] = still.others
  return [
    ...g.paintings,
    ...(g.laptop ? [{ ...own, ...laptop, slug: 'laptop', kind: 'laptop' as const, name: g.laptop.name, alt: g.laptop.text, photo: g.laptop.src }] : []),
    ...(g.ceiling ? [{ ...own, ...ceiling, slug: 'ceiling', kind: 'ceiling' as const, name: g.ceiling.name, alt: g.ceiling.text, photo: g.ceiling.photo }] : []),
  ]
}

/** Load a room's six sides before showing them, so that it never appears in pieces. */
const ready = (light: Light, place: Place) => Promise.all(SIDES.map((_, side) => {
  const image = new Image()
  image.src = picture(light, place, side)
  return image.decode()
}))

/** `reason` is what the browser said when it refused; absent when the visitor asked for this version. */
export default function StillRoom({ reason }: { reason?: string }) {
  const [search] = useSearchParams()
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [wanted, setWanted] = useState<{ place: Place; light: Light }>({ place: still.places[0], light: search.get('light') === 'day' ? 'day' : 'evening' })
  const [shown, setShown] = useState<typeof wanted | null>(null)
  const [viewing, setViewing] = useState<Painting | null>(null)
  const [slide, setSlide] = useState(0)
  const [held, setHeld] = useState(false)
  const [muted, setMuted] = useState(false)
  const [caption, setCaption] = useState<string | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const cube = useRef<HTMLDivElement>(null)
  const look = useRef<Look>({ turn: Math.PI + 0.12, pitch: -0.03 })
  const glide = useRef(0)
  const dragged = useRef(false)
  const calm = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, [])
  const stops = useMemo(() => (gallery ? stopsOf(gallery) : []), [gallery])

  useEffect(() => {
    let gone = false
    setFailed(false)
    loadGallery().then((g) => {
      if (gone) return
      setGallery(g)
      // A link to one thing in the room opens it.
      const asked = search.get('project')
      const p = asked === null ? undefined : stopsOf(g).find((s) => s.project === Number(asked))
      if (p) { look.current = towards(still.places[0], p); setViewing(p) }
    }, () => { if (!gone) setFailed(true) })
    return () => { gone = true }
    // The query is read once, when the visit starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  useEffect(() => {
    let gone = false
    ready(wanted.light, wanted.place).then(() => { if (!gone) setShown(wanted) }, () => { if (!gone) setFailed(true) })
    return () => { gone = true }
  }, [wanted, attempt])

  // ---- looking around ----

  const draw = useCallback(() => {
    const box = frame.current, inside = cube.current
    if (!box || !inside) return
    // A tall phone would see a sliver of the room at the same angle: open it up.
    const fov = box.clientWidth < box.clientHeight ? 85 : FOV
    const depth = box.clientHeight / 2 / Math.tan((fov * Math.PI) / 360)
    box.style.perspective = `${depth}px`
    inside.style.transform = `translateZ(${depth}px) rotateX(${look.current.pitch}rad) rotateY(${-look.current.turn}rad)`
  }, [])
  useEffect(() => {
    draw()
    window.addEventListener('resize', draw)
    return () => { window.removeEventListener('resize', draw); cancelAnimationFrame(glide.current) }
  }, [draw, shown, gallery])

  const turnBy = useCallback((turn: number, pitch: number) => {
    cancelAnimationFrame(glide.current)
    look.current = { turn: look.current.turn + turn, pitch: Math.max(-UP, Math.min(UP, look.current.pitch + pitch)) }
    draw()
  }, [draw])

  const turnTo = useCallback((to: Look) => {
    cancelAnimationFrame(glide.current)
    if (calm) { look.current = to; draw(); return }
    const from = look.current, by = between(from.turn, to.turn), began = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - began) / 450), k = t * t * (3 - 2 * t)
      look.current = { turn: from.turn + by * k, pitch: from.pitch + (to.pitch - from.pitch) * k }
      draw()
      if (t < 1) glide.current = requestAnimationFrame(step)
    }
    glide.current = requestAnimationFrame(step)
  }, [calm, draw])

  const drag = useRef<{ id: number; x: number; y: number; far: number } | null>(null)
  const onDown = (e: React.PointerEvent) => {
    if (drag.current || e.button !== 0) return
    dragged.current = false
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current, box = frame.current
    if (!d || !box || e.pointerId !== d.id) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    d.far += Math.abs(dx) + Math.abs(dy)
    d.x = e.clientX
    d.y = e.clientY
    if (d.far > DRAG_PX && !dragged.current) { dragged.current = true; box.setPointerCapture(d.id) }
    const each = ((FOV * Math.PI) / 180) / box.clientHeight
    turnBy(dx * each, dy * each)
  }
  const onUp = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    // After the click that ends this drag, so that the next one, or the Enter key, counts.
    window.setTimeout(() => { dragged.current = false })
  }

  // ---- going somewhere ----

  const go = useCallback((place: Place) => { setCaption(null); setWanted((w) => ({ ...w, place })) }, [])
  const come = (p: Painting) => { setCaption(null); turnTo(towards(wanted.place, p)); setViewing(p) }
  const leave = useCallback(() => { setViewing(null); setHeld(false) }, [])
  const hold = (n: number) => { setSlide(n); setHeld(true) }
  const step = (by: 1 | -1) => {
    if (!viewing || !gallery) return
    if (viewing.slideshow && gallery.photos) { hold((slide + by + gallery.photos.length) % gallery.photos.length); return }
    come(stops[(stops.indexOf(viewing) + by + stops.length) % stops.length])
  }

  /** The place that lies ahead, or behind: the arrow keys walk between them. */
  const walk = (behind: boolean) => {
    const facing = look.current.turn + (behind ? Math.PI : 0)
    const next = still.places
      .filter((p) => p !== wanted.place && Math.abs(between(facing, towards(wanted.place, p).turn)) < 1.1)
      .sort((a, b) => distance(wanted.place, a) - distance(wanted.place, b))[0]
    if (next) go(next)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (viewing) {
        if (e.code === 'Escape') leave()
        else if (e.code === 'ArrowRight') step(1)
        else if (e.code === 'ArrowLeft') step(-1)
        return
      }
      const does: Record<string, () => void> = {
        ArrowLeft: () => turnBy(0.12, 0), KeyA: () => turnBy(0.12, 0), ArrowRight: () => turnBy(-0.12, 0), KeyD: () => turnBy(-0.12, 0),
        ArrowUp: () => walk(false), KeyW: () => walk(false), ArrowDown: () => walk(true), KeyS: () => walk(true),
        PageUp: () => turnBy(0, 0.12), PageDown: () => turnBy(0, -0.12),
      }
      if (does[e.code]) { e.preventDefault(); does[e.code]() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // ---- the projection goes on by itself ----

  const count = gallery?.photos?.length ?? 0
  useEffect(() => {
    if (!count || held || calm) return
    const timer = window.setInterval(() => { if (!document.hidden) setSlide((s) => (s + 1) % count) }, (gallery?.slideshow?.seconds ?? 5) * 1000)
    return () => window.clearInterval(timer)
  }, [count, held, calm, gallery])

  if (failed) return <div className="gallery"><div className="gallery-loading"><LoadError what={words().theRoom} onRetry={() => setAttempt((a) => a + 1)} /></div></div>
  if (!gallery || !shown) return <div className="gallery"><Threshold /></div>

  /** Something in the room as a flat element: its size in metres, and where it is from here. */
  const at = (o: { x: number; y: number; z: number; w: number; h: number }, turned: string): CSSProperties => {
    const w = o.w * METRE * FINE, h = o.h * METRE * FINE
    return {
      width: w, height: h, left: -w / 2, top: -h / 2,
      transform: `translate3d(${(o.x - shown.place.x) * METRE}px, ${(still.eye - o.y) * METRE}px, ${(o.z - shown.place.z) * METRE}px) ${turned} scale(${1 / FINE})`,
    }
  }
  /** Not when a drag happens to end on it. */
  const press = (act: () => void) => () => { if (!dragged.current) act() }
  const photo = gallery.photos?.[slide]

  return (
    <div className="gallery">
      <div
        ref={frame} className={shown.light === 'day' ? 'still still-day' : 'still'} role="group" aria-label={`${gallery.rooms[0].title}, ${placeName(shown.place).toLowerCase()}`}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} inert={Boolean(viewing)}
      >
        <div ref={cube} className="still-cube">
          {SIDES.map((side, k) => (
            <img
              key={k} className="still-side" src={picture(shown.light, shown.place, k)} alt="" draggable={false}
              style={{ transform: `${side} translateZ(${-HALF}px)` }}
            />
          ))}
          {still.places.filter((p) => p !== shown.place).map((p) => (
            <button
              key={p.id} className="still-spot" aria-label={words().goTo(placeName(p).toLowerCase())} style={at({ x: p.x, y: 0.02, z: p.z, w: 0.5, h: 0.5 }, 'rotateX(90deg)')}
              onClick={press(() => go(p))} onFocus={(e) => { if (e.target.matches(':focus-visible')) turnTo(towards(shown.place, { ...p, y: 0 })) }}
              onPointerEnter={() => setCaption(placeName(p))} onPointerLeave={() => setCaption(null)}
            />
          ))}
          {stops.map((p) => (
            <button
              key={p.project} className="still-thing" aria-label={p.name} style={at({ ...p, y: p.y ?? still.eye }, `rotateY(${p.yaw}rad) rotateX(${p.tilt ?? 0}rad)`)}
              onClick={press(() => come(p))} onFocus={(e) => { if (e.target.matches(':focus-visible')) turnTo(towards(shown.place, p)) }}
              onPointerEnter={() => setCaption(p.name)} onPointerLeave={() => setCaption(null)}
            >
              {p.slideshow && photo && <img src={`${BASE}${photo.thumb}`} alt="" draggable={false} />}
            </button>
          ))}
        </div>
      </div>

      {viewing && (
        <div className="still-view" onClick={leave}>
          {viewing.kind === 'laptop' && gallery.laptop
            ? <>
                <video key="film" src={`${BASE}${viewing.photo}`} poster={`${BASE}${gallery.laptop.poster}`} autoPlay muted loop playsInline onClick={(e) => e.stopPropagation()} />
                {gallery.laptop.sound?.src && <audio src={`${BASE}${gallery.laptop.sound.src}`} autoPlay loop muted={muted} />}
              </>
            : <img src={`${BASE}${viewing.slideshow && photo ? photo.photo : viewing.photo}`} alt={(viewing.slideshow ? photo?.alt : viewing.alt) ?? viewing.name} />}
        </div>
      )}

      {!viewing && (
        <Hud
          still rooms={gallery.rooms} roomTitle={gallery.rooms[0].title} caption={caption} locked={false} mode="walk" touch
          about={gallery.about} light={wanted.light} onLight={(light) => setWanted((w) => ({ ...w, light }))}
          onPhotographs={() => { const p = stops.find((s) => s.slideshow); if (p) come(p) }} onTeleport={() => go(still.places[0])}
        />
      )}
      {viewing && (
        <ViewCard
          gallery={gallery} painting={viewing} slide={slide} touch={false} muted={muted}
          onMute={setMuted} onStep={step} onLeave={leave} onHold={hold}
        />
      )}
      {reason !== undefined && !viewing && <SwitchOn reason={reason} />}
    </div>
  )
}
