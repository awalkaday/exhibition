// simulation-2/src/gallery/Suggest.tsx
//
// Ours. Giving a name to a photograph, the same way at the projection in the room,
// in the still room and in the list version. The name goes to the names service
// (names/ at the root of the repo) and appears at once, for this visitor and, within
// a minute, for everybody. If the service cannot be reached, the visitor can still
// send the same words by email.

import { useEffect, useRef, useState } from 'react'
import type { Gallery, OnlineName, Photo } from './types'
import { addMine, canTakeBack, keepKey, namesFetch, refresh, takeBack as giveBack, useNamingMode } from '../lib/names'
import { locale, pageLang } from '../lib/i18n'
import { words } from '../lib/words'

const LIMITS = { name: 120, credit: 80, note: 500 }

/**
 * Words a visitor wrote, set apart from the sentence around them, so that a name in
 * Arabic, Hebrew or Persian keeps its own direction and the punctuation stays in place.
 */
export const iso = (s: string) => `\u2068${s}\u2069`

const day = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })

/** Where a photograph's name comes from, said plainly — a visitor's, a guess, the lot, or an AI's. */
export function nameSource(p: Photo): string {
  const w = words()
  if (p.by === 'online') {
    const who = p.namer ? `${iso(p.namer)}${p.ai && !w.isAI.test(p.namer) ? `, ${w.anAI}` : ''}` : p.ai ? w.anAI : w.anonymousVisitor
    return w.namedOnline(who, p.at ? day(p.at) : '')
  }
  if (p.by === 'claude') return w.byClaude
  if (p.how === 'lot') return w.byLotSource
  if (p.how === 'words') return w.byWords
  return w.byVisitor
}

/** The other names a photograph was given online, in one line. */
export function otherNames(p: Photo, most = 3): string | null {
  const all = p.online ?? []
  if (!all.length) return null
  const w = words()
  const shown = all.slice(-most).map((n) => `“${iso(n.name)}”${n.credit ? ` (${iso(n.credit)}${n.ai && !w.isAI.test(n.credit) ? `, ${w.anAI}` : ''})` : n.ai ? ` (${w.anAI})` : ''}`)
  return w.alsoNamed(shown.join(', '), all.length - shown.length)
}

/** Beside a photograph: this visitor's own name, which they can still take back for half an hour. */
export function TakeBackMine({ photo }: { photo: Photo }) {
  const [failed, setFailed] = useState(false)
  const mine = [photo.by === 'online' ? photo.onlineId : undefined, ...(photo.online ?? []).map((n) => n.id)].find(canTakeBack)
  if (mine === undefined) return null
  const name = photo.onlineId === mine ? photo.name : photo.online?.find((n) => n.id === mine)?.name
  const w = words()
  return failed
    ? <span className="gallery-suggest-trouble">{w.takeBackFailed}</span>
    : <button type="button" className="link-button" onClick={async () => { if (!(await giveBack(mine))) setFailed(true) }}
        aria-label={w.takeBackAria(name ?? '')}>{w.takeBackYours}</button>
}

/**
 * Kept for this visit (this tab), so that a visitor signs the same way from one photograph
 * to the next, and the next person at a shared computer does not find their name there.
 */
const remembered = (key: string) => { try { return sessionStorage.getItem(key) ?? '' } catch { return '' } }
const remember = (key: string, value: string) => { try { sessionStorage.setItem(key, value) } catch { /* private window */ } }

type Sent = { entry: OnlineName; status: 'shown' | 'held'; again: boolean; undo?: string; until?: number }
type Trouble = { field?: 'name' | 'credit' | 'note'; message: string; offline?: boolean; calm?: boolean }

interface Props {
  gallery: Gallery
  photo: Photo
  /** Which photograph, from 0. */
  slide: number
  onClose: () => void
  /** Go on to the next photograph without a name, if there is one. */
  onNext?: () => void
}

export function Suggest({ gallery, photo, slide, onClose, onNext }: Props) {
  const mode = useNamingMode()
  const [name, setName] = useState('')
  const [credit, setCredit] = useState(() => remembered('namer'))
  const [note, setNote] = useState('')
  const [ai, setAi] = useState(() => remembered('namer-ai') === '1')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<Sent | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [copied, setCopied] = useState(false)
  const honey = useRef<HTMLInputElement>(null)
  const fields = { name: useRef<HTMLInputElement>(null), credit: useRef<HTMLInputElement>(null), note: useRef<HTMLTextAreaElement>(null) }
  const result = useRef<HTMLParagraphElement>(null)
  const number = slide + 1
  const file = photo.photo.replace('photos/', '')
  const ready = name.trim().length > 0
  const w = words()

  useEffect(() => { if (sent) result.current?.focus() }, [sent])

  const send = async () => {
    if (!ready || sending) { if (!ready) { setTrouble({ field: 'name', message: w.writeFirst }); fields.name.current?.focus() } return }
    setSending(true); setTrouble(null)
    remember('namer', credit.trim()); remember('namer-ai', ai ? '1' : '')
    try {
      const res = await namesFetch('/names', {
        method: 'POST', headers: { 'content-type': 'application/json', 'accept-language': pageLang() },
        body: JSON.stringify({ photo: file, name, credit, note, ai, website: honey.current?.value ?? '' }),
      })
      const out = await res.json().catch(() => ({}))
      if (res.ok && out.entry) {
        if (out.status === 'shown') { addMine(out.entry); refresh() }
        if (out.undo) keepKey(out.entry.id, out.undo, out.undoMinutes ?? 30)
        setSent({ entry: out.entry, status: out.status, again: !!out.again, undo: out.undo, until: out.undo ? Date.now() + (out.undoMinutes ?? 30) * 60_000 : undefined })
      } else if (out.error === 'long') {
        const field = [...name].length > LIMITS.name ? 'name' : [...credit].length > LIMITS.credit ? 'credit' : 'note'
        setTrouble({ field, message: out.message }); fields[field].current?.focus()
      } else if (out.message && res.status < 500) {
        setTrouble({ field: out.error === 'name' ? 'name' : undefined, message: out.message })
      } else {
        throw new Error(`HTTP ${res.status}`)
      }
    } catch {
      setTrouble({ offline: true, message: w.unreachable })
    } finally {
      setSending(false)
    }
  }

  const takeBack = async () => {
    if (!sent) return
    if (await giveBack(sent.entry.id)) {
      setSent(null); setTrouble({ calm: true, message: w.takenBack(iso(sent.entry.name)) })
      requestAnimationFrame(() => fields.name.current?.focus())
    } else setTrouble({ message: w.takeBackFailedLong })
  }

  const letter = [
    `Photograph: ${number} (${file})`, `Name: ${name.trim()}`, `Credit: ${credit.trim() || 'anonymous'}${ai ? ' (an AI)' : ''}`,
    ...(note.trim() ? [`Why: ${note.trim()}`] : []),
  ].join('\n')
  const subject = `A name for photograph ${number}: ${name.trim()}`
  const email = gallery.suggest?.email ?? 'media@daqhris.com'
  const copy = async () => {
    try { await navigator.clipboard.writeText(`To: ${email}\nSubject: ${subject}\n\n${letter}`); setCopied(true) } catch { setCopied(false) }
  }

  // Letters typed here must not walk the visitor around the room.
  const keys = (e: React.KeyboardEvent) => {
    e.nativeEvent.stopImmediatePropagation(); e.stopPropagation()
    if (e.key === 'Escape') onClose()
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send() }
  }

  if (sent) {
    const now = photo.by === 'online' && photo.name === sent.entry.name
    return (
      <div className="gallery-suggest" onKeyDown={keys}>
        <p ref={result} tabIndex={-1} className="gallery-suggest-done" role="status">
          {sent.status === 'held'
            ? w.held(<bdi>{sent.entry.name}</bdi>, number)
            : sent.again
              ? w.already(<bdi>{sent.entry.name}</bdi>, number)
              : now
                ? w.nowName(<bdi>{sent.entry.name}</bdi>, number, sent.entry.credit ? <bdi>{sent.entry.credit}</bdi> : undefined)
                : w.beside(<bdi>{sent.entry.name}</bdi>, number)}
        </p>
        {sent.status === 'shown' && !sent.again && <p>{w.everybody}</p>}
        {trouble && <p className="gallery-suggest-trouble" role="alert">{trouble.message}</p>}
        <div className="gallery-suggest-actions">
          {onNext && <button type="button" className="give" onClick={onNext}>{w.nameNext}</button>}
          {sent.undo && sent.until && Date.now() < sent.until && <button type="button" className="link-button" onClick={takeBack}>{w.takeItBack}</button>}
          <button type="button" className="link-button" onClick={onClose}>{w.close}</button>
        </div>
      </div>
    )
  }

  if (mode === 'closed') {
    return (
      <div className="gallery-suggest" onKeyDown={keys}>
        <p role="status">{w.namingClosed}</p>
        <div className="gallery-suggest-actions"><button type="button" className="link-button" onClick={onClose} autoFocus>{w.close}</button></div>
      </div>
    )
  }

  const count = (s: string, max: number) => [...s].length > max * 0.8 && <span className="gallery-suggest-count">{[...s].length} / {max}</span>
  const err = (field: Trouble['field']) => trouble?.field === field ? { 'aria-invalid': true, 'aria-describedby': `suggest-trouble-${slide}` } : {}
  return (
    <form className="gallery-suggest" onSubmit={(e) => { e.preventDefault(); send() }} onKeyDown={keys} noValidate aria-busy={sending}>
      <strong>{w.namePhoto(number)}</strong>
      <label>
        <span>{w.name} {count(name, LIMITS.name)}</span>
        <input ref={fields.name} value={name} onChange={(e) => { setName(e.target.value); if (trouble?.field === 'name') setTrouble(null) }}
          maxLength={LIMITS.name} required autoFocus dir="auto" enterKeyHint="send" placeholder={w.whatWouldYouCallIt} {...err('name')} />
      </label>
      <label>
        <span>{w.signAs} <em>{w.optional}</em> {count(credit, LIMITS.credit)}</span>
        <input ref={fields.credit} value={credit} onChange={(e) => setCredit(e.target.value)} maxLength={LIMITS.credit} dir="auto"
          placeholder={w.anonymous} autoComplete="nickname" enterKeyHint="send" {...err('credit')} />
      </label>
      <label>
        <span>{w.whatDoYouSee} <em>{w.optional}</em> {count(note, LIMITS.note)}</span>
        <textarea ref={fields.note} value={note} onChange={(e) => setNote(e.target.value)} maxLength={LIMITS.note} rows={2} dir="auto" {...err('note')} />
      </label>
      <label className="gallery-suggest-check"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} /> {w.iAmAI}</label>
      {/* A trap for spam, hidden from people and from AIs alike. */}
      <input ref={honey} className="gallery-suggest-honey" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
      <p>
        {mode === 'review' ? w.reviewFirst : w.atOnce}
        {w.staysPublic}
      </p>
      {trouble && (
        <div className={trouble.calm ? 'gallery-suggest-calm' : 'gallery-suggest-trouble'} role={trouble.calm ? 'status' : 'alert'} id={`suggest-trouble-${slide}`}>
          <p>{trouble.message}</p>
          {trouble.offline && (
            <div className="gallery-suggest-actions">
              <a className="link-button" href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(letter)}`}>{w.emailIt(email)}</a>
              <button type="button" className="link-button" onClick={copy}>{copied ? w.copied : w.copyMessage}</button>
            </div>
          )}
        </div>
      )}
      <div className="gallery-suggest-actions">
        <button className="give" disabled={sending}>{sending ? w.sending : trouble?.offline ? w.tryAgain : w.giveThisName}</button>
        <button type="button" className="link-button" onClick={onClose}>{w.cancel}</button>
      </div>
    </form>
  )
}
