// simulation-2/src/lib/data.ts
//
// The one loader the vendored engine actually calls. fxhashArchive's own
// src/lib/data.ts also loads tokens, artists, collaborations, and market data for
// its browsable archive pages — none of which this app has, since it's just the
// gallery. This is that file's `loadGallery`, on its own.

import { BASE } from './base'
import { pageLang } from './i18n'
import type { Gallery } from '../gallery/types'

let cache: Promise<Gallery> | null = null
let loaded: Gallery | null = null

/** The show if it is already here, so that a page can be drawn at once. */
export const peekGallery = () => loaded
/** For drawing pages ahead of time, where there is nothing to fetch from. */
export const provideGallery = (g: Gallery) => { loaded = g }

/**
 * The building: rooms, walls, and every painting's place and atlas tile. Fetched once, then cached for the session.
 * `no-cache` asks the server whether the copy a returning visitor kept is still good;
 * every picture's address is in this file, with a version, so they follow from it.
 */
export const loadGallery = (): Promise<Gallery> => {
  if (!cache) {
    // The page's language decides the file: gallery.json, gallery.fr.json or gallery.nl.json.
    const lang = pageLang()
    cache = fetch(`${BASE}data/gallery${lang === 'en' ? '' : `.${lang}`}.json`, { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`gallery.json: HTTP ${res.status}`)
        return res.json() as Promise<Gallery>
      })
      .then((g) => (loaded = g))
      .catch((err) => { cache = null; throw err })
  }
  return cache
}
