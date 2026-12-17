// simulation-2/src/gallery/ViewCard.tsx
//
// Ours. What appears once a visitor stands in front of something: the words on
// a sheet, or, at the projection, which of the photographs is showing, the name
// a visitor gave it, and the way to the next.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { nameSource, Suggest } from './Suggest'
import { BASE } from '../lib/base'
import type { Gallery, Painting } from './types'

interface Props {
  gallery: Gallery
  painting: Painting
  /** Which photograph the projection shows, from 0. */
  slide: number
  touch: boolean
  muted: boolean
  onMute: (off: boolean) => void
  onStep: (by: 1 | -1) => void
  onLeave: () => void
  /** Keep a photograph showing: this one, or another. */
  onHold: (slide: number) => void
}


export default function ViewCard({ gallery, painting: p, slide, touch, muted, onMute, onStep, onLeave, onHold }: Props) {
  const photos = gallery.photos ?? []
  const photo = p.slideshow ? photos[slide % photos.length] : undefined
  const ahead = photos.findIndex((q, i) => i > slide && !q.name)
  const nextOpen = ahead >= 0 ? ahead : photos.findIndex((q) => !q.name)
  const link = photo?.photo ?? p.photo
  const [naming, setNaming] = useState(false)
  useEffect(() => setNaming(false), [p])
  const sound = p.kind === 'laptop' ? gallery.laptop?.sound : undefined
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
        {sound && <span>Soundscape of Simulation #1: <a href={sound.url} target="_blank" rel="noreferrer">{sound.title}</a>, played and recorded by <a href={sound.byUrl} target="_blank" rel="noreferrer">{sound.by}</a></span>}
        <span>
          {link && <><a href={`${BASE}${link}`} target="_blank" rel="noreferrer">{photo ? 'Full photograph' : p.kind === 'laptop' ? 'Open the video' : 'Open the picture'}</a> · </>}
          {sound?.src && <><button className="link-button" onClick={() => onMute(!muted)}>{muted ? 'Sound on' : 'Sound off'}</button> · </>}
          {p.kind === 'ceiling' && gallery.ceiling && <><a href={gallery.ceiling.url} target="_blank" rel="noreferrer">Archive of Simulation #1</a> · </>}
          {p.transcript && <><Link to="/list/">Read it as text</Link> · </>}
          {photo && gallery.suggest && <><button className="link-button" onClick={() => { onHold(slide); setNaming(true) }}>Suggest a name</button> · </>}
          {photo && nextOpen >= 0 && <><button className="link-button" onClick={() => onHold(nextOpen)}>Next without a name</button> · </>}
          <button className="link-button" onClick={onLeave}>Step back{touch ? '' : ' (Esc)'}</button>
        </span>
      </div>
      <button className="load-more" onClick={() => onStep(1)} aria-label={`Next ${what}`}>→</button>
    </section>
  )
}
