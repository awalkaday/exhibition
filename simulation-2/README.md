# Simulation #2

A self-hosted, walletless 3D room — kiosk and online, no ID or wallet. The first
room is **Trait d'Union**, the former shop on the street side of Hectolitre, with
24 of the 123 mark photographs on its side walls and the slideshow of all of them
on the back wall. It is also a try-out for showing other artists' work there.

Open `/simulation-2/` for the room, `/simulation-2/#/list` for the same show as a
plain page (screen readers, old phones, browsers without WebGL) and
`/simulation-2/#/?project=14` to arrive in front of photograph no. 14.

## Changing the show

| To change | Edit |
|---|---|
| Which photographs hang, their order, texts, wall paint | `exhibitions/simulation-2.json` |
| The room's size, door and window | `rooms/trait-d-union.json` |

Then run `npm run build:gallery` and commit what it writes in `public/data/`.
Photographs live in `public/photos/`; a print's number is its place in that
folder, 1 to 123, sorted by file name.

**A named mark:** add `"naming": { "name": "…", "namer": "…", "namedAt": "2026-09-12T21:30:00+02:00" }`
to its entry. The name then replaces "Untitled mark" in the room and the list.

**Another show:** copy the file in `exhibitions/`, then
`npm run build:gallery -- exhibitions/other.json`. One build holds one show.

**The room is an approximation.** Its 20 m2 are published on old.hectolitre.space;
the 4 x 5 m split, the 3.2 m height and the openings are estimates from a photograph.
One black wall recalls the black room of Simulation #1; it is not how the room is painted.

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
  what this year adds: a `Naming` record with a kiosk-stamped timestamp, credit,
  and optional description, a `namingWindow` gate, and forward-compatible
  `tokenId`/`contract`/`chain` fields for the white cube port later.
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
- **`scripts/build-gallery.mjs`** — hangs a show in a room: writes `gallery.json`,
  the texture atlases (full and phone size) and the list's pictures.
- **`src/gallery/shopfront.ts`** — ours: the window, the door and the slideshow.
- **`src/gallery/ViewCard.tsx`, `src/pages/ListPage.tsx`** — ours: the card in front
  of a print, and the list version.

Small changes to vendored files are described at the top of each file.

## Not here yet

The kiosk form for naming marks on the spot, and the white and black rooms of
Simulation #1: `floorplan.ts` keeps their outline, but they are not built.

## Running it

```
cd simulation-2
npm install
npm run dev        # local dev server
npm run build       # production build, output in ../simulation-2-build/
npm run build:gallery # after editing exhibitions/ or rooms/
npm run typecheck    # tsc --noEmit
```

## One thing to know about the license

This repo is EUPL-1.2. The vendored engine files are MIT — a permissive license
with no copyleft, so they can sit in an EUPL repo as their own thing without
relicensing anything, as long as their license notice travels with them (which
`THIRD_PARTY_LICENSES/fxhashArchive-LICENSE` and each file's header do). I'm not
a lawyer and this isn't legal advice — if it matters for how "open" you want this
repo to read, worth a real look.
