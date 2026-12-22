// simulation-2/src/lib/names.ts
//
// Ours. Names given online, as they arrive. They come from the names service
// (names/ at the root of the repo), which publishes a name the moment it is given;
// a copy is kept in data/names.json every hour, for when the service cannot be
// reached and for the pages written ahead of time. A visitor's own names show at
// once, before anybody else's copy has caught up.

import { useMemo, useSyncExternalStore } from 'react'
import { BASE } from './base'
import type { Gallery, OnlineName, Photo } from '../gallery/types'

/** The names service. Another one for trying things out: VITE_NAMES_URL=http://localhost:8787 npm run dev */
export const NAMES_URL = (import.meta.env.VITE_NAMES_URL as string | undefined) ?? 'https://names.exhibition.awalkaday.art'
/** Its first address, still answering: tried when the main one cannot be reached. */
const FALLBACK = import.meta.env.VITE_NAMES_URL ? null : 'https://names.awalkaday.art'

/** Asks the names service; if its address cannot be reached at all, asks the first address. */
export async function namesFetch(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(`${NAMES_URL}${path}`, init)
  } catch (err) {
    if (!FALLBACK || init?.signal?.aborted) throw err
    return fetch(`${FALLBACK}${path}`, init)
  }
}

type Mode = 'open' | 'review' | 'closed'
interface State { names: OnlineName[]; mode: Mode; live: boolean }

let state: State = { names: [], mode: 'open', live: false }
/** Names this visitor gave in this visit, kept until the service's list has them. */
let mine: OnlineName[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const byId = (a: OnlineName[], b: OnlineName[]) => {
  const all = new Map<number, OnlineName>()
  for (const n of [...a, ...b]) all.set(n.id, n)
  return [...all.values()].sort((x, y) => x.id - y.id)
}

const timeout = (ms: number) => {
  const c = new AbortController()
  setTimeout(() => c.abort(), ms)
  return c.signal
}

let first: Promise<void> | null = null
/** Asks for the latest names; falls back on the hourly copy when the service is out of reach. */
export function refresh(): Promise<void> {
  const live = namesFetch('/names', { signal: timeout(5000), cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`names: HTTP ${r.status}`))))
    .then((body: { names: OnlineName[]; mode: Mode }) => {
      const ids = new Set(body.names.map((n) => n.id))
      // Keep our own names that the cached list has not seen yet, but not ones taken back.
      mine = mine.filter((n) => !ids.has(n.id))
      state = { names: byId(body.names, mine), mode: body.mode, live: true }
      emit()
    })
  return live.catch(() => {
    if (state.live) return
    return fetch(`${BASE}data/names.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : { names: [] }))
      .then((body: { names?: OnlineName[] }) => { state = { ...state, names: byId(body.names ?? [], mine) }; emit() })
      .catch(() => {})
  })
}

/** Waits for the first names, but never longer than `ms`: a page is better drawn without them than late. */
export function namesReady(ms: number): Promise<void> {
  first ??= refresh()
  return Promise.race([first, new Promise<void>((r) => setTimeout(r, ms))])
}

let timer: ReturnType<typeof setInterval> | undefined
function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!import.meta.env.SSR && listeners.size === 1) {
    first ??= refresh()
    // Every minute while somebody is looking; at once when they come back to the tab.
    timer = setInterval(() => { if (!document.hidden) refresh() }, 60_000)
    document.addEventListener('visibilitychange', onVisible)
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }
}
const onVisible = () => { if (!document.hidden) refresh() }

/** For pages written ahead of time. */
export const provideNames = (names: OnlineName[]) => { state = { ...state, names } }

/**
 * The keys this visitor was given to take their names back, kept for the visit (this tab),
 * so that "Take it back" stays offered beside their name after the thank-you is closed.
 */
type Key = { undo: string; until: number }
const KEYS = 'names-taken-back-keys'
const keys = (): Record<number, Key> => {
  try { return JSON.parse(sessionStorage.getItem(KEYS) ?? '{}') } catch { return {} }
}
export function keepKey(id: number, undo: string, minutes: number) {
  try { sessionStorage.setItem(KEYS, JSON.stringify({ ...keys(), [id]: { undo, until: Date.now() + minutes * 60_000 } })) } catch { /* private window */ }
}
/** Whether this visitor can still take this name back. */
export const canTakeBack = (id?: number) => !import.meta.env.SSR && id !== undefined && (keys()[id]?.until ?? 0) > Date.now()
/** Takes one of this visitor's names back; true if the service agreed. */
export async function takeBack(id: number): Promise<boolean> {
  const key = keys()[id]
  if (!key) return false
  const res = await namesFetch(`/names/${id}`, { method: 'DELETE', headers: { 'x-undo': key.undo } }).catch(() => null)
  if (!res?.ok) return false
  const rest = keys(); delete rest[id]
  try { sessionStorage.setItem(KEYS, JSON.stringify(rest)) } catch { /* private window */ }
  removeMine(id)
  return true
}

/** A name this visitor just gave: shown at once. */
export function addMine(n: OnlineName) {
  mine = [...mine.filter((m) => m.id !== n.id), n]
  state = { ...state, names: byId(state.names, [n]) }
  emit()
}
/** A name this visitor took back. */
export function removeMine(id: number) {
  mine = mine.filter((m) => m.id !== id)
  state = { ...state, names: state.names.filter((n) => n.id !== id) }
  emit()
}

export const useNames = () => useSyncExternalStore(subscribe, () => state, () => state)

/**
 * The show with the names given online. A photograph nobody had named takes the
 * first name it is given online; every name given online is listed with it, so
 * that no name is lost and a name from the room in September is never replaced.
 */
export function withNames(gallery: Gallery, names: OnlineName[]): Gallery {
  if (!names.length || !gallery.photos) return gallery
  const of = new Map<string, OnlineName[]>()
  for (const n of names) of.set(n.photo, [...(of.get(n.photo) ?? []), n])
  const photos = gallery.photos.map((p): Photo => {
    const given = of.get(p.photo.replace('photos/', ''))
    if (!given) return p
    if (p.name) return { ...p, online: given }
    const [n, ...rest] = given
    return { ...p, name: n.name, by: 'online', onlineId: n.id, namer: n.credit, ai: n.ai, at: n.at, note: n.note, online: rest }
  })
  return { ...gallery, photos }
}

/** The show as it stands now, names given online included; follows new names as they come. */
export function useNamed<G extends Gallery | null>(gallery: G): G {
  const { names } = useNames()
  return useMemo(() => (gallery ? withNames(gallery, names) : gallery) as G, [gallery, names])
}

/** Whether names can be given just now, as the keeper set it. */
export const useNamingMode = () => useNames().mode
