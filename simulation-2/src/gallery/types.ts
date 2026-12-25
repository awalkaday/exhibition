// simulation-2/src/gallery/types.ts
//
// The shape the vendored gallery engine renders from — matches
// KilledByAPixel/fxhashArchive's src/gallery/types.ts field-for-field (the engine
// files are vendored close to unmodified, so this keeps them compiling), plus what
// Simulation #2 adds on top: live naming with a museum-style, timestamped credit
// line, and an optional on-chain link so the *same* schema can later host the
// ported white cube without a migration.
//
// Metres, y up. A `yaw` names the direction (sin yaw, 0, cos yaw): a painting's or
// sign's normal into its room, or a pose's facing.

export interface Pose { x: number; z: number; yaw: number }
export interface FloorRect { x: number; z: number; w: number; d: number }

export interface Room {
  id: string                    // 'white' | 'black' | 'lobby' this year; open to more later
  /** 'hall' is a stretch of corridor. 'era'/'solo' are inherited from the source engine — unused so far, harmless if they stay that way. */
  kind: 'lobby' | 'hall' | 'solo' | 'era'
  title: string
  rect: FloorRect
  entry: Pose                    // just inside the doorway, facing in
  h?: number                     // ceiling height; falls back to a default if absent
  /** True: no gallery light strips; the room brings its own lamps. */
  unlit?: boolean
  /** Ceiling colour, 0xrrggbb. */
  ceiling?: number
  /** Wall tint driven by the room's art — see scene.ts. Optional; a room with none stays white. */
  tint?: { hue: number; strength: number }
}

/** A solid wall segment. A gap left in the loop (see floorplan.ts) is the open doorway — no lintel, no frame. */
export interface Wall { x1: number; z1: number; x2: number; z2: number; y0: number; y1: number; /** Paint for this wall, 0xrrggbb. Absent: the gallery white. */ paint?: number }

/**
 * A visitor's naming of a mark, entered at the kiosk during the show.
 * `namedAt` is captured by the kiosk itself, not the namer — that's the temporal
 * signature: proof the naming happened live, during open hours, not backfilled later.
 */
export interface Naming {
  name: string                   // the title given to the mark
  namer?: string                  // how they chose to be credited — a name, an alias, or left blank
  description?: string            // their own reading of the mark, optional, museum-label style
  namedAt: string                  // ISO 8601 timestamp, set by the kiosk at the moment of naming
}

export interface Painting {
  project: number                 // stable id for this mark photo
  slug: string
  name: string                     // 'untitled' (or similar) until naming.name exists, then mirrors it
  artist: string                    // the photograph's own author — not the namer
  year: number
  room: string                      // Room.id this hangs in
  x: number; z: number; yaw: number
  tile: number                       // atlas index — see tileUv in geometry.ts
  w: number; h: number                // size on the wall in metres
  /**
   * Vertical centre of the painting on the wall, in metres. Optional — the
   * vendored engine's original shape hangs everything at one fixed height
   * (EYE_Y, 1.6m); this is our own addition to geometry.ts/approach.ts, added
   * because 10.5m of black-room wall can't fit 123 photos in a single row.
   * Absent means EYE_Y, same as the unmodified engine, so nothing that
   * existed before this field needs to change.
   */
  y?: number
  /** Inherited from the source engine's Painting shape. Unused unless an fxhash-sourced piece is ever added. */
  preview?: string
  /** This piece's own colour, the way a room's is — see scene.ts / sculpture.ts. Optional; unset pieces come out plaster white. */
  tint?: { hue: number; strength: number }
  /** True: no frame and no pool of lamplight, for paper on a wall. */
  bare?: boolean
  /** Leans back by this much, radians; the camera looks down at it as much. Absent: upright. */
  tilt?: number
  /** How far back to view it from, at least and at most; absent: whatever fills the screen. */
  reach?: [number, number]
  /** True: this is the projection; standing in front of it steps through the photographs. */
  slideshow?: boolean
  /** What the photograph shows, in words — for the list version and screen readers. */
  alt?: string
  /** The picture itself, relative to the app's root. */
  photo?: string
  /** For paper on the wall: what it was, what it was for, and its words as printed. */
  kind?: 'label' | 'biography' | 'sheet' | 'laptop' | 'ceiling'
  what?: string
  transcript?: string[]
  /** For a naming sheet: what visitors wrote, with the number of the line. */
  names?: { line: number; name: string; clue?: string }[]
  naming?: Naming                     // absent until a visitor has named it
  /** Forward-compatible only. Unused this year — populated once the white cube is ported here. */
  tokenId?: number
  contract?: string
  chain?: 'ethereum' | 'base' | 'tezos'
}

export interface Sign {
  text: string
  kind: 'title' | 'era' | 'room' | 'plaque' | 'panel'
  x: number; y: number; z: number; yaw: number
  w: number; h: number
}

export interface AtlasMeta {
  size: number; tile: number; gutter: number; cols: number
  files: string[]     // relative to data/
  small: string[]      // same layout at half scale, for phones
}

/** A block of the lobby's wall text: a heading and the lines under it — how control hints get painted on the wall instead of overlaid as UI. */
export interface AboutPanel {
  heading: string
  /** In French and Dutch, the English heading, so that a page can still find the block. */
  key?: string
  lines: string[]
  /** The same block for a touch screen, where the desktop copy ("WASD", "Esc") doesn't apply. */
  touch?: string[]
  /** Where to read on, outside the room. */
  link?: { text: string; url: string }
}

/** The projection: a muted video holding one photograph every `seconds`. `crop` is the horizontal part of the frame to show, 0-1. */
export interface Slideshow { src: string; seconds: number; crop: [number, number]; name: string }

/** The second projection, overhead; `url` is where the exhibition on it is archived. */
export interface Ceiling { name: string; text: string; url: string; photo: string }

/** The laptop on the desk: a still picture until somebody comes to look, then a video. */
export interface Laptop {
  name: string; text: string; src: string; poster: string
  /** The soundscape heard with it, by somebody else: always credited, played when its file is there. */
  sound?: { title: string; by: string; byUrl: string; url: string; src?: string }
  /** The first virtual exhibition itself, still standing on OnCyber. */
  room?: string
}

/** A name given online, as the names service publishes it (see names/ and src/lib/names.ts). */
export interface OnlineName {
  id: number
  /** The photograph's file name. */
  photo: string
  number?: number
  name: string
  /** How they signed it; absent: anonymous. */
  credit?: string
  /** What they see in it. */
  note?: string
  /** Given by an AI. */
  ai?: boolean
  /** When it was given, ISO 8601. */
  at: string
}

/** One photograph of the series, in slideshow order. `name` is there once a visitor has given one. */
export interface Photo { photo: string; thumb: string; alt?: string; name?: string; clue?: string
  by?: 'visitor' | 'claude' | 'online'
  /** How a visitor's name found its photograph: by the clue they left, by the words in the picture, or by lot for now. */
  how?: 'clue' | 'words' | 'lot'
  /** For a name given online: the signature, whether an AI gave it, when, and what they saw. */
  namer?: string; ai?: boolean; at?: string; note?: string
  /** For a name given online: its number at the names service. */
  onlineId?: number
  /** Other names given to it online, oldest first. */
  online?: OnlineName[]
}

/** Colour photographs of the installation itself. */
export interface Documentation { heading: string; note?: string; photos: { photo: string; caption: string; w: number; h: number }[] }

/** Evening: projection and lamp. Day: the room as it looked with light in it. */
export type Light = 'evening' | 'day'

/** The room as it was furnished, in metres — see rooms/ and interior.ts. */
export interface Interior {
  width: number; depth: number; height: number
  stoneFrom: number
  lowCeiling: number
  doorway: { from: number; to: number; height: number; image: string }
  /** The wooden floor in the desk's corner, from the doorway wall; metres. */
  platform?: { from: number; to: number; depth: number }
  window: { from: number; to: number; shelf: number }
  screen: { x: number; y: number; w: number; h: number }
  ceilingProjection: { x: number; z: number; w: number; h: number; turn: number; image: string }
  /** Address of each picture the room is dressed with, by name. */
  pictures: Record<string, string>
  objects: { kind: string; x: number; z: number; turn: number }[]
}

/**
 * Gates the naming feature to the show's real open hours — the "time-of-interaction
 * restraint". The kiosk UI reads this and simply won't offer naming outside the window.
 */
export interface NamingWindow { opens: string; closes: string } // ISO 8601

export interface Gallery {
  /** 'fr' or 'nl' in gallery.fr.json and gallery.nl.json; absent in English. */
  lang?: 'fr' | 'nl'
  generatedAt: string
  title?: string
  subtitle?: string
  artist?: string
  /** What to call a photograph nobody has named. */
  untitled?: string
  /** Where suggested names go. */
  suggest?: { email: string; issues: string }
  documentation?: Documentation[]
  /** artists/soloRooms inherited from the source engine's shape; both stay 0 until a room has kind 'solo'. */
  counts: { paintings: number; artists: number; soloRooms: number; years: [number, number] }
  atlas: AtlasMeta
  spawn: Pose
  about?: AboutPanel[]
  namingWindow?: NamingWindow
  rooms: Room[]
  walls: Wall[]
  paintings: Painting[]
  signs: Sign[]
  photos?: Photo[]
  slideshow?: Slideshow
  laptop?: Laptop
  ceiling?: Ceiling
  interior?: Interior
}
