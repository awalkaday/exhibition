// simulation-2/src/prerender.tsx
//
// Ours. Writes a page as plain HTML while building, for search engines, link previews
// and browsers without JavaScript. Used by scripts/build-pages.mjs only.

import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { provideGallery } from './lib/data'
import type { Gallery } from './gallery/types'
import ListPage from './pages/ListPage'
import DocumentationPage from './pages/DocumentationPage'

const PAGES = { 'list/': ListPage, 'documentation/': DocumentationPage }

export function render(path: keyof typeof PAGES, gallery: Gallery): string {
  provideGallery(gallery)
  const Page = PAGES[path]
  // The router wants absolute paths; the site may live in any folder.
  return renderToString(<StaticRouter basename="/ROOT" location={`/ROOT/${path}`}><Page /></StaticRouter>).replaceAll('"/ROOT/', '"../').replaceAll('"/ROOT"', '"../"')
}
