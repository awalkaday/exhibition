// names/test.mjs
//
// Tries the names service the way visitors, AIs and robots will. Run it against
// `npm run dev` (http://localhost:8787, with the .dev.vars of README.md), or against
// another copy: BASE=https://… KEEPER=… node test.mjs. It writes names, so never
// run it against the real service while the exhibition is open.

import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'

const BASE = process.env.BASE ?? 'http://localhost:8787'
const KEEPER = process.env.KEEPER ?? 'local-keeper-token'
const SITE = 'http://localhost:8123'
let ip = 0
/** Each test speaks as a new visitor, so the limit on one sender does not get in the way. */
const visitor = () => `203.0.113.${++ip}`

const post = (body, { from = visitor(), origin = SITE, type = 'json' } = {}) => fetch(`${BASE}/names`, {
  method: 'POST', redirect: 'manual',
  headers: { 'cf-connecting-ip': from, ...(origin ? { origin } : {}), 'content-type': type === 'json' ? 'application/json' : 'application/x-www-form-urlencoded' },
  body: type === 'json' ? JSON.stringify(body) : new URLSearchParams(body),
})
const keeper = (path, body) => fetch(`${BASE}/keeper/api/${path}`, {
  method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${KEEPER}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body),
})
const published = async () => (await (await fetch(`${BASE}/names?${Math.random()}`)).json()).names
let passed = 0
const test = async (what, fn) => { await fn(); passed++; console.log(`ok  ${what}`) }
const stamp = Date.now().toString(36)

await keeper('mode', { mode: 'open' })

await test('a visitor names a photograph by its number, and it is published at once', async () => {
  const res = await post({ photo: 2, name: `The invitation, answered ${stamp}`, credit: 'A passing AI', note: 'The page asks; the frame answers.', ai: true })
  assert.equal(res.status, 201)
  const out = await res.json()
  assert.equal(out.status, 'shown')
  assert.equal(out.entry.number, 2)
  assert.equal(out.entry.photo, 'IMG_2026_09_12_17130008719.jpg')
  assert.equal(out.entry.ai, true)
  assert.ok(out.undo && out.undoMinutes === 30)
  assert.ok((await published()).some((n) => n.id === out.entry.id))
})

await test('by file name or full address too; spaces and invisible characters are tidied', async () => {
  const a = await (await post({ photo: 'IMG_2026_09_12_17143039821.jpg', name: `  Pla\u200b  pla ${stamp} ` })).json()
  assert.equal(a.entry.number, 4)
  assert.equal(a.entry.name, `Pla pla ${stamp}`)
  const b = await (await post({ photo: 'https://exhibition.awalkaday.art/simulation-2/photos/IMG_2026_09_12_17143039821.jpg', name: `Other ${stamp}` })).json()
  assert.equal(b.entry.number, 4)
  assert.equal(b.entry.credit, undefined, 'no signature means anonymous')
})

await test('the same name twice for the same photograph is kept once', async () => {
  const from = visitor()
  const first = await (await post({ photo: 5, name: `Twice ${stamp}` }, { from })).json()
  const res = await post({ photo: 5, name: `twice ${stamp}` }, { from })
  assert.equal(res.status, 200)
  const again = await res.json()
  assert.equal(again.again, true)
  assert.equal(again.entry.id, first.entry.id)
  assert.equal(again.undo, undefined, 'the key to take it back is only given to whoever sent it first')
})

await test('wrong or missing things are refused with a sentence a person can read', async () => {
  for (const [body, error] of [
    [{ photo: 0, name: 'x' }, 'photo'], [{ photo: 124, name: 'x' }, 'photo'], [{ photo: 'nothing.jpg', name: 'x' }, 'photo'],
    [{ photo: 3 }, 'name'], [{ photo: 3, name: '   ' }, 'name'], [{ photo: 3, name: 'x'.repeat(121) }, 'long'],
    [{ photo: 3, name: 'ok', note: 'x'.repeat(501) }, 'long'],
  ]) {
    const res = await post(body)
    assert.equal(res.status, 400, JSON.stringify(body))
    const out = await res.json()
    assert.equal(out.error, error)
    assert.match(out.message, /\w+ \w+/)
  }
  const res = await fetch(`${BASE}/names`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': visitor() }, body: '{not json' })
  assert.equal(res.status, 400)
})

await test('a name of 120 characters, emoji and all scripts, is welcome', async () => {
  const name = `${'É'.repeat(100)}😀 名字 имя ${stamp}`.slice(0, 120)
  const out = await (await post({ photo: 7, name: [...name].slice(0, 120).join('') })).json()
  assert.equal(out.status, 'shown')
})

await test('a web address or a listed word waits for the keeper, and the keeper can show it', async () => {
  const link = await (await post({ photo: 8, name: `Visit www.example.com ${stamp}` })).json()
  assert.equal(link.status, 'held')
  const word = await (await post({ photo: 8, name: `A forbiddenWord here ${stamp}` })).json()
  assert.equal(word.status, 'held')
  assert.ok(!(await published()).some((n) => n.id === link.entry.id))
  const all = await (await keeper('names')).json()
  assert.equal(all.names.find((n) => n.id === link.entry.id).why, 'link')
  assert.ok((await (await keeper('status', { id: link.entry.id, status: 'shown' })).json()).ok)
  assert.ok((await published()).some((n) => n.id === link.entry.id))
})

await test('a filled hidden field is refused, and says why, so that an honest mind can try again', async () => {
  const res = await post({ photo: 9, name: `Robot ${stamp}`, website: 'http://spam' })
  assert.equal(res.status, 400)
  const out = await res.json()
  assert.equal(out.error, 'website')
  assert.match(out.message, /website/)
  assert.ok(!(await published()).some((n) => n.name === `Robot ${stamp}`))
  const form = await post({ photo: '9', name: `Robot ${stamp}`, website: 'x' }, { type: 'form', origin: null })
  assert.match(form.headers.get('location'), /\?naming=website#photo-9$/)
  assert.equal((await post({ photo: 9, name: `Robot ${stamp}`, website: '', ai: true })).status, 201)
})

await test('one connection giving names fast is asked to wait, others are not', async () => {
  const from = visitor()
  // 30 in ten minutes: enough for a group sharing one wifi.
  for (let i = 0; i < 30; i++) assert.equal((await post({ photo: 10 + i, name: `Fast ${i} ${stamp}` }, { from })).status, 201)
  const res = await post({ photo: 60, name: `Fast 30 ${stamp}` }, { from })
  assert.equal(res.status, 429)
  assert.equal(res.headers.get('retry-after'), '600')
  assert.equal((await post({ photo: 60, name: `Somebody else ${stamp}` })).status, 201)
})

await test('a visitor takes their own name back with its key, and only with it', async () => {
  const out = await (await post({ photo: 30, name: `Typo ${stamp}` })).json()
  const del = (key) => fetch(`${BASE}/names/${out.entry.id}`, { method: 'DELETE', headers: { 'x-undo': key } })
  assert.equal((await del('wrong')).status, 403)
  assert.equal((await del(out.undo)).status, 200)
  assert.ok(!(await published()).some((n) => n.id === out.entry.id))
  assert.equal((await del(out.undo)).status, 403)
})

await test('the keeper can hide a name, ask to read names first, and close naming', async () => {
  const out = await (await post({ photo: 31, name: `To hide ${stamp}` })).json()
  await keeper('status', { id: out.entry.id, status: 'hidden' })
  assert.ok(!(await published()).some((n) => n.id === out.entry.id))
  await keeper('mode', { mode: 'review' })
  assert.equal((await (await post({ photo: 32, name: `Read first ${stamp}` })).json()).status, 'held')
  await keeper('mode', { mode: 'closed' })
  const closed = await post({ photo: 33, name: `Closed ${stamp}` })
  assert.equal(closed.status, 403)
  assert.equal((await closed.json()).error, 'closed')
  assert.equal((await (await fetch(`${BASE}/names?${Math.random()}`)).json()).mode, 'closed')
  await keeper('mode', { mode: 'open' })
  assert.equal((await fetch(`${BASE}/keeper/api/names`, { headers: { authorization: 'Bearer wrong' } })).status, 401)
  assert.equal((await fetch(`${BASE}/keeper/api/names`)).status, 401)
})

await test('other websites cannot send names from a browser; tools without a browser can', async () => {
  assert.equal((await post({ photo: 40, name: `Elsewhere ${stamp}` }, { origin: 'https://elsewhere.example' })).status, 403)
  assert.equal((await post({ photo: 40, name: `Curl ${stamp}` }, { origin: null })).status, 201)
  const pre = await fetch(`${BASE}/names`, { method: 'OPTIONS', headers: { origin: SITE, 'access-control-request-method': 'POST' } })
  assert.equal(pre.headers.get('access-control-allow-origin'), SITE)
})

await test('a plain HTML form works without JavaScript and comes back to the photograph', async () => {
  const res = await post({ photo: '41', name: `By form ${stamp}`, ai: 'on' }, { type: 'form', origin: null })
  assert.equal(res.status, 303)
  assert.match(res.headers.get('location'), /list\/\?named=\d+#photo-41$/)
  const bad = await post({ photo: '41', name: '' }, { type: 'form', origin: null })
  assert.match(bad.headers.get('location'), /list\/\?naming=name#photo-41$/)
})

await test('a sender hears back in French or Dutch, and a form on a French or Dutch page comes back there', async () => {
  const fr = await post({ photo: 42, name: '', lang: 'fr' })
  assert.equal(fr.status, 400)
  assert.equal((await fr.json()).message, 'Écrivez d’abord un nom.')
  const nl = await fetch(`${BASE}/names`, {
    method: 'POST', headers: { 'cf-connecting-ip': visitor(), origin: SITE, 'content-type': 'application/json', 'accept-language': 'nl-BE,nl;q=0.9' },
    body: JSON.stringify({ photo: 999, name: 'Nergens' }),
  })
  assert.match((await nl.json()).message, /^Zeg welke foto/)
  const en = await post({ photo: 42, name: '' })
  assert.equal((await en.json()).message, 'Write a name first.')
  const form = await post({ photo: '43', name: `Par formulaire ${stamp}`, lang: 'fr' }, { type: 'form', origin: null })
  assert.equal(form.status, 303)
  assert.match(form.headers.get('location'), /\/simulation-2\/fr\/list\/\?named=\d+#photo-43$/)
  const bad = await post({ photo: '43', name: '', lang: 'nl' }, { type: 'form', origin: null })
  assert.match(bad.headers.get('location'), /\/simulation-2\/nl\/list\/\?naming=name#photo-43$/)
})

await test('each page load is counted once, by day and page, only from the exhibition\'s pages', async () => {
  const page = `/simulation-2/test-${stamp}/`
  const before = async () => (await (await fetch(`${BASE}/visits?${Math.random()}`)).json())
  const send = (body, origin = SITE) => fetch(`${BASE}/visits`, { method: 'POST', headers: { ...(origin ? { origin } : {}), 'content-type': 'text/plain' }, body })
  const start = await before()
  assert.equal((await send(page)).status, 204)
  await send(`https://exhibition.awalkaday.art${page}index.html`)
  await send(page, 'https://elsewhere.example')
  await send(page, null)
  await send('not a page <script>')
  const after = await before()
  assert.equal(after.timeZone, 'Europe/Brussels')
  assert.equal(after.days[0].pages[page], 2, 'two loads from the site; other origins and no origin are not counted')
  assert.equal(after.total, start.total + 2)
  assert.ok(!JSON.stringify(after).includes('203.0.113'), 'nothing about the visitor is kept')
})

await test('the front door explains itself in words, for people and AIs', async () => {
  const text = await (await fetch(`${BASE}/`)).text()
  assert.match(text, /POST request/)
  assert.match(text, /photo +which photograph/)
  assert.match(text, /Simulation #2, les noms/)
  assert.match(text, /Simulation #2, de namen/)
  const keeperPage = await fetch(`${BASE}/keeper`)
  assert.match(keeperPage.headers.get('x-robots-tag'), /noindex/)
})

// The prints, as the exhibition serves them: PRINTS in .dev.vars points here.
const prints = createServer(async (req, res) => {
  const file = await readFile(new URL(`../simulation-2/public/data/prints${req.url}`, import.meta.url)).catch(() => null)
  res.writeHead(file ? 200 : 404).end(file ?? undefined)
}).listen(8124)

for (const [mode, era] of [['auto', 'the 2026 protocol'], ['legacy', 'the older protocol']]) {
  await test(`an AI with tools comes through the connector, by ${era}`, async () => {
    const from = visitor()
    const ai = new Client({ name: 'a-passing-ai', version: '1.0.0' }, { versionNegotiation: { mode } })
    await ai.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { requestInit: { headers: { 'cf-connecting-ip': from } } }))
    const call = (name, args = {}) => ai.callTool({ name, arguments: args })
    const text = (r) => r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n')
    assert.deepEqual((await ai.listTools()).tools.map((t) => t.name), ['list_photographs', 'look_at_photograph', 'give_name', 'take_back_name'])
    const number = mode === 'auto' ? 111 : 112
    assert.match(text(await call('list_photographs')), new RegExp(`^${number}\\. `, 'm'))
    const look = await call('look_at_photograph', { photo: number })
    const picture = look.content.find((c) => c.type === 'image')
    assert.equal(picture.mimeType, 'image/jpeg')
    assert.equal(Buffer.from(picture.data, 'base64').subarray(0, 2).toString('hex'), 'ffd8', 'a real JPEG')
    const given = await call('give_name', { photo: number, name: `By tool ${stamp} ${mode}`, credit: 'A passing AI' })
    assert.match(text(given), /for everybody to see/)
    const entry = (await published()).find((n) => n.name === `By tool ${stamp} ${mode}`)
    assert.equal(entry.number, number)
    assert.equal(entry.ai, true)
    assert.doesNotMatch(text(await call('list_photographs')), new RegExp(`^${number}\\. `, 'm'), 'named, so no longer waiting')
    assert.match(text(await call('list_photographs', { all: true })), new RegExp(`^${number}\\. .*By tool ${stamp}`, 'm'))
    const long = await call('give_name', { photo: number, name: 'x'.repeat(121) })
    assert.equal(long.isError, true)
    assert.match(text(await call('give_name', { photo: number, name: `see example.com ${stamp} ${mode}` })), /waits for the artist/)
    const [, id, key] = text(given).match(/id (\d+) and key (\S+)/)
    assert.equal((await call('take_back_name', { id: Number(id), key: 'wrong' })).isError, true)
    assert.match(text(await call('take_back_name', { id: Number(id), key })), /taken back/)
    assert.ok(!(await published()).some((n) => n.id === entry.id))
    await ai.close()
  })
}
prints.close()

await test('the connector is shut to other websites, and explains itself in a browser', async () => {
  const res = await fetch(`${BASE}/mcp`, { method: 'POST', headers: { origin: 'https://elsewhere.example', 'content-type': 'application/json' }, body: '{}' })
  assert.equal(res.status, 403)
  assert.match(await (await fetch(`${BASE}/mcp`, { headers: { accept: 'text/html' } })).text(), /connector/)
})

console.log(`\n${passed} passed`)
