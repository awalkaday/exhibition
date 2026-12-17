// simulation-2/src/pages/ListPage.tsx
//
// Ours. The same show without the room: every print with a description, for
// screen readers, old phones and anybody who would rather scroll. Also what a
// browser without WebGL gets instead of an apology.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGallery } from '../lib/data'
import { SITE_URL } from '../lib/links'
import type { Gallery } from '../gallery/types'

const BASE = import.meta.env.BASE_URL

export default function ListPage({ noWebGL = false }: { noWebGL?: boolean }) {
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { loadGallery().then(setGallery, () => setFailed(true)) }, [])

  if (failed) return <main className="list"><p>The list could not be loaded. Please reload the page.</p></main>
  if (!gallery) return <main className="list"><p>Loading…</p></main>
  return (
    <main className="list">
      <h1>{gallery.title}</h1>
      <p>{gallery.subtitle}</p>
      {gallery.about?.[0] && <p>{gallery.about[0].lines.join(' ')}</p>}
      {noWebGL
        ? <p>This browser cannot show the 3D room, so here are the prints hanging in it.</p>
        : <p><Link to="/">Enter the 3D room</Link></p>}
      <ul>
        {gallery.paintings.map((p) => (
          <li key={p.project}>
            <a href={`${BASE}${p.photo}`}><img src={`${BASE}${p.thumb}`} alt={p.alt ?? p.name} width="800" height="800" loading="lazy" /></a>
            <p><strong>{p.name}</strong>, no. {p.project}</p>
            <p>{p.alt}</p>
            {p.naming && <p>Named by {p.naming.namer || 'a visitor'}</p>}
          </li>
        ))}
      </ul>
      {gallery.screen && (
        <section>
          <h2>{gallery.screen.title}</h2>
          <video controls muted loop playsInline preload="none" src={`${BASE}${gallery.screen.src}`} />
        </section>
      )}
      <p><a href={SITE_URL}>About the exhibition</a></p>
    </main>
  )
}
