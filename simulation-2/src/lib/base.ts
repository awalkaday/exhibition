// simulation-2/src/lib/base.ts
//
// Ours. Where the app's files are, as a full address. The list and the documentation
// have pages of their own one folder down (see scripts/build-pages.mjs), which say so
// with <meta name="app-root" content="../">; worked out once, before any navigation.
// While building, a mark that prerender.tsx turns into the right number of ../ for each page.

const root = () => {
  if (import.meta.env.SSR) return '/ROOT/'
  if (import.meta.env.DEV) return new URL('/', location.href).href
  const meta = document.querySelector<HTMLMetaElement>('meta[name="app-root"]')
  return new URL(meta?.content ?? './', document.baseURI).href
}

/** Ends in a slash. */
export const BASE = root()
