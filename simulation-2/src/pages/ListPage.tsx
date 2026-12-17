// simulation-2/src/pages/ListPage.tsx
//
// Ours. The same show without the room: all the photographs and the words on the
// sheets, for screen readers, old phones and anybody who would rather scroll.
// Also what a browser without WebGL gets instead of an apology.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGallery } from '../lib/data'
import { CREDITS_URL, SITE_URL } from '../lib/links'
import type { Gallery } from '../gallery/types'
import { nameSource } from '../gallery/ViewCard'

const BASE = import.meta.env.BASE_URL

export default function ListPage({ noWebGL = false }: { noWebGL?: boolean }) {
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { loadGallery().then(setGallery, () => setFailed(true)) }, [])

  if (failed) return <main className="list"><p>The list could not be loaded. Please reload the page.</p></main>
  if (!gallery) return <main className="list"><p>Loading…</p></main>
  const photos = gallery.photos ?? []
  return (
    <main className="list">
      <h1>{gallery.title}</h1>
      <p>{gallery.subtitle}</p>
      {gallery.about?.[0] && <p>{gallery.about[0].lines.join(' ')}</p>}
      {noWebGL
        ? <p>This browser cannot show the 3D room, so here is what was in it.</p>
        : <p><Link to="/">Enter the 3D room</Link></p>}

      <h2>The naming sheets</h2>
      <ul>
        {gallery.paintings.filter((p) => !p.slideshow).map((p) => (
          <li key={p.slug}>
            <a href={`${BASE}${p.photo}`}><img className="list-sheet" src={`${BASE}${p.photo}`} alt={p.name} loading="lazy" /></a>
            <p><strong>{p.name}</strong></p>
            <p>{p.alt}</p>
          </li>
        ))}
      </ul>

      <h2>The {photos.length} photographs, in slideshow order</h2>
      <p>{photos.filter((p) => p.name).length} have a name so far. The others can be named at the projection in the 3D room.</p>
      <ul>
        {photos.map((p, i) => (
          <li key={p.photo}>
            <a href={`${BASE}${p.photo}`}>
              <img src={`${BASE}${p.thumb}`} alt={p.alt ?? `Photograph ${i + 1}: marks left by visitors on a wall`} width="640" height="640" loading="lazy" />
            </a>
            <p><strong>{p.name ?? gallery.untitled}</strong>, {i + 1}</p>
            {p.name && <p>{nameSource(p)}</p>}
            {p.alt && <p>{p.alt}</p>}
          </li>
        ))}
      </ul>
      <p><Link to="/documentation">Photographs of the installation</Link></p>
      <p><a href={CREDITS_URL}>Credits: who made what</a></p>
      <p><a href={SITE_URL}>About the exhibition</a></p>
    </main>
  )
}
