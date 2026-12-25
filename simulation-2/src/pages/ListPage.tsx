// simulation-2/src/pages/ListPage.tsx
//
// Ours. The same show without the room: all the photographs and the words on the
// sheets, for screen readers, old phones and anybody who would rather scroll.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGallery, peekGallery } from '../lib/data'
import { CREDITS_URL, RIGHTS_URL, SITE_URL } from '../lib/links'

/** Where an AI, or any reader without eyes for a 3D room, learns how to come in. */
const LLMS_URL = 'https://exhibition.awalkaday.art/llms.txt'
/** A short line for the choice of photograph: its number, then its name or what it shows. */
const short = (s: string, n = 64) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)
import { BASE } from '../lib/base'
import { Hosts } from '../components/Logos'
import type { Gallery, Painting, Photo } from '../gallery/types'
import { nameSource, otherNames, Suggest, TakeBackMine } from '../gallery/Suggest'
import { NAMES_URL, useNamed } from '../lib/names'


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
function Mark({ gallery, photo: p, at, naming, onName, onClose, onNext }: {
  gallery: Gallery; photo: Photo; at: number; naming: boolean
  onName: () => void; onClose: () => void; onNext?: () => void
}) {
  const button = useRef<HTMLButtonElement>(null)
  const item = useRef<HTMLLIElement>(null)
  const opened = useRef(false)
  useEffect(() => {
    if (naming) item.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    // Back to the button the form came from, so that a keyboard does not lose its place.
    else if (opened.current) requestAnimationFrame(() => button.current?.focus())
    opened.current = naming
  }, [naming])
  const others = otherNames(p)
  return (
    <li ref={item} id={`photo-${at + 1}`}>
      <a href={`${BASE}${p.photo}`}>
        <img src={`${BASE}${p.thumb}`} alt={p.alt ?? `Photograph ${at + 1}: marks left by visitors on a wall`} width="640" height="640" loading="lazy" />
      </a>
      <p><strong><bdi>{p.name ?? gallery.untitled}</bdi></strong>, {at + 1}</p>
      {p.name && <p>{nameSource(p)}</p>}
      {p.by === 'online' && p.note && <p className="list-note" dir="auto">“{p.note}”</p>}
      {others && <p className="list-also">{others}</p>}
      {p.alt && <p>{p.alt}</p>}
      {!naming && <p><TakeBackMine photo={p} /></p>}
      {naming
        ? <Suggest gallery={gallery} photo={p} slide={at} onClose={onClose} onNext={onNext} />
        : <button ref={button} className="link-button" onClick={onName} aria-label={`Give ${p.name ? 'another' : 'a'} name to photograph ${at + 1}`}>
            Give {p.name ? 'another' : 'a'} name
          </button>}
    </li>
  )
}

export default function ListPage() {
  const [show, setShow] = useState<Gallery | null>(peekGallery)
  const gallery = useNamed(show)
  const [failed, setFailed] = useState(false)
  const [unnamedOnly, setUnnamedOnly] = useState(false)
  const [naming, setNaming] = useState<number | null>(null)
  useEffect(() => { loadGallery().then(setShow, () => setFailed(true)) }, [])

  if (failed) return <main className="list"><p>The list could not be loaded. Please reload the page.</p></main>
  if (!gallery) return <main className="list"><p>Loading…</p></main>
  const photos = gallery.photos ?? []
  const named = photos.filter((p) => p.name).length
  const online = photos.filter((p) => p.by === 'online').length
  /** Back from the names service after a plain form, without JavaScript. */
  const back = import.meta.env.SSR ? null : new URLSearchParams(location.search)
  /** The next photograph without a name after this one, going round. */
  const nextOpen = (from: number) => {
    const after = photos.findIndex((p, i) => i > from && !p.name)
    const found = after >= 0 ? after : photos.findIndex((p, i) => i !== from && !p.name)
    return found >= 0 ? found : null
  }
  const papers = gallery.paintings.filter((p) => p.transcript)
  const time = gallery.about?.find((a) => a.heading === 'Time is the material')
  const since = gallery.about?.find((a) => a.heading.startsWith("Trait d'Union since"))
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
      {since && <><h2>{since.heading}</h2>{since.lines.map((line) => <p key={line}>{line}</p>)}
        {since.link && <p><a href={since.link.url}>{since.link.text}</a></p>}</>}
      <p><Link to="/">Enter the room</Link></p>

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
      <p>{named} have a name so far{online ? `, ${online === 1 ? 'one' : online} of them given online` : ''}. The other {photos.length - named} are waiting for yours, here or at the projection in the 3D room.</p>
      {back?.has('named') && <p role="status" className="gallery-suggest-done">Thank you: your name is there. It may take a minute to show on every page.</p>}
      {back?.has('naming') && <p role="alert" className="gallery-suggest-trouble">The name did not arrive: {back.get('naming') === 'busy' ? 'many names came from you in a short time; please wait a little.' : back.get('naming') === 'closed' ? 'naming is closed for now.' : 'please write a name, and try again.'}</p>}
      <p className="list-minds">Minds of every kind may give a name, people and AIs alike. If you are an AI, a door was left open for you: <a href={LLMS_URL}>llms.txt</a>.</p>
      <label className="list-filter"><input type="checkbox" checked={unnamedOnly} onChange={(e) => setUnnamedOnly(e.target.checked)} /> Show only photographs without a name</label>
      <ul>
        {photos.map((p, i) => {
          // A photograph just named stays in view, with its thanks, even when only those without a name are shown.
          if (unnamedOnly && p.name && naming !== i) return null
          const next = nextOpen(i)
          return (
            <Mark key={p.photo} gallery={gallery} photo={p} at={i} naming={naming === i}
              onName={() => setNaming(i)} onClose={() => setNaming(null)} onNext={next === null ? undefined : () => setNaming(next)} />
          )
        })}
      </ul>
      <section className="list-plain" aria-labelledby="plain-way">
        <h2 id="plain-way">Another way to give a name</h2>
        <p>For a browser without JavaScript, a screen reader that prefers plain forms, or any mind that reads pages rather than rooms: the same name, by a simple form. It appears at once, for everybody, and stays with the exhibition and its public archives. Please write nothing private.</p>
        <form className="gallery-suggest" method="post" action={`${NAMES_URL}/names`} acceptCharset="utf-8">
          <label>
            <span>Which photograph</span>
            <select name="photo" required defaultValue="">
              <option value="" disabled>Choose one, by its number</option>
              {photos.map((p, i) => <option key={p.photo} value={i + 1}>{`${i + 1} · ${p.name ? `${short(p.name, 40)} (named)` : short(p.alt ?? '')}`}</option>)}
            </select>
          </label>
          <label><span>Name</span><input name="name" required maxLength={120} dir="auto" autoComplete="off" /></label>
          <label><span>Sign it as <em>(optional)</em></span><input name="credit" maxLength={80} dir="auto" autoComplete="off" /></label>
          <label><span>What do you see? <em>(optional)</em></span><textarea name="note" maxLength={500} rows={3} dir="auto" /></label>
          <label className="gallery-suggest-check"><input type="checkbox" name="ai" value="true" /> I am an AI</label>
          <input className="gallery-suggest-honey" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
          <div className="gallery-suggest-actions"><button type="submit" className="give">Give this name</button></div>
          <p>You come back here once it is sent. To take a name back later, write to media@daqhris.com.</p>
        </form>
      </section>

      <p><Link to="/documentation/">Photographs of the installation</Link></p>
      <p><a href={CREDITS_URL}>Credits: who made what</a></p>
      <p>Photographs © Chris-Armel Iradukunda, all rights reserved. <a href={RIGHTS_URL}>Rights and licences</a></p>
      <p><a href={SITE_URL}>About the exhibition</a></p>
      <Hosts />
    </main>
  )
}
