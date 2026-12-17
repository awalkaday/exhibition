// simulation-2/src/gallery/ViewCard.tsx
//
// Ours. What appears once a visitor stands in front of something: the words on
// a sheet, or, at the projection, which of the photographs is showing, the name
// a visitor gave it, and the way to the next.

import type { Gallery, Painting } from './types'

interface Props {
  gallery: Gallery
  painting: Painting
  /** Which photograph the projection shows, from 0. */
  slide: number
  touch: boolean
  onStep: (by: 1 | -1) => void
  onLeave: () => void
}

const BASE = import.meta.env.BASE_URL

export default function ViewCard({ gallery, painting: p, slide, touch, onStep, onLeave }: Props) {
  const photos = gallery.photos ?? []
  const photo = p.slideshow ? photos[slide % photos.length] : undefined
  const link = photo?.photo ?? p.photo
  const what = p.slideshow ? 'photograph' : 'work'
  return (
    <section className="gallery-card">
      <button className="load-more" onClick={() => onStep(-1)} aria-label={`Previous ${what}`}>←</button>
      <div className="gallery-card-text">
        <strong>{photo ? (photo.name ?? gallery.untitled) : p.name}</strong>
        {photo
          ? <span>{photo.name ? 'Named by a visitor · ' : ''}{slide + 1} of {photos.length} · photograph by {p.artist}, {p.year}</span>
          : <span>{p.alt}</span>}
        <span>
          {link && <><a href={`${BASE}${link}`} target="_blank" rel="noreferrer">{photo ? 'Full photograph' : 'Open the picture'}</a> · </>}
          <button className="link-button" onClick={onLeave}>Step back{touch ? '' : ' (Esc)'}</button>
        </span>
      </div>
      <button className="load-more" onClick={() => onStep(1)} aria-label={`Next ${what}`}>→</button>
    </section>
  )
}
