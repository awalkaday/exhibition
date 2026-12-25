// simulation-2/src/lib/i18n.ts
//
// Ours. Which language a page is in, and where the same page is in another one.
// English keeps the addresses it always had; French and Dutch live one folder down:
// /simulation-2/fr/, /simulation-2/nl/list/ and so on. Changing language loads the
// other page, so a page keeps one language for as long as it is open.

import { BASE } from './base'

export type Lang = 'en' | 'fr' | 'nl'
export const LANGS: Lang[] = ['en', 'fr', 'nl']

/** While building, the page being written; in a browser, the address says it. */
let built: { lang: Lang; path: string } = { lang: 'en', path: '' }
export const buildingPage = (lang: Lang, path: string) => { built = { lang, path } }

/** The address inside the app, from its first slash: /fr/list/, /documentation/, /. */
const here = (): string => {
  if (import.meta.env.SSR) return `/${built.lang === 'en' ? '' : `${built.lang}/`}${built.path}`
  return `/${location.pathname.slice(new URL(BASE).pathname.length)}`
}

const langOf = (path: string): Lang => (path.match(/^\/(fr|nl)(\/|$)/)?.[1] as Lang | undefined) ?? 'en'

export const pageLang = (): Lang => langOf(here())

/** What goes before a path inside the app: '' in English, '/fr' or '/nl'. */
export const pre = (lang: Lang = pageLang()) => (lang === 'en' ? '' : `/${lang}`)

/** For dates and numbers. */
export const locale = (lang: Lang = pageLang()) => ({ en: 'en-GB', fr: 'fr-BE', nl: 'nl-BE' })[lang]

/**
 * This page in another language. While building, addresses start with /ROOT/, which
 * prerender.tsx turns into the right number of ../ for the page's folder.
 */
export const samePageIn = (lang: Lang): string => {
  const rest = here().replace(/^\/(fr|nl)(?=\/|$)/, '').replace(/^\//, '')
  const path = `${lang === 'en' ? '' : `${lang}/`}${rest}`
  if (import.meta.env.SSR) return `/ROOT/${path}`
  return `${BASE}${path}${location.search}${location.hash}`
}

/** A page of the main site in the page's language: siteIn('credits') → …/fr/credits. */
export const siteIn = (path: string, lang: Lang = pageLang()) =>
  `https://exhibition.awalkaday.art/${lang === 'en' ? '' : `${lang}/`}${path}`

/** The visitor's choice, shared with the rest of the site (same key as _layouts/default.html). */
export const keepLang = (lang: Lang) => { try { localStorage.setItem('lang', lang) } catch { /* private window */ } }
export const keptLang = (): Lang | null => {
  try { const l = localStorage.getItem('lang'); return LANGS.includes(l as Lang) ? (l as Lang) : null } catch { return null }
}
