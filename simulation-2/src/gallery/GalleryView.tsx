// simulation-2/src/gallery/GalleryView.tsx
//
// Adapted from KilledByAPixel/fxhashArchive's src/gallery/GalleryView.tsx (MIT
// licensed — see simulation-2/THIRD_PARTY_LICENSES/fxhashArchive-LICENSE).
// Two changes. Standing in front of a print shows ViewCard. And the `Viewer` overlay is gone. In the source, walking up to a
// piece opens a full-screen runner that re-executes its generative code — there's
// no equivalent for a photograph, so `mode === 'view'`
// means the camera has arrived in front of it. When 3D fails, the page is told (`onFail`).

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { loadGallery } from '../lib/data'
import LoadError from '../components/LoadError'
import { Threshold } from '../components/Logos'
import { words } from '../lib/words'
import type { Gallery, Light, Painting, Pose, Room } from './types'
import { GalleryEngine, type Mode } from './engine'
import { chooseQuality, chooseSmall, loadAtlases, probeCapabilities, type Quality } from './load'
import { standingPose, type ScreenRect } from './approach'
import { parseGalleryQuery } from './query'
import Hud from './Hud'
import ViewCard from './ViewCard'

/** Where a visit begins: in front of the linked painting, inside the linked room, or in the lobby. */
export function spawnFor(gallery: Gallery, search: string): Pose {
  const q = parseGalleryQuery(search)
  const painting = q.project !== undefined ? gallery.paintings.find((p) => p.project === q.project) : undefined
  if (painting) return standingPose(painting)
  const room = q.room ? gallery.rooms.find((r) => r.id === q.room) : undefined
  return room ? room.entry : gallery.spawn
}

/** `onFail` is called when 3D cannot start, or stops for good: the page then shows the room in still pictures. */
export default function GalleryView({ onFail }: { onFail: (why: string) => void }) {
  const [search] = useSearchParams()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GalleryEngine | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [hovered, setHovered] = useState<Painting | null>(null)
  const [room, setRoom] = useState<Room | null>(null)
  const [locked, setLocked] = useState(false)
  const [mode, setMode] = useState<Mode>('walk')
  const [view, setView] = useState<{ painting: Painting; rect: ScreenRect } | null>(null)

  /** Which photograph the projection shows while a visitor stands in front of it. */
  const [slide, setSlide] = useState(0)
  /** Evening first, as the first visitors found it. `?light=day` starts in the day. */
  const [light, setLight] = useState<Light>(search.get('light') === 'day' ? 'day' : 'evening')
  const switchLight = (to: Light) => { setLight(to); engineRef.current?.setLight(to) }
  const [muted, setMuted] = useState(false)
  const atScreen = Boolean(view?.painting.slideshow)
  useEffect(() => {
    if (!atScreen) return
    const read = () => setSlide(engineRef.current?.slide() ?? 0)
    read()
    const timer = window.setInterval(read, 200)
    return () => window.clearInterval(timer)
  }, [atScreen])

  /** At the projection, the next photograph; anywhere else, the next thing in the room. Round and round. */
  const step = (by: 1 | -1) => {
    const engine = engineRef.current
    if (!gallery || !view || !engine) return
    if (view.painting.slideshow && gallery.photos) {
      const n = gallery.photos.length
      const to = (engine.slide() + by + n) % n
      engine.holdSlide(to)
      setSlide(to)
      return
    }
    const stops = [...gallery.paintings, ...engine.others]
    const n = stops.length
    const i = stops.findIndex((p) => p.project === view.painting.project)
    engine.approach(stops[(i + by + n) % n])
  }
  const toPhotographs = () => {
    const screen = gallery?.paintings.find((p) => p.slideshow)
    if (screen && !atScreen) engineRef.current?.approach(screen)
  }
  useEffect(() => {
    if (!view) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') engineRef.current?.leaveView()
      else if (e.code === 'ArrowRight') step(1)
      else if (e.code === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const [quality, setQuality] = useState<Quality>('low')
  const touch = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    loadGallery().then(
      (g) => { if (!cancelled) setGallery(g) },
      () => { if (!cancelled) setStatus('error') },
    )
    return () => { cancelled = true }
  }, [attempt])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!gallery || !canvas) return
    let cancelled = false
    let engine: GalleryEngine | null = null
    ;(async () => {
      try {
        const caps = probeCapabilities()
        const small = chooseSmall(caps.maxTextureSize, Math.min(window.screen.width, window.screen.height))
      const chosen = chooseQuality(touch, caps.maxTextureSize)
      setQuality(chosen)
        const atlases = await loadAtlases(gallery, small, caps.maxAnisotropy)
        if (cancelled) { for (const t of atlases) t?.dispose(); return }
        engine = new GalleryEngine(canvas, gallery, atlases, small, chosen, {
          onHover: setHovered,
          onRoom: setRoom,
          onLock: setLocked,
          onMode: (m) => { setMode(m); if (m !== 'view') setView(null) },
          onArrive: (painting, rect) => setView({ painting, rect }),
          onLost: () => onFail('the 3D graphics stopped while the room was open'),
        })
        engineRef.current = engine
        engine.setLight(light)
        engine.start(spawnFor(gallery, `?${search.toString()}`))
        setStatus('ready')
      } catch (err) {
        // WebGLRenderer construction, a shader compile, anything in loadAtlases —
        // all of it can throw. Trying again would end the same way, so the room is
        // shown without 3D instead.
        if (!cancelled) {
          console.warn('gallery: failed to start the engine', err)
          onFail(err instanceof Error ? err.message : String(err))
        }
      }
    })()
    return () => {
      cancelled = true
      engine?.dispose()
      engineRef.current = null
    }
    // The query is read once, when the visit starts; editing the URL later does not teleport.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gallery])

  return (
    <div className="gallery">
      <canvas ref={canvasRef} className="gallery-canvas" />
      {status === 'loading' && <Threshold />}
      {status === 'error' && (
        <div className="gallery-loading"><LoadError what={words().theGallery} onRetry={() => setAttempt((a) => a + 1)} /></div>
      )}
      {gallery && status === 'ready' && (
        <Hud
          rooms={gallery.rooms}
          roomTitle={room?.title}
          caption={hovered ? hovered.name : null}
          locked={locked}
          mode={mode}
          touch={touch}
          about={gallery.about}
          light={light}
          onLight={switchLight}
          onPhotographs={gallery.slideshow ? toPhotographs : undefined}
          onTeleport={(r) => engineRef.current?.teleport(r.entry)}
        />
      )}
      {gallery && view && mode === 'view' && (
        <ViewCard
          gallery={gallery}
          painting={view.painting}
          slide={slide}
          touch={touch}
          muted={muted}
          onMute={(off) => { setMuted(off); engineRef.current?.muteLaptop(off) }}
          onStep={step}
          onLeave={() => engineRef.current?.leaveView()}
          onHold={(n) => { engineRef.current?.holdSlide(n); setSlide(n) }}
        />
      )}
    </div>
  )
}
