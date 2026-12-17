// simulation-2/src/gallery/Suggest.tsx
//
// Ours. Suggesting a name for a photograph, the same way at the projection in the
// room and in the list version.

import { useState } from 'react'
import type { Gallery, Photo } from './types'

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
export function Suggest({ gallery, photo, slide, onClose }: { gallery: Gallery; photo: Photo; slide: number; onClose: () => void }) {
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
