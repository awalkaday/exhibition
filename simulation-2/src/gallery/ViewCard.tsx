// simulation-2/src/gallery/ViewCard.tsx
//
// Ours. What appears once a visitor stands in front of a print: what it is, who
// named it if anybody has, and the way to the next one. This is the place the
// "who named this" plaque was meant to go — it shows `naming` as soon as the
// show's file carries one.

import type { Painting } from './types'

interface Props {
  painting: Painting
  total?: number
  touch: boolean
  onStep: (by: 1 | -1) => void
  onLeave: () => void
}

export default function ViewCard({ painting: p, total, touch, onStep, onLeave }: Props) {
  return (
    <section className="gallery-card" aria-live="polite">
      <button className="load-more" onClick={() => onStep(-1)} aria-label="Previous print">←</button>
      <div className="gallery-card-text">
        <strong>{p.name}</strong>
        <span>No. {p.project}{total ? ` of ${total}` : ''} · photograph by {p.artist}, {p.year}</span>
        {p.naming && <span>Named by {p.naming.namer || 'a visitor'}{p.naming.description ? `: ${p.naming.description}` : ''}</span>}
        <span>
          {p.photo && <a href={`${import.meta.env.BASE_URL}${p.photo}`} target="_blank" rel="noreferrer">Full photograph</a>}
          {' · '}<button className="link-button" onClick={onLeave}>Step back{touch ? '' : ' (Esc)'}</button>
        </span>
      </div>
      <button className="load-more" onClick={() => onStep(1)} aria-label="Next print">→</button>
    </section>
  )
}
