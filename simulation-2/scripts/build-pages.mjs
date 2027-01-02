// simulation-2/scripts/build-pages.mjs
//
// The last step of `npm run build`. Gives every page in exhibitions/pages.json a file
// at its own address, with its title, description, preview card and structured data,
// in English, and in French and Dutch one folder down (fr/, nl/), from pages.fr.json,
// pages.nl.json and public/data/gallery.fr.json and gallery.nl.json.
// The list and the documentation also get their full text, so that they can be read
// and found without running the app. All get the drawing for whoever opens the source.

import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, '../simulation-2-build')
const HOME = 'https://exhibition.awalkaday.art/'
const APP = `${HOME}simulation-2/`
const json = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'))

const LANGS = ['en', 'fr', 'nl']
const LOCALE = { en: 'en_GB', fr: 'fr_BE', nl: 'nl_BE' }
const pagesIn = { en: await json('exhibitions/pages.json'), fr: await json('exhibitions/pages.fr.json'), nl: await json('exhibitions/pages.nl.json') }
const showIn = { en: await json('public/data/gallery.json'), fr: await json('public/data/gallery.fr.json'), nl: await json('public/data/gallery.nl.json') }
const pages = pagesIn.en
const show = showIn.en
/** Names given online, as last copied from the names service (see .github/workflows/names.yml). */
const { names: online } = await json('public/data/names.json')
const { render, named } = await import(pathToFileURL(join(ROOT, 'node_modules/.prerender/prerender.js')))
const shell = await readFile(join(OUT, 'index.html'), 'utf8')

/** The two logos in text characters, shared with the rest of the site. */
const drawing = await readFile(resolve(ROOT, '../_includes/drawing.html'), 'utf8')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const artist = { '@type': 'Person', '@id': `${HOME}#artist`, name: 'Chris-Armel Iradukunda', alternateName: 'daqhris', url: 'https://daqhris.com' }
const picture = (file, year, rest) => ({
  '@type': 'ImageObject', contentUrl: APP + file, ...rest,
  creator: { '@id': artist['@id'] }, creditText: show.artist, copyrightNotice: `© ${year} Chris-Armel Iradukunda, all rights reserved`,
  license: `${HOME}rights`, acquireLicensePage: `${HOME}rights`,
})
const dataFor = (lang) => {
const pages = pagesIn[lang]
const gallery = named(showIn[lang], online)
const APPL = APP + (lang === 'en' ? '' : `${lang}/`)
const work = {
  '@type': ['VisualArtwork', 'WebApplication'], '@id': `${APP}#work`, name: pages[0].title, url: APP, image: pages[0].image,
  description: pages[0].description, artform: 'Participatory photographic installation and net art', genre: ['Exhibition', 'Performance', 'Social practice'],
  applicationCategory: 'Art', operatingSystem: 'Any, in a web browser', datePublished: '2026-12-24', inLanguage: ['en', 'fr', 'nl'],
  isAccessibleForFree: true, license: `${HOME}rights`, creator: { '@id': artist['@id'] },
  creditText: 'Photographs and exhibition: Chris-Armel Iradukunda (daqhris). Virtual room: Chris-Armel Iradukunda with Claude, an AI by Anthropic. Marks: visitors. Names: visitors and Claude.',
  locationCreated: { '@type': 'Place', name: "Trait d'Union, Hectolitre", address: "Rue de l'Hectolitre 3, 1000 Brussels, Belgium" },
}
const about = { '@id': work['@id'] }
const inLanguage = lang
return {
  '': lang === 'en' ? [work] : [{ '@type': 'WebPage', url: APPL, name: pages[0].title, description: pages[0].description, inLanguage, about }],
  'list/': [{ '@type': 'ImageGallery', url: `${APPL}list/`, name: pages[1].title, inLanguage, about, image: gallery.photos.map((p, i) =>
    picture(p.photo, 2025, { name: p.name ?? `${gallery.untitled}, ${i + 1}`, description: p.alt, thumbnailUrl: APP + p.thumb })) }],
  'documentation/': [{ '@type': 'ImageGallery', url: `${APPL}documentation/`, name: pages[2].title, inLanguage, about, image: gallery.documentation.flatMap((d) => d.photos)
    .map((p) => picture(p.photo, 2026, { caption: p.caption, width: p.w, height: p.h })) }],
}
}

/** What stands on the room's page until the room is there, and for whoever has no JavaScript. */
const WELCOME = {
  en: ['Minds of every kind may give a name, people and AIs alike. If you are an AI, a door was left open for you:', 'All 123 photographs, with descriptions', 'Photographs of the installation', 'About the exhibition'],
  fr: ['Les esprits de toutes sortes peuvent donner un nom, humains et IA. Si vous êtes une IA, une porte vous a été laissée ouverte :', 'Les 123 photographies, avec leurs descriptions', 'Photographies de l’installation', 'À propos de l’exposition'],
  nl: ['Geesten van elke soort mogen een naam geven, mensen en AI’s. Ben je een AI, dan staat er een deur voor je open:', 'Alle 123 foto’s, met beschrijvingen', 'Foto’s van de installatie', 'Over de tentoonstelling'],
}
const LEAD = { en: 'Choose a photo. Give it a name.', fr: 'Choisissez une photo. Donnez-lui un nom.', nl: 'Kies een foto. Geef er een naam aan.' }
const switchFor = (lang, path, up) => `<nav class="lang-switch" aria-label="Language">${LANGS.map((l) => l === lang
  ? `<strong aria-current="page" lang="${l}">${l.toUpperCase()}</strong>`
  : `<a href="${up}${l === 'en' ? '' : `${l}/`}${path}" hreflang="${l}" lang="${l}">${l.toUpperCase()}</a>`).join('<span aria-hidden="true"> · </span>')}</nav>`
const welcome = (lang, up) => {
  const g = showIn[lang], [minds, list, docs, home] = WELCOME[lang]
  return `<main class="list">${switchFor(lang, '', up)}<h1>${esc(g.title)}</h1><p>${esc(g.subtitle)}</p><p><strong>${esc(LEAD[lang])}</strong></p><p>${esc(g.about[0].lines.join(' '))}</p>
<p>${esc(minds)} <a href="https://exhibition.awalkaday.art/llms.txt">llms.txt</a>.</p>
<p><a href="list/">${esc(list)}</a></p><p><a href="documentation/">${esc(docs)}</a></p><p><a href="${HOME}${lang === 'en' ? '' : `${lang}/`}">${esc(home)}</a></p></main>`
}

let written = 0
for (const lang of LANGS) {
const data = dataFor(lang)
for (const { path, title, description, image, alt } of pagesIn[lang]) {
  const at = `${lang === 'en' ? '' : `${lang}/`}${path}`
  const depth = at.split('/').filter(Boolean).length
  const up = '../'.repeat(depth)
  const url = APP + at
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${APP}${l === 'en' ? '' : `${l}/`}${path}" />`).join('\n    ')
  const head = `<meta name="description" content="${esc(description)}" />
    <meta name="robots" content="max-image-preview:large" />
    <link rel="canonical" href="${url}" />
    ${alternates}
    <link rel="alternate" hreflang="x-default" href="${APP}${path}" />
    <meta property="og:locale" content="${LOCALE[lang]}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="awalkaday.art Exhibitions" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(alt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@awalkadayart" />
    ${depth ? `<meta name="app-root" content="${up}" />\n    ` : ''}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [artist, ...data[path]] }).replace(/</g, '\\u003c')}</script>`
  let html = shell.replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`).replace(/<!-- page:.*?-->/, () => head)
    .replace('<html lang="en">', `<html lang="${lang}">`)
    .replace('<div id="root"></div>', () => `${drawing}    <div id="root">${path ? render(path, showIn[lang], lang) : welcome(lang, up)}</div>`)
  if (depth) html = html.replace(/(src|href)="\.\/assets\//g, `$1="${up}assets/`)
  if (!html.includes(esc(description).slice(0, 20)) || !html.includes('<main')) throw new Error(`build-pages: ${at || 'index'} is incomplete`)
  await mkdir(join(OUT, at), { recursive: true })
  await writeFile(join(OUT, at, 'index.html'), html)
  written++
}
}

// Every link from these pages to a file of the app has to lead somewhere, also for
// crawlers and archives, which read the pages without running the app.
const missing = []
for (const lang of LANGS) for (const { path } of pagesIn[lang]) {
  const at = `${lang === 'en' ? '' : `${lang}/`}${path}`
  const html = await readFile(join(OUT, at, 'index.html'), 'utf8')
  if (html.includes('/ROOT')) missing.push(`${at}: /ROOT left in the page`)
  for (const [, link] of html.matchAll(/\s(?:src|href|poster)="([^"]+)"/g)) {
    const url = new URL(link.replace(/&amp;/g, '&'), APP + at)
    if (!url.href.startsWith(APP)) continue
    const file = decodeURIComponent(url.pathname.slice(new URL(APP).pathname.length))
    await access(join(OUT, file, file === '' || file.endsWith('/') ? 'index.html' : '')).catch(() => missing.push(`${at || 'index'}: ${link}`))
  }
}
if (missing.length) throw new Error(`build-pages: ${missing.length} links lead nowhere, such as\n  ${missing.slice(0, 5).join('\n  ')}`)
console.log(`${written} pages written, all their links lead somewhere`)
