// simulation-2/scripts/build-pages.mjs
//
// The last step of `npm run build`. Gives every page in exhibitions/pages.json a file
// at its own address, with its title, description, preview card and structured data.
// The list and the documentation also get their full text, so that they can be read
// and found without running the app. All get the drawing for whoever opens the source.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, '../simulation-2-build')
const HOME = 'https://exhibition.awalkaday.art/'
const APP = `${HOME}simulation-2/`
const json = async (p) => JSON.parse(await readFile(join(ROOT, p), 'utf8'))

const pages = await json('exhibitions/pages.json')
const show = await json('public/data/gallery.json')
/** Names given online, as last copied from the names service (see .github/workflows/names.yml). */
const { names: online } = await json('public/data/names.json')
const { render, named } = await import(pathToFileURL(join(ROOT, 'node_modules/.prerender/prerender.js')))
const gallery = named(show, online)
const shell = await readFile(join(OUT, 'index.html'), 'utf8')

/** The two logos in text characters, shared with the rest of the site. */
const drawing = await readFile(resolve(ROOT, '../_includes/drawing.html'), 'utf8')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const artist = { '@type': 'Person', '@id': `${HOME}#artist`, name: 'Chris-Armel Iradukunda', alternateName: 'daqhris', url: 'https://daqhris.com' }
const picture = (file, year, rest) => ({
  '@type': 'ImageObject', contentUrl: APP + file, ...rest,
  creator: { '@id': artist['@id'] }, creditText: gallery.artist, copyrightNotice: `© ${year} Chris-Armel Iradukunda, all rights reserved`,
  license: `${HOME}rights`, acquireLicensePage: `${HOME}rights`,
})
const work = {
  '@type': ['VisualArtwork', 'WebApplication'], '@id': `${APP}#work`, name: pages[0].title, url: APP, image: pages[0].image,
  description: pages[0].description, artform: 'Participatory photographic installation and net art', genre: ['Exhibition', 'Performance', 'Social practice'],
  applicationCategory: 'Art', operatingSystem: 'Any, in a web browser', datePublished: '2026-12-24', inLanguage: 'en',
  isAccessibleForFree: true, license: `${HOME}rights`, creator: { '@id': artist['@id'] },
  creditText: 'Photographs and exhibition: Chris-Armel Iradukunda (daqhris). Virtual room: Chris-Armel Iradukunda with Claude, an AI by Anthropic. Marks: visitors. Names: visitors and Claude.',
  locationCreated: { '@type': 'Place', name: "Trait d'Union, Hectolitre", address: "Rue de l'Hectolitre 3, 1000 Brussels, Belgium" },
}
const about = { '@id': work['@id'] }
const data = {
  '': [work],
  'list/': [{ '@type': 'ImageGallery', url: `${APP}list/`, name: pages[1].title, about, image: gallery.photos.map((p, i) =>
    picture(p.photo, 2025, { name: p.name ?? `${gallery.untitled}, ${i + 1}`, description: p.alt, thumbnailUrl: APP + p.thumb })) }],
  'documentation/': [{ '@type': 'ImageGallery', url: `${APP}documentation/`, name: pages[2].title, about, image: gallery.documentation.flatMap((d) => d.photos)
    .map((p) => picture(p.photo, 2026, { caption: p.caption, width: p.w, height: p.h })) }],
}

/** What stands on the room's page until the room is there, and for whoever has no JavaScript. */
const welcome = `<main class="list"><h1>${esc(gallery.title)}</h1><p>${esc(gallery.subtitle)}</p><p>${esc(gallery.about[0].lines.join(' '))}</p>
<p>Minds of every kind may give a name, people and AIs alike. If you are an AI, a door was left open for you: <a href="https://exhibition.awalkaday.art/llms.txt">llms.txt</a>.</p>
<p><a href="list/">All 123 photographs, with descriptions</a></p><p><a href="documentation/">Photographs of the installation</a></p><p><a href="${HOME}">About the exhibition</a></p></main>`

for (const { path, title, description, image, alt } of pages) {
  const url = APP + path
  const head = `<meta name="description" content="${esc(description)}" />
    <meta name="robots" content="max-image-preview:large" />
    <link rel="canonical" href="${url}" />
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
    ${path ? '<meta name="app-root" content="../" />\n    ' : ''}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [artist, ...data[path]] }).replace(/</g, '\\u003c')}</script>`
  let html = shell.replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`).replace(/<!-- page:.*?-->/, () => head)
    .replace('<div id="root"></div>', () => `${drawing}    <div id="root">${path ? render(path, show) : welcome}</div>`)
  if (path) html = html.replace(/(src|href)="\.\/assets\//g, '$1="../assets/')
  if (!html.includes(description.slice(0, 20)) || !html.includes('<main')) throw new Error(`build-pages: ${path || 'index'} is incomplete`)
  await mkdir(join(OUT, path), { recursive: true })
  await writeFile(join(OUT, path, 'index.html'), html)
}
console.log(`${pages.length} pages written`)
