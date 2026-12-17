// simulation-2/src/gallery/ViewCard.tsx
//
// Ours. What appears once a visitor stands in front of something: the words on
// a sheet, or, at the projection, which of the photographs is showing, the name
// a visitor gave it, and the way to the next.

import { useEffect, useState } from 'react'
import type { Gallery, Painting, Photo } from './types'

interface Props {
  gallery: Gallery
  painting: Painting
  /** Which photograph the projection shows, from 0. */
  slide: number
  touch: boolean
  onStep: (by: 1 | -1) => void
  onLeave: () => void
  /** Keep a photograph showing: this one, or another. */
  onHold: (slide: number) => void
}

const BASE = import.meta.env.BASE_URL

/** Where a photograph's name comes from, said plainly — a visitor's, a guess, the lot, or an AI's. */
export function nameSource(p: Photo): string {
  if (p.by === 'claude') return 'Name proposed by Claude, an AI'
  if (p.how === 'lot') return 'A visitor’s name, placed here by lot for now'
  if (p.how === 'words') return 'Named by a visitor, matched by its words'
  return 'Named by a visitor, September 2026'
}

/**
 * Suggest a name. Nothing is sent from here: the form writes an email or a GitHub
 * issue, and the visitor sends it. The artist then adds the name to the show's file.
 */
function Suggest({ gallery, photo, slide, onClose }: { gallery: Gallery; photo: Photo; slide: number; onClose: () => void }) {
  const [name, setName] = useState('')
  const [credit, setCredit] = useState('')
  const [why, setWhy] = useState('')
  const to = gallery.suggest!
  const title = `A name for photograph ${slide + 1}: ${name.trim()}`
  const body = [
    `Photograph: ${slide + 1} (${photo.photo.replace('photos/', '')})`, `Name: ${name.trim()}`,
    `Credit: ${credit.trim() || 'anonymous'}`, ...(why.trim() ? [`Why: ${why.trim()}`] : []),
  ].join('\n')
  const query = (a: string, b: string) => `${a}=${encodeURIComponent(title)}&${b}=${encodeURIComponent(body)}`
  const ready = name.trim().length > 0
  return (
    // Letters typed here must not walk the visitor around the room.
    <form
      className="gallery-suggest"
      onSubmit={(e) => e.preventDefault()}
      onKeyDown={(e) => { e.nativeEvent.stopImmediatePropagation(); e.stopPropagation(); if (e.key === 'Escape') onClose() }}
    >
      <strong>Name photograph {slide + 1}</strong>
      <label>Name <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoFocus /></label>
      <label>Sign it as (optional) <input value={credit} onChange={(e) => setCredit(e.target.value)} maxLength={80} /></label>
      <label>What do you see? (optional) <textarea value={why} onChange={(e) => setWhy(e.target.value)} maxLength={500} rows={2} /></label>
      <p>{ready ? 'This opens a message for you to send.' : 'Write a name first.'} The artist adds names by hand, so it will not appear at once.</p>
      <div className="gallery-suggest-actions">
        {ready && <a className="load-more" href={`mailto:${to.email}?${query('subject', 'body')}`}>By email</a>}
        {ready && <a className="load-more" href={`${to.issues}?${query('title', 'body')}`} target="_blank" rel="noreferrer">On GitHub (public)</a>}
        <button type="button" className="link-button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

export default function ViewCard({ gallery, painting: p, slide, touch, onStep, onLeave, onHold }: Props) {
  const photos = gallery.photos ?? []
  const photo = p.slideshow ? photos[slide % photos.length] : undefined
  const ahead = photos.findIndex((q, i) => i > slide && !q.name)
  const nextOpen = ahead >= 0 ? ahead : photos.findIndex((q) => !q.name)
  const link = photo?.photo ?? p.photo
  const [naming, setNaming] = useState(false)
  useEffect(() => setNaming(false), [p])
  const what = p.slideshow ? 'photograph' : 'work'
  if (naming && photo && gallery.suggest) {
    return <section className="gallery-card"><Suggest key={slide} gallery={gallery} photo={photo} slide={slide} onClose={() => setNaming(false)} /></section>
  }
  return (
    <section className="gallery-card">
      <button className="load-more" onClick={() => onStep(-1)} aria-label={`Previous ${what}`}>←</button>
      <div className="gallery-card-text">
        <strong>{photo ? (photo.name ?? gallery.untitled) : p.name}</strong>
        {photo
          ? <span>{photo.name ? `${nameSource(photo)} · ` : ''}{slide + 1} of {photos.length} · photograph by {p.artist}, {p.year}</span>
          : <span>{p.alt}</span>}
        <span>
          {link && <><a href={`${BASE}${link}`} target="_blank" rel="noreferrer">{photo ? 'Full photograph' : 'Open the picture'}</a> · </>}
          {photo && gallery.suggest && <><button className="link-button" onClick={() => { onHold(slide); setNaming(true) }}>Suggest a name</button> · </>}
          {photo && nextOpen >= 0 && <><button className="link-button" onClick={() => onHold(nextOpen)}>Next without a name</button> · </>}
          <button className="link-button" onClick={onLeave}>Step back{touch ? '' : ' (Esc)'}</button>
        </span>
      </div>
      <button className="load-more" onClick={() => onStep(1)} aria-label={`Next ${what}`}>→</button>
    </section>
  )
}
