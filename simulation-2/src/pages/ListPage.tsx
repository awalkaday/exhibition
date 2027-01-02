// simulation-2/src/pages/ListPage.tsx
//
// Ours. The same show without the room: all the photographs and the words on the
// sheets, for screen readers, old phones and anybody who would rather scroll.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadGallery, peekGallery } from '../lib/data'
import { SITE_URL } from '../lib/links'
import { pageLang, pre, siteIn } from '../lib/i18n'
import { words } from '../lib/words'
import { LangHint, LangSwitch } from '../components/LangSwitch'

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
        <a href={`${BASE}${p.photo}`}><img src={`${BASE}${p.photo}`} alt={words().paperAlt(p.name)} loading="lazy" /></a>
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
  const w = words()
  return (
    <li ref={item} id={`photo-${at + 1}`}>
      <a href={`${BASE}${p.photo}`}>
        <img src={`${BASE}${p.thumb}`} alt={p.alt ?? w.photoAlt(at + 1)} width="640" height="640" loading="lazy" />
      </a>
      <p><strong><bdi>{p.name ?? gallery.untitled}</bdi></strong>, {at + 1}</p>
      {p.name && <p>{nameSource(p)}</p>}
      {p.by === 'online' && p.note && <p className="list-note" dir="auto">“{p.note}”</p>}
      {others && <p className="list-also">{others}</p>}
      {p.alt && <p>{p.alt}</p>}
      {!naming && <p><TakeBackMine photo={p} /></p>}
      {naming
        ? <Suggest gallery={gallery} photo={p} slide={at} onClose={onClose} onNext={onNext} />
        : <button ref={button} className="link-button" onClick={onName} aria-label={w.giveAria(!!p.name, at + 1)}>
            {w.giveA(!!p.name)}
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
  const w = words()
  const home = `${pre()}/`

  if (failed) return <main className="list"><p>{w.listFailed}</p></main>
  if (!gallery) return <main className="list"><p>{w.loading}</p></main>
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
  // `key` is the English heading, which the French and Dutch blocks keep for this.
  const time = gallery.about?.find((a) => (a.key ?? a.heading) === 'Time is the material')
  const since = gallery.about?.find((a) => (a.key ?? a.heading).startsWith("Trait d'Union since"))
  const sheets = gallery.paintings.filter((p) => p.kind === 'sheet')
  /** Where a name from the sheets is now. */
  const place = (name: string) => {
    const i = photos.findIndex((p) => p.by === 'visitor' && p.name === name)
    return i < 0 ? '' : photos[i].how === 'lot' ? w.byLot(i + 1) : w.nowOn(i + 1)
  }
  return (
    <main className="list">
      <LangSwitch />
      <LangHint />
      <h1>{gallery.title}</h1>
      <p>{gallery.subtitle}</p>
      {/* The gesture first, the photographs right after it, and the story for whoever wants it. */}
      <p className="list-lead">{w.lead}</p>
      <p>{w.leadText}</p>
      <p><Link to={home}>{w.enterRoom}</Link></p>

      <h2>{w.photosHeading(photos.length)}</h2>
      <p>{w.counts(named, online, photos.length)}</p>
      {back?.has('named') && <p role="status" className="gallery-suggest-done">{w.thanksBack}</p>}
      {back?.has('naming') && <p role="alert" className="gallery-suggest-trouble">{w.troubleBack(back.get('naming'))}</p>}
      <p className="list-minds">{w.minds[0]}<a href={LLMS_URL}>llms.txt</a>{w.minds[1]}</p>
      <label className="list-filter"><input type="checkbox" checked={unnamedOnly} onChange={(e) => setUnnamedOnly(e.target.checked)} /> {w.onlyUnnamed}</label>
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
        <h2 id="plain-way">{w.plainHeading}</h2>
        <p>{w.plainText}</p>
        <form className="gallery-suggest" method="post" action={`${NAMES_URL}/names`} acceptCharset="utf-8">
          <label>
            <span>{w.whichPhoto}</span>
            <select name="photo" required defaultValue="">
              <option value="" disabled>{w.chooseOne}</option>
              {photos.map((p, i) => <option key={p.photo} value={i + 1}>{`${i + 1} · ${p.name ? `${short(p.name, 40)} ${w.namedMark}` : short(p.alt ?? '')}`}</option>)}
            </select>
          </label>
          <label><span>{w.name}</span><input name="name" required maxLength={120} dir="auto" autoComplete="off" /></label>
          <label><span>{w.signAs} <em>{w.optional}</em></span><input name="credit" maxLength={80} dir="auto" autoComplete="off" /></label>
          <label><span>{w.whatDoYouSee} <em>{w.optional}</em></span><textarea name="note" maxLength={500} rows={3} dir="auto" /></label>
          <label className="gallery-suggest-check"><input type="checkbox" name="ai" value="true" /> {w.iAmAI}</label>
          {pageLang() !== 'en' && <input type="hidden" name="lang" value={pageLang()} />}
          <input className="gallery-suggest-honey" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
          <div className="gallery-suggest-actions"><button type="submit" className="give">{w.giveThisName}</button></div>
          <p>{w.plainAfter}</p>
        </form>
      </section>

      {gallery.about?.[0] && <><h2>{w.aboutWork}</h2><p>{gallery.about[0].lines.join(' ')}</p></>}
      {time && <><h2>{time.heading}</h2>{time.lines.slice(0, 2).map((line) => <p key={line}>{line}</p>)}</>}
      {since && <><h2>{since.heading}</h2>{since.lines.map((line) => <p key={line}>{line}</p>)}
        {since.link && <p><a href={since.link.url}>{since.link.text}</a></p>}</>}

      <h2>{w.onTheWalls}</h2>
      <p>{w.fivePapers}</p>
      {papers.filter((p) => p.kind === 'label').map((p) => <Paper key={p.slug} paper={p} />)}
      {papers.filter((p) => p.kind !== 'label').map((p) => <Paper key={p.slug} paper={p} />)}

      <section>
        <h3>{w.namingSheets}</h3>
        <p>{w.sheetsText}</p>
        <ul>
          {sheets.map((p) => (
            <li key={p.slug}>
              <a href={`${BASE}${p.photo}`}><img className="list-sheet" src={`${BASE}${p.photo}`} alt={w.sheetAlt(p.name)} loading="lazy" /></a>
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
          <h2>{w.onTheCeiling}</h2>
          <p><strong>{gallery.ceiling.name}.</strong> {gallery.ceiling.text} <a href={gallery.ceiling.url}>{w.ceilingArchive}</a>.</p>
          <div className="list-paper"><a href={`${BASE}${gallery.ceiling.photo}`}><img src={`${BASE}${gallery.ceiling.photo}`} alt={w.ceilingAlt} loading="lazy" /></a></div>
        </section>
      )}

      {gallery.laptop && (
        <section>
          <h2>{w.onTheDesk}</h2>
          <p><strong>{gallery.laptop.name}.</strong> {gallery.laptop.text}</p>
          <p>{w.deskNote}</p>
          <video controls muted playsInline preload="none" poster={`${BASE}${gallery.laptop.poster}`} src={`${BASE}${gallery.laptop.src}`} aria-label={w.videoLabel} />
          {gallery.laptop.room && <p><a href={gallery.laptop.room} target="_blank" rel="noreferrer noopener">{w.visit2024}</a>. {w.visit2024Note}</p>}
          {gallery.laptop.sound && <p>{w.soundscape[0]}<a href={gallery.laptop.sound.url}>{gallery.laptop.sound.title}</a>{w.soundscape[1]}<a href={gallery.laptop.sound.byUrl}>{gallery.laptop.sound.by}</a>.</p>}
          {gallery.laptop.sound?.src && <audio controls preload="none" src={`${BASE}${gallery.laptop.sound.src}`} aria-label={w.soundBy(gallery.laptop.sound.title, gallery.laptop.sound.by)} />}
        </section>
      )}

      <p><Link to={`${pre()}/documentation/`}>{w.installationPhotos}</Link></p>
      <p><a href={siteIn('credits')}>{w.credits}</a></p>
      <p>{w.rightsLine}<a href={siteIn('rights')}>{w.rights}</a></p>
      <p><a href={pre() ? `${SITE_URL}${pre().slice(1)}/` : SITE_URL}>{w.aboutExhibition}</a></p>
      <Hosts />
    </main>
  )
}
