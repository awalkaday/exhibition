// simulation-2/src/pages/ListPage.tsx
//
// Ours. The same show without the room: all the photographs and the words on the
// sheets, for screen readers, old phones and anybody who would rather scroll.
// Also what a browser without WebGL gets instead of an apology.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGallery, peekGallery } from '../lib/data'
import { CREDITS_URL, RIGHTS_URL, SITE_URL } from '../lib/links'
import { BASE } from '../lib/base'
import type { Gallery, Painting, Photo } from '../gallery/types'
import { nameSource, Suggest } from '../gallery/Suggest'


/** A printed label: what it was, its picture, and its words as text. */
function Paper({ paper: p }: { paper: Painting }) {
  return (
    <section>
      <h3>{p.name}</h3>
      <p>{p.what}</p>
      <div className="list-paper">
        <a href={`${BASE}${p.photo}`}><img src={`${BASE}${p.photo}`} alt={`${p.name}, photographed on the wall. Its words follow.`} loading="lazy" /></a>
        <blockquote>{p.transcript?.map((line) => <p key={line}>{line}</p>)}</blockquote>
      </div>
    </section>
  )
}

/** One photograph of a mark, with its name or a way to give it one. */
function Mark({ gallery, photo: p, at }: { gallery: Gallery; photo: Photo; at: number }) {
  const [naming, setNaming] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const close = () => { setNaming(false); requestAnimationFrame(() => button.current?.focus()) }
  return (
    <li>
      <a href={`${BASE}${p.photo}`}>
        <img src={`${BASE}${p.thumb}`} alt={p.alt ?? `Photograph ${at + 1}: marks left by visitors on a wall`} width="640" height="640" loading="lazy" />
      </a>
      <p><strong>{p.name ?? gallery.untitled}</strong>, {at + 1}</p>
      {p.name && <p>{nameSource(p)}</p>}
      {p.alt && <p>{p.alt}</p>}
      {gallery.suggest && (naming
        ? <Suggest gallery={gallery} photo={p} slide={at} onClose={close} />
        : <button ref={button} className="link-button" onClick={() => setNaming(true)} aria-label={`Suggest ${p.name ? 'another' : 'a'} name for photograph ${at + 1}`}>
            Suggest {p.name ? 'another' : 'a'} name
          </button>)}
    </li>
  )
}

export default function ListPage({ noWebGL = false }: { noWebGL?: boolean }) {
  const [gallery, setGallery] = useState<Gallery | null>(peekGallery)
  const [failed, setFailed] = useState(false)
  const [unnamedOnly, setUnnamedOnly] = useState(false)
  useEffect(() => { loadGallery().then(setGallery, () => setFailed(true)) }, [])

  if (failed) return <main className="list"><p>The list could not be loaded. Please reload the page.</p></main>
  if (!gallery) return <main className="list"><p>Loading…</p></main>
  const photos = gallery.photos ?? []
  const named = photos.filter((p) => p.name).length
  const papers = gallery.paintings.filter((p) => p.transcript)
  const time = gallery.about?.find((a) => a.heading === 'Time is the material')
  const sheets = gallery.paintings.filter((p) => p.kind === 'sheet')
  /** Where a name from the sheets is now. */
  const place = (name: string) => {
    const i = photos.findIndex((p) => p.by === 'visitor' && p.name === name)
    return i < 0 ? '' : photos[i].how === 'lot' ? `, by lot on photograph ${i + 1} for now` : `, now on photograph ${i + 1}`
  }
  return (
    <main className="list">
      <h1>{gallery.title}</h1>
      <p>{gallery.subtitle}</p>
      {gallery.about?.[0] && <p>{gallery.about[0].lines.join(' ')}</p>}
      {time && <><h2>{time.heading}</h2>{time.lines.slice(0, 2).map((line) => <p key={line}>{line}</p>)}</>}
      {noWebGL
        ? <p>This browser cannot show the 3D room, so here is what was in it.</p>
        : <p><Link to="/">Enter the 3D room</Link></p>}

      <h2>On the walls</h2>
      <p>Five papers hung in the room: a label for the exhibition, a biography of the artist, and three sheets for visitors to write on.</p>
      {papers.filter((p) => p.kind === 'label').map((p) => <Paper key={p.slug} paper={p} />)}
      {papers.filter((p) => p.kind !== 'label').map((p) => <Paper key={p.slug} paper={p} />)}

      <section>
        <h3>The naming sheets</h3>
        <p>Three large paper sheets headed “Random photo naming”, where visitors wrote names in red marker. The lines are numbered to 127, but the notes at the top say not to mind the numbers: they do not follow the slideshow. On the third, the artist asks for help in French and English, and suggests a clue in brackets to say which photograph is meant.</p>
        <ul>
          {sheets.map((p) => (
            <li key={p.slug}>
              <a href={`${BASE}${p.photo}`}><img className="list-sheet" src={`${BASE}${p.photo}`} alt={`${p.name}. What visitors wrote follows.`} loading="lazy" /></a>
              <p><strong>{p.name}</strong></p>
              <ul className="list-names">
                {p.names?.map((n) => <li key={n.line}>{n.line}. “{n.name}”{n.clue && ` (${n.clue})`}{place(n.name)}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      {gallery.ceiling && (
        <section>
          <h2>On the ceiling</h2>
          <p><strong>{gallery.ceiling.name}.</strong> {gallery.ceiling.text} <a href={gallery.ceiling.url}>Simulation #1 has its archive here</a>.</p>
          <div className="list-paper"><a href={`${BASE}${gallery.ceiling.photo}`}><img src={`${BASE}${gallery.ceiling.photo}`} alt="A browser window showing exhibition.awalkaday.art, with the heading Simulation #1, Leave your marks on my exhibition." loading="lazy" /></a></div>
        </section>
      )}

      {gallery.laptop && (
        <section>
          <h2>On the desk</h2>
          <p><strong>{gallery.laptop.name}.</strong> {gallery.laptop.text}</p>
          <p>It plays on the laptop of the virtual room, and was added for the opening online. The video has no sound of its own.</p>
          <video controls muted playsInline preload="none" poster={`${BASE}${gallery.laptop.poster}`} src={`${BASE}${gallery.laptop.src}`} aria-label="Video tour of the first virtual exhibition, without sound" />
          {gallery.laptop.sound && <p>Soundscape of Simulation #1: <a href={gallery.laptop.sound.url}>{gallery.laptop.sound.title}</a>, played and recorded by <a href={gallery.laptop.sound.byUrl}>{gallery.laptop.sound.by}</a>.</p>}
          {gallery.laptop.sound?.src && <audio controls preload="none" src={`${BASE}${gallery.laptop.sound.src}`} aria-label={`${gallery.laptop.sound.title} by ${gallery.laptop.sound.by}`} />}
        </section>
      )}

      <h2>The {photos.length} photographs, in slideshow order</h2>
      <p>{named} have a name so far. The other {photos.length - named} are waiting for yours, here or at the projection in the 3D room.</p>
      <label className="list-filter"><input type="checkbox" checked={unnamedOnly} onChange={(e) => setUnnamedOnly(e.target.checked)} /> Show only photographs without a name</label>
      <ul>
        {photos.map((p, i) => (unnamedOnly && p.name ? null : <Mark key={p.photo} gallery={gallery} photo={p} at={i} />))}
      </ul>
      <p><Link to="/documentation/">Photographs of the installation</Link></p>
      <p><a href={CREDITS_URL}>Credits: who made what</a></p>
      <p>Photographs © Chris-Armel Iradukunda, all rights reserved. <a href={RIGHTS_URL}>Rights and licences</a></p>
      <p><a href={SITE_URL}>About the exhibition</a></p>
    </main>
  )
}
