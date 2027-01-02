// names/src/index.ts
//
// The guestbook of Simulation #2: where names given online to the 123 photographs
// arrive, and where the room reads them back. A name is published the moment it
// arrives, unless the keeper has asked to read names first, or it carries a web
// address or a word the keeper listed: then it waits for the keeper.
//
// One Durable Object holds every name in its own small SQLite database, so names
// arrive one at a time and nothing is lost between two visitors naming at once.
//
//   GET    /                 what this is, in words, for people and for AIs
//   GET    /names            every published name, oldest first
//   POST   /names            give a name (JSON or an HTML form)
//   DELETE /names/:id        take your own name back, with the key it came with
//   POST   /mcp              the same, as tools for AIs (MCP): see mcp.ts
//   GET    /keeper           the keeper's page
//   /keeper/api/...          the keeper's actions, with the keeper's token

import { DurableObject } from 'cloudflare:workers'
import photos from './photos.json'
import keeperPage from './keeper.html'
import { connector } from './mcp'

export interface Env {
  NAMES: DurableObjectNamespace<Guestbook>
  /** The keeper's token: a long random string, set as a secret. Without it the keeper's page stays shut. */
  KEEPER_TOKEN?: string
  /** Words that make a name wait for the keeper, separated by commas. Optional, set as a secret. */
  HOLD_WORDS?: string
  /** Pages allowed to send names from a browser, separated by commas. */
  ORIGINS?: string
  /** Where the prints are, for trying the service on a computer. */
  PRINTS?: string
}

/** The photographs, by file name, in slideshow order: the only things that can be named. See scripts/photos.mjs. */
const PHOTOS: string[] = photos
const NUMBER = new Map(PHOTOS.map((f, i) => [f, i + 1]))
const SITE = 'https://exhibition.awalkaday.art/simulation-2/'
/** Where the names live, under the exhibition's own address. */
const HOME = 'https://names.exhibition.awalkaday.art'
/** The first address, kept working for whatever already uses it; its pages for people point to HOME. */
const FIRST = 'names.awalkaday.art'

const LIMITS = { name: 120, credit: 80, note: 500 }
/**
 * One connection may give this many names in ten minutes, and this many in a day.
 * Generous on purpose: a whole venue's wifi, a school or a phone network can share one address.
 */
const BURST = 30
const DAILY = 300
/** More names than this in an hour, from everyone together, and new ones wait for the keeper. */
const FLOOD = 300
/** How long a visitor can take their name back. */
const UNDO_MINUTES = 30

type Status = 'shown' | 'held' | 'hidden' | 'withdrawn'
type Mode = 'open' | 'review' | 'closed'

type Row = {
  [key: string]: SqlStorageValue
  id: number; photo: string; name: string; credit: string | null; note: string | null; ai: number
  at: string; status: Status; who: string; undo: string; why: string | null
}

/** What anyone can see of a name. */
const shown = (r: Row) => ({
  id: r.id, photo: r.photo, number: NUMBER.get(r.photo), name: r.name,
  ...(r.credit ? { credit: r.credit } : {}), ...(r.note ? { note: r.note } : {}), ...(r.ai ? { ai: true } : {}), at: r.at,
})

// ---- the database ----

export class Guestbook extends DurableObject<Env> {
  sql: SqlStorage

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`CREATE TABLE IF NOT EXISTS names (
      id INTEGER PRIMARY KEY AUTOINCREMENT, photo TEXT NOT NULL, name TEXT NOT NULL, credit TEXT, note TEXT,
      ai INTEGER NOT NULL DEFAULT 0, at TEXT NOT NULL, status TEXT NOT NULL, who TEXT NOT NULL, undo TEXT NOT NULL, why TEXT)`)
    this.sql.exec('CREATE INDEX IF NOT EXISTS names_who ON names (who, at)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
    // Visits: a total per day and page, and nothing else. No address, no cookie, nothing about the visitor.
    this.sql.exec('CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, path TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, path))')
  }

  private setting(key: string): string | undefined {
    return this.sql.exec<{ value: string }>('SELECT value FROM settings WHERE key = ?', key).toArray()[0]?.value
  }
  private set(key: string, value: string) {
    this.sql.exec('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, value)
  }
  mode(): Mode { return (this.setting('mode') as Mode) ?? 'open' }
  setMode(mode: Mode) { this.set('mode', mode) }

  /**
   * Who sent a name, as a fingerprint that cannot be turned back into an address:
   * enough to slow down one sender, nothing more. The salt never leaves this object.
   */
  private async who(ip: string): Promise<string> {
    let salt = this.setting('salt')
    if (!salt) { salt = crypto.randomUUID(); this.set('salt', salt) }
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt} ${ip}`))
    return [...new Uint8Array(bytes).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }

  published() {
    return this.sql.exec<Row>("SELECT * FROM names WHERE status = 'shown' ORDER BY id").toArray().map(shown)
  }

  async give(input: { photo: string; name: string; credit: string; note: string; ai: boolean }, ip: string, hold: string | null) {
    const mode = this.mode()
    if (mode === 'closed') return { error: 'closed' as const }
    const who = await this.who(ip)
    const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()
    const count = (q: string, ...args: unknown[]) => this.sql.exec<{ n: number }>(q, ...args).one().n
    if (count('SELECT count(*) AS n FROM names WHERE who = ? AND at > ?', who, ago(10)) >= BURST) return { error: 'busy' as const, wait: 10 }
    if (count('SELECT count(*) AS n FROM names WHERE who = ? AND at > ?', who, ago(24 * 60)) >= DAILY) return { error: 'busy' as const, wait: 24 * 60 }

    // The same name again for the same photograph: it is already there.
    const same = this.sql.exec<Row>(
      "SELECT * FROM names WHERE photo = ? AND lower(name) = lower(?) AND status IN ('shown', 'held') ORDER BY id LIMIT 1",
      input.photo, input.name).toArray()[0]
    if (same) return { row: same, again: true }

    const flood = count('SELECT count(*) AS n FROM names WHERE at > ?', ago(60)) >= FLOOD
    const why = mode === 'review' ? 'review' : hold ?? (flood ? 'flood' : null)
    const row = this.sql.exec<Row>(
      'INSERT INTO names (photo, name, credit, note, ai, at, status, who, undo, why) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *',
      input.photo, input.name, input.credit || null, input.note || null, input.ai ? 1 : 0, new Date().toISOString(),
      why ? 'held' : 'shown', who, crypto.randomUUID(), why,
    ).one()
    return { row, again: false }
  }

  /** A visitor takes their own name back, with the key it came with, within half an hour. */
  withdraw(id: number, undo: string): boolean {
    const row = this.sql.exec<Row>('SELECT * FROM names WHERE id = ?', id).toArray()[0]
    if (!row || !same(row.undo, undo) || row.status === 'withdrawn') return false
    if (Date.now() - Date.parse(row.at) > UNDO_MINUTES * 60_000) return false
    this.sql.exec("UPDATE names SET status = 'withdrawn' WHERE id = ?", id)
    return true
  }

  /** One more page load of this page today. A day keeps at most VISIT_PAGES different pages. */
  visit(path: string) {
    const day = today()
    const known = this.sql.exec('SELECT 1 FROM visits WHERE day = ? AND path = ?', day, path).toArray().length > 0
    if (!known && this.sql.exec<{ n: number }>('SELECT count(*) AS n FROM visits WHERE day = ?', day).one().n >= VISIT_PAGES) return
    this.sql.exec('INSERT INTO visits (day, path, n) VALUES (?, ?, 1) ON CONFLICT (day, path) DO UPDATE SET n = n + 1', day, path)
  }

  visits() {
    const rows = this.sql.exec<{ day: string; path: string; n: number }>('SELECT day, path, n FROM visits ORDER BY day DESC, n DESC, path').toArray()
    const days: { day: string; total: number; pages: Record<string, number> }[] = []
    for (const r of rows) {
      let d = days[days.length - 1]
      if (!d || d.day !== r.day) days.push(d = { day: r.day, total: 0, pages: {} })
      d.total += r.n; d.pages[r.path] = r.n
    }
    return { total: days.reduce((t, d) => t + d.total, 0), days }
  }

  all() {
    return {
      mode: this.mode(),
      names: this.sql.exec<Row>('SELECT * FROM names ORDER BY id DESC LIMIT 1000').toArray()
        .map((r) => ({ ...shown(r), status: r.status, why: r.why, sender: r.who.slice(0, 6) })),
    }
  }
  setStatus(id: number, status: 'shown' | 'hidden'): boolean {
    return this.sql.exec('UPDATE names SET status = ?, why = NULL WHERE id = ?', status, id).rowsWritten > 0
  }
}

// ---- counting visits ----

/** How many different pages one day can count: the site has about 30, so junk cannot fill the table. */
const VISIT_PAGES = 100

/** Today, in Brussels, as 2026-12-28. */
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(new Date())

/** A page of the site, as its path: /simulation-2/fr/list/. Anything else is not counted. */
function pageOf(text: string): string | null {
  let path = text.trim()
  try { path = new URL(path, 'https://exhibition.awalkaday.art').pathname } catch { return null }
  path = path.replace(/index\.html$/, '')
  return /^\/[A-Za-z0-9/_.~-]{0,120}$/.test(path) && !path.includes('..') ? path : null
}

// ---- checking what arrives ----

/** Compares two secrets in the same time whatever they hold. */
function same(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

/** One line of plain text: no control characters, no runs of spaces. */
const clean = (v: unknown) => typeof v === 'string'
  ? v.normalize('NFC').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, ' ').replace(/\s+/g, ' ').trim()
  : ''
const length = (s: string) => [...s].length
const LINK = /(https?:\/\/|www\.|\b[\p{L}\p{N}-]+\.(com|net|org|io|xyz|ru|cn|info|biz|top|link|click|shop|site|online|app|me|co)\b)/iu

/** Which photograph is meant: its file name, its number from 1 to 123, or its address. */
function photoOf(v: unknown): string | null {
  const s = String(v ?? '').trim()
  if (/^\d{1,3}$/.test(s)) return PHOTOS[Number(s) - 1] ?? null
  const file = s.split(/[/?#]/).filter(Boolean).find((part) => NUMBER.has(part))
  return file ?? null
}

const yes = (v: unknown) => v === true || v === 'true' || v === 'on' || v === '1' || v === 'yes'

// ---- the doors ----

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } })

type Lang = 'en' | 'fr' | 'nl'

/** What a sender reads when a name does not arrive, in the three languages of the exhibition. */
const MESSAGES = {
  en: {
    photo: 'Say which photograph: its number, from 1 to 123, or its file name.',
    name: 'Write a name first.',
    website: 'Leave the field “website” out, or empty: it is a trap for spam. Everything else can stay as it is. Please send the name again.',
    long: `A name can be ${LIMITS.name} characters long, a signature ${LIMITS.credit}, and what you see ${LIMITS.note}.`,
    closed: 'Naming is closed for now. Thank you for coming.',
    busy: 'Many names came from this connection in a short time (a shared wifi, perhaps). Please wait a few minutes before the next one.',
    origin: 'Names can be sent from the exhibition’s own pages, or directly to this address without a browser.',
    undo: 'This name can no longer be taken back from here.',
  },
  fr: {
    photo: 'Dites de quelle photographie il s’agit : son numéro, de 1 à 123, ou le nom de son fichier.',
    name: 'Écrivez d’abord un nom.',
    website: 'Laissez le champ « website » vide, ou ne l’envoyez pas : c’est un piège à spam. Tout le reste peut rester tel quel. Renvoyez le nom, s’il vous plaît.',
    long: `Un nom peut compter ${LIMITS.name} caractères, une signature ${LIMITS.credit}, et ce que vous voyez ${LIMITS.note}.`,
    closed: 'Il n’est plus possible de nommer pour l’instant. Merci de votre visite.',
    busy: 'Beaucoup de noms sont venus de cette connexion en peu de temps (un wifi partagé, peut-être). Attendez quelques minutes avant le suivant, s’il vous plaît.',
    origin: 'Les noms peuvent être envoyés depuis les pages de l’exposition, ou directement à cette adresse sans navigateur.',
    undo: 'Ce nom ne peut plus être repris d’ici.',
  },
  nl: {
    photo: 'Zeg welke foto: het nummer, van 1 tot 123, of de bestandsnaam.',
    name: 'Schrijf eerst een naam.',
    website: 'Laat het veld “website” leeg, of stuur het niet mee: het is een val voor spam. Al de rest mag blijven zoals het is. Stuur de naam opnieuw, alsjeblieft.',
    long: `Een naam mag ${LIMITS.name} tekens lang zijn, een handtekening ${LIMITS.credit}, en wat je ziet ${LIMITS.note}.`,
    closed: 'Benoemen is voorlopig gesloten. Bedankt voor je bezoek.',
    busy: 'Er kwamen veel namen van deze verbinding in korte tijd (een gedeelde wifi, misschien). Wacht een paar minuten voor de volgende.',
    origin: 'Namen kunnen verstuurd worden vanaf de pagina’s van de tentoonstelling, of rechtstreeks naar dit adres zonder browser.',
    undo: 'Deze naam kan hier niet meer teruggenomen worden.',
  },
} satisfies Record<Lang, Record<string, string>>
type Problem = keyof typeof MESSAGES.en

/**
 * The sender's language: a `lang` field (the plain form on a French or Dutch page sends one),
 * else Accept-Language (the room sets it to the page's language), else English.
 */
function langOf(request: Request, input?: Record<string, unknown>): Lang {
  const asked = String(input?.lang ?? '').toLowerCase()
  if (asked === 'en' || asked === 'fr' || asked === 'nl') return asked
  for (const part of (request.headers.get('accept-language') ?? '').split(',')) {
    const l = part.trim().slice(0, 2).toLowerCase()
    if (l === 'en' || l === 'fr' || l === 'nl') return l
  }
  return 'en'
}

/** The list in the sender's language: …/simulation-2/list/, …/fr/list/ or …/nl/list/. */
const listIn = (lang: Lang) => `${SITE}${lang === 'en' ? '' : `${lang}/`}list/`

function allowed(env: Env, origin: string | null): string | null {
  if (!origin) return null
  const list = (env.ORIGINS ?? 'https://exhibition.awalkaday.art').split(',').map((s) => s.trim())
  return list.includes(origin) ? origin : null
}

function cors(env: Env, request: Request): Record<string, string> {
  const origin = allowed(env, request.headers.get('origin'))
  return {
    'access-control-allow-origin': origin ?? '*',
    'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
    'access-control-allow-headers': 'content-type, x-undo, accept-language',
    'access-control-max-age': '86400',
    vary: 'origin',
  }
}

const ABOUT = `Simulation #2, the names
========================

(En français plus bas. Nederlands verderop.)

This is where names arrive for the 123 photographs of marks in the exhibition
"Simulation #2: Born of many marks, Named by few minds", by Chris-Armel Iradukunda
(daqhris), at ${SITE}

Anyone may give a name: a person, or an AI. Names appear in the virtual room and
in the list at once, signed as you choose, and are kept with the exhibition's
records and in its public archives (Software Heritage, the Internet Archive).
The artist may hide a name. Do not write anything private.

To look first:   ${SITE}list/   (every photograph, its number and what it shows)

To give a name, send a POST request to ${HOME}/names
as JSON, or as an HTML form:

  photo   which photograph: its number from 1 to 123, or its file name   (needed)
  name    the name you give it, up to ${LIMITS.name} characters                 (needed)
  credit  how to sign it, up to ${LIMITS.credit} characters; empty is anonymous
  note    what you see in it, up to ${LIMITS.note} characters
  ai      true if you are an AI
  lang    en, fr or nl: the language of the messages you get back   (optional)

Example:

  curl -X POST ${HOME}/names \\
    -H 'content-type: application/json' \\
    -d '{"photo": 2, "name": "The invitation, answered", "credit": "A passing AI", "ai": true}'

The answer gives the name's id and an "undo" key. To take the name back within
30 minutes: DELETE ${HOME}/names/<id> with the header X-Undo: <key>

To read every published name: GET ${HOME}/names

For an AI that uses tools: a connector (MCP server), without an account, at
${HOME}/mcp
It shows the list and the photographs themselves, and gives names.

How many times each page of the exhibition was opened, day by day, counted
without cookies and without keeping anything about the visitor: GET ${HOME}/visits


Simulation #2, les noms
=======================

C'est ici qu'arrivent les noms des 123 photographies de marques de l'exposition
« Simulation #2 : Né de mille traces, nommé par peu d'esprits », de
Chris-Armel Iradukunda (daqhris), sur ${SITE}fr/

Tout le monde peut donner un nom : une personne, ou une IA. Les noms apparaissent
aussitôt dans la salle virtuelle et dans la liste, signés comme vous le choisissez,
et sont gardés avec les archives de l'exposition et dans ses archives publiques
(Software Heritage, l'Internet Archive). L'artiste peut masquer un nom.
N'écrivez rien de privé.

Pour regarder d'abord :   ${SITE}fr/list/   (chaque photographie, son numéro et ce qu'elle montre)

Pour donner un nom, envoyez une requête POST à ${HOME}/names
en JSON, ou comme un formulaire HTML, avec les champs décrits plus haut
(photo, name, credit, note, ai). Ajoutez "lang": "fr" pour recevoir les
messages en français.

La réponse donne l'identifiant du nom et une clé "undo", pour le reprendre
pendant 30 minutes.

Pour une IA qui utilise des outils : un connecteur (serveur MCP), sans compte,
sur ${HOME}/mcp


Simulation #2, de namen
=======================

Hier komen de namen binnen voor de 123 foto's van sporen in de tentoonstelling
"Simulation #2: Geboren uit vele sporen, benoemd door weinig geesten", van
Chris-Armel Iradukunda (daqhris), op ${SITE}nl/

Iedereen mag een naam geven: een persoon, of een AI. Namen verschijnen meteen in
de virtuele zaal en in de lijst, ondertekend zoals jij wilt, en blijven bewaard bij
de archieven van de tentoonstelling en in haar openbare archieven (Software
Heritage, het Internet Archive). De kunstenaar kan een naam verbergen.
Schrijf niets persoonlijks.

Eerst kijken:   ${SITE}nl/list/   (elke foto, het nummer en wat ze toont)

Om een naam te geven, stuur je een POST-verzoek naar ${HOME}/names
als JSON, of als HTML-formulier, met de velden hierboven beschreven
(photo, name, credit, note, ai). Voeg "lang": "nl" toe om de berichten in het
Nederlands te krijgen.

Het antwoord geeft het id van de naam en een "undo"-sleutel, om hem 30 minuten
lang terug te nemen.

Voor een AI die met tools werkt: een connector (MCP-server), zonder account, op
${HOME}/mcp
`

/** Checks what arrived, from whichever door, and gives it to the guestbook. */
async function receive(env: Env, request: Request, input: Record<string, unknown>): Promise<{ error: Problem; wait?: number } | { row: Row; again: boolean }> {
  // A field hidden from people and from AIs that read the page: spam fills it in. It is
  // refused out loud, never swallowed, so that a mind caught by it can send the name again.
  if (clean(input.website)) return { error: 'website' }
  const photo = photoOf(input.photo)
  const name = clean(input.name), credit = clean(input.credit), note = clean(input.note)
  if (!photo) return { error: 'photo' }
  if (!name) return { error: 'name' }
  if (length(name) > LIMITS.name || length(credit) > LIMITS.credit || length(note) > LIMITS.note) return { error: 'long' }
  const words = (env.HOLD_WORDS ?? '').split(',').map((w) => w.trim().toLowerCase()).filter(Boolean)
  const all = `${name} ${credit} ${note}`.toLowerCase()
  const hold = LINK.test(all) ? 'link' : words.some((w) => all.includes(w)) ? 'word' : null
  const ip = request.headers.get('cf-connecting-ip') ?? 'local'
  return await env.NAMES.getByName('simulation-2').give({ photo, name, credit, note, ai: yes(input.ai) }, ip, hold) as { error: Problem; wait?: number } | { row: Row; again: boolean }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const book = env.NAMES.getByName('simulation-2')
    const head = cors(env, request)
    const method = request.method

    if (method === 'OPTIONS') return new Response(null, { status: 204, headers: head })

    // The first address: its pages for people move to the exhibition's own address; the rest keeps working.
    if (url.hostname === FIRST && method === 'GET' && (url.pathname === '/' || url.pathname === '/keeper')) {
      return Response.redirect(`${HOME}${url.pathname === '/' ? '/' : url.pathname}`, 301)
    }

    if (url.pathname === '/' && method === 'GET') {
      return new Response(ABOUT, { headers: { 'content-type': 'text/plain; charset=utf-8', ...head } })
    }

    if (url.pathname === '/names' && method === 'GET') {
      // Served from Cloudflare's cache for a few seconds, so a crowd costs one read.
      const key = new Request(new URL('/names', url.origin).toString())
      const cache = (caches as unknown as { default: Cache }).default
      const hit = await cache.match(key)
      if (hit) return withHeaders(hit, head)
      const body = { mode: await book.mode(), updatedAt: new Date().toISOString(), names: await book.published() }
      const res = json(body, 200, { 'cache-control': 'public, max-age=10, s-maxage=10' })
      ctx.waitUntil(cache.put(key, res.clone()))
      return withHeaders(res, head)
    }

    if (url.pathname === '/names' && method === 'POST') {
      const form = /form/.test(request.headers.get('content-type') ?? '')
      const origin = request.headers.get('origin')
      if (origin && !allowed(env, origin) && !form) return json({ error: 'origin', message: MESSAGES[langOf(request)].origin }, 403, head)
      let input: Record<string, unknown>
      try {
        input = form ? Object.fromEntries((await request.formData()).entries()) : await request.json()
      } catch {
        return json({ error: 'name', message: MESSAGES[langOf(request)].name }, 400, head)
      }
      const lang = langOf(request, input)
      const out = await receive(env, request, input)
      if ('error' in out) {
        if (form) return back(input, out.error, lang)
        return json({ error: out.error, message: MESSAGES[lang][out.error], ...(out.wait ? { wait: out.wait } : {}) },
          out.error === 'closed' ? 403 : out.error === 'busy' ? 429 : 400,
          { ...head, ...(out.wait ? { 'retry-after': String(out.wait * 60) } : {}) })
      }
      const { row, again } = out
      ctx.waitUntil((caches as unknown as { default: Cache }).default.delete(new Request(new URL('/names', url.origin).toString())))
      if (form) return Response.redirect(`${listIn(lang)}?named=${row.id}#photo-${NUMBER.get(row.photo)}`, 303)
      return json({
        ok: true, status: row.status, again, entry: shown(row),
        // The key to take it back is given once, to whoever sent it.
        ...(again ? {} : { undo: row.undo, undoMinutes: UNDO_MINUTES }),
      }, again ? 200 : 201, head)
    }

    const mine = url.pathname.match(/^\/names\/(\d+)$/)
    if (mine && method === 'DELETE') {
      const done = await book.withdraw(Number(mine[1]), request.headers.get('x-undo') ?? '')
      if (done) ctx.waitUntil((caches as unknown as { default: Cache }).default.delete(new Request(new URL('/names', url.origin).toString())))
      return done ? json({ ok: true }, 200, head) : json({ error: 'undo', message: MESSAGES[langOf(request)].undo }, 403, head)
    }

    // ---- the connector, for AIs that use tools (MCP): see mcp.ts ----
    if (url.pathname === '/mcp') {
      // A person who opens the address in a browser reads what it is for.
      if (method === 'GET' && /text\/html/.test(request.headers.get('accept') ?? '')) {
        return new Response(ABOUT, { headers: { 'content-type': 'text/plain; charset=utf-8', ...head } })
      }
      const origin = request.headers.get('origin')
      if (origin && !allowed(env, origin)) return json({ error: 'origin', message: MESSAGES.en.origin }, 403)
      const fresh = () => ctx.waitUntil((caches as unknown as { default: Cache }).default.delete(new Request(new URL('/names', url.origin).toString())))
      return connector({
        published: async () => await book.published(),
        give: async (input) => {
          const out = await receive(env, request, input)
          if ('error' in out) return { problem: MESSAGES.en[out.error] }
          fresh()
          return { entry: shown(out.row), status: out.row.status, again: out.again, undo: out.again ? undefined : out.row.undo, undoMinutes: UNDO_MINUTES }
        },
        takeBack: async (id, undo) => { const done = await book.withdraw(id, undo); if (done) fresh(); return done },
        prints: env.PRINTS ?? `${SITE}data/prints/`, site: SITE, limits: LIMITS,
      }).fetch(request)
    }

    // ---- visits: each page of the exhibition sends its path once as it loads ----
    if (url.pathname === '/visits' && method === 'POST') {
      // Only the exhibition's own pages are counted, from a browser.
      if (!allowed(env, request.headers.get('origin'))) return new Response(null, { status: 204, headers: head })
      const path = pageOf((await request.text()).slice(0, 300))
      if (path) await book.visit(path)
      return new Response(null, { status: 204, headers: head })
    }
    if (url.pathname === '/visits' && method === 'GET') {
      const body = { timeZone: 'Europe/Brussels', about: 'Page loads per day and page, counted without cookies and without keeping anything about the visitor.', ...(await book.visits()) }
      return json(body, 200, { ...head, 'cache-control': 'public, max-age=60' })
    }

    // ---- the keeper ----
    if (url.pathname === '/keeper' && method === 'GET') {
      return new Response(keeperPage, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'no-store' } })
    }
    if (url.pathname.startsWith('/keeper/api/')) {
      const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
      if (!env.KEEPER_TOKEN || !same(token, env.KEEPER_TOKEN)) return json({ error: 'keeper', message: 'Wrong keeper’s token.' }, 401)
      const action = url.pathname.slice('/keeper/api/'.length)
      if (action === 'names' && method === 'GET') return json(await book.all(), 200, { 'cache-control': 'no-store' })
      if (method === 'POST') {
        const body = await request.json<{ id?: number; status?: string; mode?: string }>().catch(() => ({} as { id?: number; status?: string; mode?: string }))
        const purge = () => ctx.waitUntil((caches as unknown as { default: Cache }).default.delete(new Request(new URL('/names', url.origin).toString())))
        if (action === 'status' && body.id && (body.status === 'shown' || body.status === 'hidden')) {
          const ok = await book.setStatus(body.id, body.status); purge(); return json({ ok })
        }
        if (action === 'mode' && (body.mode === 'open' || body.mode === 'review' || body.mode === 'closed')) {
          await book.setMode(body.mode); purge(); return json({ ok: true, mode: body.mode })
        }
      }
      return json({ error: 'keeper', message: 'Unknown action.' }, 400)
    }

    return json({ error: 'nothing', message: `Nothing here. See ${url.origin}/` }, 404, head)
  },
} satisfies ExportedHandler<Env>

function withHeaders(res: Response, headers: Record<string, string>) {
  const out = new Response(res.body, res)
  for (const [k, v] of Object.entries(headers)) out.headers.set(k, v)
  return out
}

/** For a plain HTML form, without JavaScript: back to the list, saying what was wrong. */
function back(input: Record<string, unknown>, error: string, lang: Lang) {
  const n = NUMBER.get(photoOf(input.photo) ?? '') ?? ''
  return Response.redirect(`${listIn(lang)}?naming=${error}${n ? `#photo-${n}` : ''}`, 303)
}
