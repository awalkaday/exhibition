// simulation-2/src/pages/DocumentationPage.tsx
//
// Ours. Colour photographs of the installation as it stood, listed in the show's file.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGallery, peekGallery } from '../lib/data'
import { RIGHTS_URL } from '../lib/links'
import { BASE } from '../lib/base'
import type { Gallery } from '../gallery/types'


export default function DocumentationPage() {
  const [gallery, setGallery] = useState<Gallery | null>(peekGallery)
  const [failed, setFailed] = useState(false)
  useEffect(() => { loadGallery().then(setGallery, () => setFailed(true)) }, [])

  if (failed) return <main className="list"><p>The photographs could not be loaded. Please reload the page.</p></main>
  if (!gallery) return <main className="list"><p>Loading…</p></main>
  return (
    <main className="list documentation">
      <h1>{gallery.title}, as it stood</h1>
      <p>Trait d'Union, Hectolitre, Brussels. Open on 12 and 13 September 2026; photographed on 17 September by {gallery.artist}.</p>
      <p><Link to="/">Enter the 3D room</Link></p>
      {gallery.documentation?.map((part) => (
        <section key={part.heading}>
          <h2>{part.heading}</h2>
          {part.note && <p>{part.note}</p>}
          <ul>
            {part.photos.map((p) => (
              <li key={p.photo}>
                <a href={`${BASE}${p.photo}`}><img src={`${BASE}${p.photo}`} alt={p.caption} width={p.w} height={p.h} loading="lazy" /></a>
                <p>{p.caption}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p>Photographs © Chris-Armel Iradukunda, all rights reserved. <a href={RIGHTS_URL}>Rights and licences</a></p>
      <p><Link to="/list/">All 123 photographs of the marks</Link></p>
    </main>
  )
}
