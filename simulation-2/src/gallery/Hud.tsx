// simulation-2/src/gallery/Hud.tsx
//
// Adapted from KilledByAPixel/fxhashArchive's src/gallery/Hud.tsx (MIT licensed —
// see simulation-2/THIRD_PARTY_LICENSES/fxhashArchive-LICENSE). Changes from the
// source, all cosmetic/copy, no structural ones:
//   - the Rooms panel lists rooms flatly instead of splitting into Eras/Artists —
//     this show has two rooms, not a chronology of solo rooms, so 'era'/'solo'
//     never fire and the split would just render two empty headings
//   - "see it run" language dropped from both control hints — nothing here runs,
//     a mark is a photograph, not generative code
//   - the About panel's exit link now leaves the app for the main site, since
//     there is no second in-app route ("the rest of the archive") to send it to

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Hosts } from '../components/Logos'
import { REPO_URL, SITE_URL } from '../lib/links'
import { pre, siteIn } from '../lib/i18n'
import { words } from '../lib/words'
import { LangHint, LangSwitch } from '../components/LangSwitch'
import type { AboutPanel, Light, Room } from './types'
import type { Mode } from './engine'

interface Props {
  rooms: Room[]
  roomTitle?: string
  /** What the crosshair is on: "Name — Artist, Year", or null. */
  caption: string | null
  locked: boolean
  mode: Mode
  /** A coarse pointer: no pointer lock, different hints. */
  touch: boolean
  onTeleport: (room: Room) => void
  /** Straight to the projection, where the photographs can be leafed through. */
  onPhotographs?: () => void
  light: Light
  onLight: (light: Light) => void
  /** The lobby's wall text. No text, no About button — old gallery.json has none. */
  about?: AboutPanel[]
  /** The room in still pictures: other hints. */
  still?: boolean
}

/**
 * The little that sits over the canvas. Everything is pointer-events: none except
 * the controls, so the canvas still gets the clicks that lock the pointer.
 */
export default function Hud({ rooms, roomTitle, caption, locked, mode, touch, onTeleport, onPhotographs, light, onLight, about, still }: Props) {
  // Both panels hang off the same corner, so at most one is ever open.
  const [panel, setPanel] = useState<'rooms' | 'about' | null>(null)
  const w = words()
  const STILL_HINT = w.stillHint
  const open = panel === 'rooms'
  /**
   * Whether the visitor has done anything yet. The opening hint stands until
   * they have, then goes for good.
   *
   * On a mouse that is the pointer locking, which is what the first click does.
   * A touch screen never locks the pointer — the engine returns early for a
   * touch pointerType on purpose — so waiting on `locked` there meant waiting
   * forever, and the hint written for touch readers was the one hint no touch
   * reader could dismiss. A tap is the touch equivalent of that first click, and
   * any tap counts: the HUD is pointer-events: none but for its buttons, so the
   * taps that matter land on the canvas and only a window listener sees them.
   */
  const [acted, setActed] = useState(false)
  useEffect(() => { if (locked) setActed(true) }, [locked])
  useEffect(() => {
    if (!touch || acted) return
    const done = () => setActed(true)
    window.addEventListener('pointerdown', done, { once: true })
    return () => window.removeEventListener('pointerdown', done)
  }, [touch, acted])
  // Clicking back into the room takes the mouse pointer, and with it any way to
  // close a panel you left open. So the room closes it for you.
  useEffect(() => { if (locked) setPanel(null) }, [locked])

  // Flat, alphabetical by title. White and black this year; open to more later.
  const roomList = [...rooms].filter((r) => r.kind !== 'lobby').sort((a, b) => a.title.localeCompare(b.title))
  const go = (r: Room) => { onTeleport(r); setPanel(null) }

  return (
    <div className="gallery-hud">
      <div className="gallery-hud-top">
        <span className="gallery-room">{roomTitle}</span>
        {/* One room needs no list of rooms. */}
        {roomList.length > 0 && (
          <button className="load-more gallery-rooms-button" onClick={() => setPanel((p) => (p === 'rooms' ? null : 'rooms'))} aria-expanded={open}>
            {w.rooms}
          </button>
        )}
        <button className="load-more gallery-rooms-button" onClick={() => onLight(light === 'evening' ? 'day' : 'evening')} aria-label={w.lightTo(light === 'evening' ? 'day' : 'evening')}>
          {light === 'evening' ? w.day : w.evening}
        </button>
        {onPhotographs && <button className="load-more gallery-rooms-button" onClick={onPhotographs}>{w.photos}</button>}
        <Link className="load-more gallery-rooms-button" to={`${pre()}/list/`}>{w.list}</Link>
        {about && about.length > 0 && (
          <button className="load-more gallery-rooms-button" onClick={() => setPanel((p) => (p === 'about' ? null : 'about'))} aria-expanded={panel === 'about'}>
            {w.about}
          </button>
        )}
        <LangSwitch className="gallery-lang" />
      </div>
      {!panel && !acted && <LangHint className="gallery-lang-hint" />}

      {open && (
        <nav className="gallery-rooms" aria-label={w.rooms}>
          <ul>{roomList.map((r) => <li key={r.id}><button className="link-button" onClick={() => go(r)}>{r.title}</button></li>)}</ul>
        </nav>
      )}

      {panel === 'about' && about && (
        <aside className="gallery-rooms gallery-about" aria-label={w.about}>
          {about.map((p) => (
            <section key={p.heading}>
              <h4>{p.heading}</h4>
              {/* The lines are broken to fit a wall; run together they are the
                  sentences they always were. On a touch screen the controls block
                  has its own wording — the wall's copy names keys this reader has
                  none of — and every other block reads the same either way. */}
              <p>{(p.touch && still ? STILL_HINT : p.touch && touch ? p.touch : p.lines).join(' ')}</p>
              {p.link && <p><a href={p.link.url} target="_blank" rel="noreferrer noopener">{p.link.text}</a></p>}
            </section>
          ))}
          <Hosts />
          <p><a href={siteIn('credits')}>{w.credits}</a></p>
          <p><a href={siteIn('rights')}>{w.rights}</a></p>
          <p><Link to={`${pre()}/documentation/`}>{w.installationPhotos}</Link></p>
          {/* The way out of the building — out to the main site, not to a second
              in-app route, since this app has only ever the one. */}
          <p><a href={pre() ? `${SITE_URL}${pre().slice(1)}/` : SITE_URL}>{w.leave}</a></p>
          <p><a href={REPO_URL} target="_blank" rel="noreferrer noopener">{w.source}</a></p>
        </aside>
      )}

      {mode === 'walk' && locked && <div className="gallery-crosshair" aria-hidden="true" />}
      {/* Nothing from the walk while a panel is up. The Rooms list runs down the
          right of the screen and can reach the bottom of it, straight through the
          hint in the middle and the controls line along the bottom; the caption
          shares the middle too, and names whatever the crosshair happens to be on
          behind the menu, which is not what the reader is looking at. */}
      {mode === 'walk' && !panel && caption && <p className="gallery-caption">{caption}</p>}
      {mode === 'walk' && !panel && !touch && !locked && <p className="gallery-hint">{w.clickToLook}</p>}
      {/* One opening hint each, in the reader's own controls, and both gone the
          moment they do anything. See `acted` for why touch cannot use `locked`. */}
      {mode === 'walk' && !panel && !acted && (
        <p className="gallery-hint gallery-hint-bottom">
          <strong className="gallery-lead">{w.lead}</strong>
          {still
            ? w.hintStill
            : touch
            ? w.hintTouch
            : w.hintKeys}
        </p>
      )}
    </div>
  )
}
