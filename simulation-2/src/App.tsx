// simulation-2/src/App.tsx
//
// Three pages: the room, its list version and the documentation, each in English,
// French and Dutch (/fr/…, /nl/…). Each has an address of its own, so that each can be
// shared, found and previewed (GitHub Pages needs a file at every address:
// scripts/build-pages.mjs makes them).

import { useEffect } from 'react'
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration, useLocation } from 'react-router-dom'
import { BASE } from './lib/base'
import GalleryPage from './pages/GalleryPage'
import ListPage from './pages/ListPage'
import DocumentationPage from './pages/DocumentationPage'
import pagesEn from '../exhibitions/pages.json'
import pagesFr from '../exhibitions/pages.fr.json'
import pagesNl from '../exhibitions/pages.nl.json'
import { pageLang } from './lib/i18n'

const PAGES = { en: pagesEn, fr: pagesFr, nl: pagesNl }

const basename = new URL(BASE).pathname

// Addresses from before 24 December 2026 stood after a #, as in /simulation-2/#/list.
if (location.hash.startsWith('#/')) {
  const [path, search = ''] = location.hash.slice(2).split('?')
  history.replaceState(null, '', `${basename}${path && !path.endsWith('/') ? `${path}/` : path}${search && `?${search}`}`)
}

function Page() {
  const { pathname } = useLocation()
  useEffect(() => {
    const lang = pageLang()
    const pages = PAGES[lang]
    const path = pathname.replace(/^\/(fr|nl)(?=\/|$)/, '').replace(/\/$/, '')
    const page = pages.find((p) => `/${p.path}`.replace(/\/$/, '') === path) ?? pages[0]
    document.title = page.title
    document.documentElement.lang = lang
  }, [pathname])
  return <><Outlet /><ScrollRestoration /></>
}

const router = createBrowserRouter([{
  element: <Page />,
  children: [
    ...['', '/fr', '/nl'].flatMap((pre) => [
      { path: `${pre}/list`, element: <ListPage /> },
      { path: `${pre}/documentation`, element: <DocumentationPage /> },
    ]),
    { path: '*', element: <GalleryPage /> },
  ],
}], { basename })

export default function App() {
  return <RouterProvider router={router} />
}
