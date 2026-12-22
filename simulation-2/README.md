# Simulation #2

A self-hosted, walletless 3D room — kiosk and online, no ID or wallet. It is
**Trait d'Union** at Hectolitre as it stood for Simulation #2 on 12 and 13
September 2026, rebuilt from photographs of the installation: the slideshow of 123
marks in the shop window, the three sheets on which visitors named them, the
labels, the website on the ceiling and the furniture.

Open `/simulation-2/` for the room, `/simulation-2/list/` for the same show as a
plain page (screen readers, old phones) and
`/simulation-2/?project=1` to arrive in front of one of the sheets.

## Changing things

| To change | Edit |
|---|---|
| Names, descriptions, texts, what hangs on the walls | `exhibitions/simulation-2.json` |
| Sizes, positions and furniture, in metres | `rooms/trait-d-union.json` |
| The pictures used in the room | `rooms/trait-d-union/` |

Then run `npm run build:gallery` and commit what it writes in `public/data/`.

**Naming a photograph:** add its file name to `names` in the show file, with
`"name"` and who gave it: `"by": "visitor"` or `"by": "claude"`. For a visitor's
name, `"how"` says how it found its photograph: `"clue"` (they wrote down which one)
or `"words"` (matched by what the photograph says); leave it out when they chose it
themselves. Names given online are not added here: visitors give them at the projection or in
the list, the names service (`../names/`) publishes them at once, and the room reads them
live (`src/lib/names.ts`). Every hour they are copied into `public/data/names.json`.

**What hung on the walls** is under `hangings`: `what` says what a paper was,
`transcript` gives a label's words as printed, and `names` what visitors wrote on a
sheet, line by line.

**Names without a photograph** stand in `lots`. The build draws a place for each
among the unnamed photographs, from a fixed seed, and the room says so. Move a
name from `lots` to `names` once its photograph is known.

**Titles, descriptions and preview cards** of the three pages are in
`exhibitions/pages.json`. The cards themselves are made with `npm run build:cards` and
kept in `../assets/cards/`. For the Markdown pages they are in `../_config.yml`.
A new page also needs a line in `../sitemap.xml`.

**The laptop on the desk** shows a still picture until a visitor steps up to it, then
plays a video: `laptop` in the show file, files in `public/laptop/`. The soundscape
plays with it (`public/laptop/soundscape.mp3`; after changing it, `npm run build:gallery`
has to be run); visitors can turn it off.

**Evening and day:** the room opens in the evening; `?light=day` starts in the day.

**Without 3D:** browsers whose graphics acceleration is off or broken have no WebGL, on
any website and any host. They get the same room in still pictures instead, which can
be turned, moved through and named in all the same (`src/still/`); a note tells the
visitor how to switch 3D on. `?still` shows it in any browser. The pictures are taken
of the 3D room: **after changing anything in the room, run `npm run build:still-room`**
(how is at the top of `scripts/build-still-room.mjs`) and commit `public/still/` and
`rooms/still-room.json`.

**Colour photographs** of the installation are in `public/documentation/`, with
their captions under `documentation` in the show file, at `/simulation-2/documentation/`.

**The slideshow order** in the show file was read from the video itself. If the
video is made again, the order has to be updated with it.

**Measurements are estimates**, good to about 10-15 cm, worked out from the
photographs with the 65 x 98 cm flip-chart sheets as the yardstick.

## What's here

- **`src/gallery/`** — the walking, looking-around, walls-and-paintings engine.
  Vendored from [KilledByAPixel/fxhashArchive](https://github.com/KilledByAPixel/fxhashArchive)
  (MIT licensed — see `THIRD_PARTY_LICENSES/`), mostly unmodified: `engine.ts`,
  `scene.ts`, `geometry.ts`, `controls.ts`, `collide.ts`, `load.ts`, `labels.ts`,
  `approach.ts`, `mirror.ts`, `palette.ts`, `pools.ts`, `query.ts`, `sculpture.ts`
  carry an attribution header and are otherwise as published. Two files were
  adapted, not just copied — see their own file headers for exactly what changed
  and why: `GalleryView.tsx` (drops the Viewer overlay — fxhash's run-the-
  generator UI, no equivalent for a photograph) and `Hud.tsx` (flat room list
  instead of an Eras/Artists split, and copy that doesn't assume a browsable
  archive exists to leave to).
- **`src/gallery/types.ts`** — the data shape the engine renders from. Matches the
  vendored engine's original shape field-for-field (so it still compiles) plus
  what this year adds: who gave a name and how (`by`, `how`), the names given online
  (`OnlineName`), and forward-compatible `tokenId`/`contract`/`chain` fields, unused
  for now. `Naming` and `namingWindow` are kept from a first plan and not used.
- **`src/gallery/floorplan.ts`** — ours, not vendored (named to avoid colliding
  with the engine's own `geometry.ts`, which does something else — mesh
  building). Turns a room's floor polygon into wall segments, with an open,
  frameless doorway left between two rooms. `POINTS_WHITE` / `POINTS_BLACK` are a
  first-pass approximation from measurements given in conversation, not a
  survey — replace them when you have real ones; `public/data/gallery.json`'s
  `walls` were computed from these exact points, so regenerate that too if you do.
- **`src/lib/data.ts`, `src/lib/links.ts`** — the one loader the engine actually
  needs (fxhashArchive's own `lib/data.ts` also handles tokens/artists/market data
  this app has no use for), and the repo/site links shown in the About panel.
- **`src/App.tsx`, `src/main.tsx`, `src/pages/GalleryPage.tsx`** — the smallest
  app shell that mounts the gallery as the only route. `GalleryPage`'s WebGL
  check and lazy-import of the engine are kept from the source, since they're
  what stops three.js from loading on a device that can't run it.
- **`scripts/build-gallery.mjs`** — puts a show in a room: writes `gallery.json`,
  the texture atlas (full and phone size) and the list's pictures.
- **`scripts/build-pages.mjs`** — the last step of the build: a file for every page at
  its own address, with its full text and what search engines and link previews read.
- **`src/gallery/interior.ts`** — ours: the room itself, its projections, stone,
  mirror and furniture.
- **`../_includes/drawing.html`** — the two logos in text characters, for whoever opens the
  source of a page. `scripts/build-pages.mjs` and the site's layout both take it from there.
- **`src/components/Logos.tsx`** — ours: the awalkaday.art walker and Hectolitre's logo, joined
  by a hyphen while the room loads. Hectolitre's belongs to Hectolitre: see [rights.md](../rights.md).
- **`src/still/`** — ours: the room in still pictures, for browsers without WebGL.
- **`src/gallery/ViewCard.tsx`, `src/pages/ListPage.tsx`** — ours: the card in front
  of a sheet or the projection, and the list version. Both use the naming form in
  `src/gallery/Suggest.tsx`.
- **`src/lib/names.ts`** — ours: the names given online. Reads them from the names
  service when a page opens, every minute after and when the tab comes back; falls back
  on `public/data/names.json`; merges them with the show's own names, so that a name
  given online never replaces another.
- **`../names/`** — ours: the names service at names.exhibition.awalkaday.art, a
  Cloudflare Worker that receives and publishes the names, and the keeper's page.
  Its own [README](../names/README.md) says how to run, test and look after it.
- **Visits** are counted by Cloudflare Web Analytics, a script in `index.html` and in the
  site's layout. It sets no cookie; see [credits.md](../credits.md).

Small changes to vendored files are described at the top of each file.

## Not here yet

The white and black rooms of Simulation #1: `floorplan.ts` keeps their outline,
but they are not built.

## Running it

```
cd simulation-2
npm install
npm run dev        # local dev server
npm run build       # production build, output in ../simulation-2-build/
npm run build:gallery # after editing exhibitions/ or rooms/
npm run build:still-room # after changing the room; needs playwright
npm run typecheck    # tsc --noEmit
```

The deploy workflow builds the app on every push to `main`, so the build itself is
not kept in git.

## Keeping it

How the work is archived, and what to do at the close on 31 January 2027:
[PRESERVATION.md](../PRESERVATION.md).

## Credits and licences

By Chris-Armel Iradukunda (daqhris) and Claude, an AI system by Anthropic: see
[credits.md](../credits.md) for who did what. Commits carry their author's name.

The code is under the EUPL-1.2. The photographs, films and texts are © Chris-Armel
Iradukunda, all rights reserved: see [rights.md](../rights.md). The walking engine comes from
[fxhashArchive](https://github.com/KilledByAPixel/fxhashArchive) and stays under the
MIT licence; its notice is in `THIRD_PARTY_LICENSES/` and at the top of each file,
together with what was changed.
