// simulation-2/src/prerender.tsx
//
// Ours. Writes a page as plain HTML while building, for search engines, link previews
// and browsers without JavaScript. Used by scripts/build-pages.mjs only.

import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { provideGallery } from './lib/data'
import { provideNames, withNames } from './lib/names'
import type { Gallery, OnlineName } from './gallery/types'
import ListPage from './pages/ListPage'
import DocumentationPage from './pages/DocumentationPage'
import { buildingPage, type Lang } from './lib/i18n'

const PAGES = { 'list/': ListPage, 'documentation/': DocumentationPage }

/** The show with the names given online so far, for the structured data. */
export const named = (gallery: Gallery, names: OnlineName[]) => { provideNames(names); return withNames(gallery, names) }

/**
 * `gallery` without the names given online: they come from provideNames, as in the browser.
 * In French and Dutch the page sits one folder further down (fr/list/), hence `up`.
 */
export function render(path: keyof typeof PAGES, gallery: Gallery, lang: Lang = 'en'): string {
  provideGallery(gallery)
  buildingPage(lang, path)
  const Page = PAGES[path]
  const at = `${lang === 'en' ? '' : `${lang}/`}${path}`
  const up = '../'.repeat(at.split('/').filter(Boolean).length)
  // The router wants absolute paths; the site may live in any folder.
  return renderToString(<StaticRouter basename="/ROOT" location={`/ROOT/${at}`}><Page /></StaticRouter>).replaceAll('"/ROOT/', `"${up}`).replaceAll('"/ROOT"', `"${up}"`)
}

export { buildingPage }
