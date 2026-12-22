// simulation-2/src/gallery/Suggest.tsx
//
// Ours. Giving a name to a photograph, the same way at the projection in the room,
// in the still room and in the list version. The name goes to the names service
// (names/ at the root of the repo) and appears at once, for this visitor and, within
// a minute, for everybody. If the service cannot be reached, the visitor can still
// send the same words by email.

import { useEffect, useRef, useState } from 'react'
import type { Gallery, OnlineName, Photo } from './types'
import { addMine, NAMES_URL, refresh, removeMine, useNamingMode } from '../lib/names'

const LIMITS = { name: 120, credit: 80, note: 500 }

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

/** Where a photograph's name comes from, said plainly — a visitor's, a guess, the lot, or an AI's. */
export function nameSource(p: Photo): string {
  if (p.by === 'online') {
    const who = p.namer ? `${p.namer}${p.ai && !/\bAI\b/i.test(p.namer) ? ', an AI' : ''}` : p.ai ? 'an AI' : 'an anonymous visitor'
    return `Named online by ${who}${p.at ? `, ${day(p.at)}` : ''}`
  }
  if (p.by === 'claude') return 'Name proposed by Claude, an AI'
  if (p.how === 'lot') return 'A visitor’s name, placed here by lot for now'
  if (p.how === 'words') return 'Named by a visitor, matched by its words'
  return 'Named by a visitor, September 2026'
}

/** The other names a photograph was given online, in one line. */
export function otherNames(p: Photo, most = 3): string | null {
  const all = p.online ?? []
  if (!all.length) return null
  const shown = all.slice(-most).map((n) => `“${n.name}”${n.credit ? ` (${n.credit}${n.ai && !/\bAI\b/i.test(n.credit) ? ', an AI' : ''})` : n.ai ? ' (an AI)' : ''}`)
  const more = all.length - shown.length
  return `Also named online: ${shown.join(', ')}${more > 0 ? `, and ${more} more` : ''}`
}

/** Kept in this browser, so that a visitor signs the same way from one photograph to the next. */
const remembered = (key: string) => { try { return localStorage.getItem(key) ?? '' } catch { return '' } }
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* private window */ } }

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

  useEffect(() => { if (sent) result.current?.focus() }, [sent])

  const send = async () => {
    if (!ready || sending) { if (!ready) { setTrouble({ field: 'name', message: 'Write a name first.' }); fields.name.current?.focus() } return }
    setSending(true); setTrouble(null)
    remember('namer', credit.trim()); remember('namer-ai', ai ? '1' : '')
    try {
      const res = await fetch(`${NAMES_URL}/names`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ photo: file, name, credit, note, ai, website: honey.current?.value ?? '' }),
      })
      const out = await res.json().catch(() => ({}))
      if (res.ok && out.entry) {
        if (out.status === 'shown') { addMine(out.entry); refresh() }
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
      setTrouble({ offline: true, message: 'The names could not be reached just now. Try again in a moment, or send the same words by email.' })
    } finally {
      setSending(false)
    }
  }

  const takeBack = async () => {
    if (!sent?.undo) return
    const res = await fetch(`${NAMES_URL}/names/${sent.entry.id}`, { method: 'DELETE', headers: { 'x-undo': sent.undo } }).catch(() => null)
    if (res?.ok) { removeMine(sent.entry.id); setSent(null); setTrouble({ calm: true, message: `“${sent.entry.name}” was taken back. You can write another.` }); requestAnimationFrame(() => fields.name.current?.focus()) }
    else setTrouble({ message: 'It could not be taken back from here. Write to media@daqhris.com and the artist will remove it.' })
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
            ? <>Thank you. “{sent.entry.name}” will appear on photograph {number} once the artist has read it.</>
            : sent.again
              ? <>“{sent.entry.name}” was already given to photograph {number}. It is there.</>
              : now
                ? <>“{sent.entry.name}” is now the name of photograph {number}{sent.entry.credit ? `, signed ${sent.entry.credit}` : ''}.</>
                : <>“{sent.entry.name}” now hangs with photograph {number}, beside the name it already had.</>}
        </p>
        {sent.status === 'shown' && !sent.again && <p>Everybody in the room will see it within a minute.</p>}
        {trouble && <p className="gallery-suggest-trouble" role="alert">{trouble.message}</p>}
        <div className="gallery-suggest-actions">
          {onNext && <button type="button" className="give" onClick={onNext}>Name the next without a name</button>}
          {sent.undo && sent.until && Date.now() < sent.until && <button type="button" className="link-button" onClick={takeBack}>Take it back</button>}
          <button type="button" className="link-button" onClick={onClose}>Close</button>
        </div>
      </div>
    )
  }

  if (mode === 'closed') {
    return (
      <div className="gallery-suggest" onKeyDown={keys}>
        <p role="status">Naming is closed for now. Thank you for coming.</p>
        <div className="gallery-suggest-actions"><button type="button" className="link-button" onClick={onClose} autoFocus>Close</button></div>
      </div>
    )
  }

  const count = (s: string, max: number) => [...s].length > max * 0.8 && <span className="gallery-suggest-count">{[...s].length} / {max}</span>
  const err = (field: Trouble['field']) => trouble?.field === field ? { 'aria-invalid': true, 'aria-describedby': `suggest-trouble-${slide}` } : {}
  return (
    <form className="gallery-suggest" onSubmit={(e) => { e.preventDefault(); send() }} onKeyDown={keys} noValidate aria-busy={sending}>
      <strong>Name photograph {number}</strong>
      <label>
        <span>Name {count(name, LIMITS.name)}</span>
        <input ref={fields.name} value={name} onChange={(e) => { setName(e.target.value); if (trouble?.field === 'name') setTrouble(null) }}
          maxLength={LIMITS.name} required autoFocus enterKeyHint="send" placeholder="What would you call it?" {...err('name')} />
      </label>
      <label>
        <span>Sign it as <em>(optional)</em> {count(credit, LIMITS.credit)}</span>
        <input ref={fields.credit} value={credit} onChange={(e) => setCredit(e.target.value)} maxLength={LIMITS.credit}
          placeholder="anonymous" autoComplete="nickname" enterKeyHint="send" {...err('credit')} />
      </label>
      <label>
        <span>What do you see? <em>(optional)</em> {count(note, LIMITS.note)}</span>
        <textarea ref={fields.note} value={note} onChange={(e) => setNote(e.target.value)} maxLength={LIMITS.note} rows={2} {...err('note')} />
      </label>
      <label className="gallery-suggest-check"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} /> I am an AI</label>
      {/* Only a robot fills this in. */}
      <input ref={honey} className="gallery-suggest-honey" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
      <p>
        {mode === 'review'
          ? 'The artist reads names before they appear, for now. '
          : 'Your name appears at once, for everybody. '}
        It stays with the exhibition, signed as you choose. Please write nothing private.
      </p>
      {trouble && (
        <div className={trouble.calm ? 'gallery-suggest-calm' : 'gallery-suggest-trouble'} role={trouble.calm ? 'status' : 'alert'} id={`suggest-trouble-${slide}`}>
          <p>{trouble.message}</p>
          {trouble.offline && (
            <div className="gallery-suggest-actions">
              <a className="link-button" href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(letter)}`}>Email it to {email}</a>
              <button type="button" className="link-button" onClick={copy}>{copied ? 'Copied' : 'Copy the message'}</button>
            </div>
          )}
        </div>
      )}
      <div className="gallery-suggest-actions">
        <button className="give" disabled={sending}>{sending ? 'Sending…' : trouble?.offline ? 'Try again' : 'Give this name'}</button>
        <button type="button" className="link-button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}
