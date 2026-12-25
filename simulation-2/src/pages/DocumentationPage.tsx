// simulation-2/src/pages/DocumentationPage.tsx
//
// Ours. Colour photographs of the installation as it stood, listed in the show's file.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGallery, peekGallery } from '../lib/data'
import { RIGHTS_URL } from '../lib/links'
import { BASE } from '../lib/base'
import { pre } from '../lib/i18n'
import { words } from '../lib/words'
import { LangHint, LangSwitch } from '../components/LangSwitch'
import type { Gallery } from '../gallery/types'


export default function DocumentationPage() {
  const [gallery, setGallery] = useState<Gallery | null>(peekGallery)
  const [failed, setFailed] = useState(false)
  useEffect(() => { loadGallery().then(setGallery, () => setFailed(true)) }, [])
  const w = words()

  if (failed) return <main className="list"><p>{w.docsFailed}</p></main>
  if (!gallery) return <main className="list"><p>{w.loading}</p></main>
  return (
    <main className="list documentation">
      <LangSwitch />
      <LangHint />
      <h1>{w.asItStood(gallery.title ?? '')}</h1>
      <p>{w.docsIntro(gallery.artist ?? '')}</p>
      <p><Link to={`${pre()}/`}>{w.enter3d}</Link></p>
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
      <p>{w.rightsLine}<a href={RIGHTS_URL}>{w.rights}</a></p>
      <p><Link to={`${pre()}/list/`}>{w.all123}</Link></p>
    </main>
  )
}
