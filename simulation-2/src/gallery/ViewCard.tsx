// simulation-2/src/gallery/ViewCard.tsx
//
// Ours. What appears once a visitor stands in front of something: the words on
// a sheet, or, at the projection, which of the photographs is showing, the name
// a visitor gave it, and the way to the next.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { nameSource, otherNames, Suggest, TakeBackMine } from './Suggest'
import { useNamed } from '../lib/names'
import { BASE } from '../lib/base'
import { pre } from '../lib/i18n'
import { words } from '../lib/words'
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


export default function ViewCard({ gallery: show, painting: p, slide, touch, muted, onMute, onStep, onLeave, onHold }: Props) {
  // Names given online, as they arrive, while the visitor stands here.
  const gallery = useNamed(show)
  const photos = gallery.photos ?? []
  const photo = p.slideshow ? photos[slide % photos.length] : undefined
  const ahead = photos.findIndex((q, i) => i > slide && !q.name)
  const nextOpen = ahead >= 0 ? ahead : photos.findIndex((q) => !q.name)
  const link = photo?.photo ?? p.photo
  const [naming, setNaming] = useState(false)
  useEffect(() => setNaming(false), [p])
  /**
   * The projection moves on every few seconds. Once the visitor reaches for the caption
   * (pointer or keyboard), it waits, so that "Give it a name" names the photograph they saw.
   */
  const heldAt = useRef(-1)
  const wait = () => { if (photo && heldAt.current !== slide) { heldAt.current = slide; onHold(slide) } }
  const sound = p.kind === 'laptop' ? gallery.laptop?.sound : undefined
  const w = words()
  if (naming && photo && gallery.suggest) {
    return (
      <section className="gallery-card gallery-card-naming" aria-label={w.namePhoto(slide + 1)}>
        <Suggest key={slide} gallery={gallery} photo={photo} slide={slide} onClose={() => setNaming(false)}
          onNext={nextOpen >= 0 && nextOpen !== slide ? () => onHold(nextOpen) : undefined} />
      </section>
    )
  }
  return (
    <section className="gallery-card" onPointerEnter={wait} onFocusCapture={wait}>
      <button className="load-more" onClick={() => onStep(-1)} aria-label={w.prev(!!p.slideshow)}>←</button>
      <div className="gallery-card-text">
        <strong><bdi>{photo ? (photo.name ?? gallery.untitled) : p.name}</bdi></strong>
        {photo
          ? <span>{photo.name ? `${nameSource(photo)} · ` : ''}{w.ofTotal(slide + 1, photos.length, p.artist, p.year)}</span>
          : <span>{p.alt}</span>}
        {photo?.by === 'online' && photo.note && <span dir="auto">“{photo.note}”</span>}
        {photo && otherNames(photo, 2) && <span>{otherNames(photo, 2)}</span>}
        {photo && <span><TakeBackMine photo={photo} /></span>}
        {sound && <span>{w.soundscape[0]}<a href={sound.url} target="_blank" rel="noreferrer">{sound.title}</a>{w.soundscape[1]}<a href={sound.byUrl} target="_blank" rel="noreferrer">{sound.by}</a></span>}
        <span>
          {link && <><a href={`${BASE}${link}`} target="_blank" rel="noreferrer">{photo ? w.fullPhoto : p.kind === 'laptop' ? w.openVideo : w.openPicture}</a> · </>}
          {p.kind === 'laptop' && gallery.laptop?.room && <><a href={gallery.laptop.room} target="_blank" rel="noreferrer">{w.visit2024Short}</a> · </>}
          {sound?.src && <><button className="link-button" onClick={() => onMute(!muted)}>{muted ? w.soundOn : w.soundOff}</button> · </>}
          {p.kind === 'ceiling' && gallery.ceiling && <><a href={gallery.ceiling.url} target="_blank" rel="noreferrer">{w.archive1}</a> · </>}
          {p.transcript && <><Link to={`${pre()}/list/`}>{w.readAsText}</Link> · </>}
          {photo && gallery.suggest && <><button className="link-button" onClick={() => { onHold(slide); setNaming(true) }}>{w.giveIt(!!photo.name)}</button> · </>}
          {photo && nextOpen >= 0 && <><button className="link-button" onClick={() => onHold(nextOpen)}>{w.nextUnnamed}</button> · </>}
          <button className="link-button" onClick={onLeave}>{w.stepBack}{touch ? '' : ' (Esc)'}</button>
        </span>
      </div>
      <button className="load-more" onClick={() => onStep(1)} aria-label={w.next(!!p.slideshow)}>→</button>
    </section>
  )
}
