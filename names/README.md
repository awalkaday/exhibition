# The names service of Simulation #2

Its first address, names.awalkaday.art, still answers; its pages for people move to the new one.

Where names given online to the 123 photographs arrive, at **https://names.exhibition.awalkaday.art**.
A name is published the moment it is given: the room and the list read it back within a
minute, for everybody. Every hour, `.github/workflows/names.yml` copies the published names
into [`simulation-2/public/data/names.json`](../simulation-2/public/data/names.json), the
exhibition's record and what the pages show if this service cannot be reached.

It is a [Cloudflare Worker](https://developers.cloudflare.com/workers/) with one
[Durable Object](https://developers.cloudflare.com/durable-objects/) holding every name in
its own small SQLite database. It runs on Cloudflare's free plan.

## For the keeper, day to day

Open **https://names.exhibition.awalkaday.art/keeper** (on a phone too) and enter the keeper's token.
It lists every name, newest first, and reloads itself every 30 seconds.

| You want to… | Do this |
|---|---|
| Remove a published name | **Hide** beside it. It leaves the room within a minute, and the next hourly copy drops it from the repository (git history keeps what was already copied). |
| Publish a name that is waiting | **Show** beside it. **Hide** dismisses it without publishing. |
| Read every new name before it appears | **New names: Wait for me**. Back to **Appear at once** when you are ready. |
| Stop naming altogether | **New names: Closed**. Visitors are told naming is closed. |
| Answer someone who asks for their name to be removed | Find it by its words or photograph number, then **Hide**. |

Why a name is waiting, on its yellow tag: *has a web address*, *has a listed word*
(from `HOLD_WORDS`), *many names at once* (over 300 in an hour) or *you asked to read
first*. "withdrawn" means the visitor took it back themselves; it is gone for good.
"sender" is a short fingerprint of the connection: the same one on many names means
the same person or the same shared wifi.

## What it does

| | |
|---|---|
| `GET /` | What this is, in plain text, for people and for AIs |
| `GET /names` | Every published name, oldest first |
| `POST /visits` | One page load: the body is the page's path. Counted only from the exhibition's own pages (their Origin), as a total per day (Brussels time) and page; nothing about the visitor is kept |
| `GET /visits` | Those totals, newest day first |
| `POST /names` | Give a name: `photo` (number or file name), `name`, and optionally `credit`, `note`, `ai`. JSON or an HTML form |
| `DELETE /names/:id` | The sender takes their name back within 30 minutes, with the `undo` key they were given |
| `POST /mcp` | The connector, for AIs that use tools ([MCP](https://modelcontextprotocol.io), [`src/mcp.ts`](src/mcp.ts)): see the list, look at a photograph, give a name, take it back. No account; the same checks and limits as `POST /names` |
| `GET /keeper` | The keeper's page: see every name, hide or show one, choose how new names arrive |

A name **waits for the keeper** instead of appearing when:

- the keeper has chosen *Wait for me* on the keeper's page;
- it contains a web address;
- it contains a word from the optional `HOLD_WORDS` secret;
- more than 300 names arrived in the last hour, from everybody together.

An AI company's assistants may all come through the connector from a few shared addresses, so they share this limit too.

One connection may give 30 names in 10 minutes and 300 in a day: generous, because a venue's wifi or a phone network can put many people behind one address. The service keeps the name, the
signature, what they saw, whether an AI gave it, the time, and a salted fingerprint of the
sender's connection (never the address itself), used only for that limit.

## Putting it online, once

Written for Cloudflare's dashboard as it looked in December 2026.

1. **A Cloudflare token.** Click your profile icon (top right) → **Settings** → **User
   settings** → **API credentials** → **API tokens** → **Create token**.
   - Name it, for example `exhibition names`.
   - Under **Policies**, pick the template **Edit Cloudflare Workers**. Where it asks for an
     account, choose yours; where it asks for a zone, choose `awalkaday.art`.
   - Add one permission: **DNS**, access **Write**, zone `awalkaday.art`, so that it can make
     the address `names.exhibition.awalkaday.art`.
   - Leave *Token expiration* and *Client IP address filtering* empty: GitHub's machines
     change address.
   - **Continue to summary** → **Create token**. Copy it at once (it starts with `cfut_`);
     it is shown only once.
2. **Your account ID.** It is the long code in the dashboard's address, right after
   `dash.cloudflare.com/`. It is not a secret.
3. **A keeper's token.** Any long random string, kept in your password manager. For example:
   `openssl rand -base64 32`.
4. **Three secrets in GitHub.** In the repository: *Settings → Secrets and variables →
   Actions → New repository secret*:
   - `CLOUDFLARE_API_TOKEN`: the token of step 1
   - `CLOUDFLARE_ACCOUNT_ID`: the ID of step 2
   - `NAMES_KEEPER_TOKEN`: the keeper's token of step 3
5. **Deploy.** Merge, or run *Actions → Names service → Run workflow*. It tests the service,
   puts it online and checks that it answers. Without the secrets, it tests and skips the
   deploy, saying so.
6. **Open** https://names.exhibition.awalkaday.art/keeper and enter the keeper's token.

**Changing the keeper's token** later: update the `NAMES_KEEPER_TOKEN` secret, then run
*Actions → Names service → Run workflow*. The service keeps the old token until that run.

**Testing on the real service:** give a test name, then take it back from the form within
30 minutes, or hide it on the keeper's page, before the next hourly copy (at minute 17).
Otherwise it stays in the repository's history.

Until the service answers, the form tells visitors so and offers to send the same words by
email to media@daqhris.com: nobody meets a dead end.

Optional: words that should make a name wait, as the secret `HOLD_WORDS` (separated by
commas), in the Cloudflare dashboard: *Workers & Pages → simulation-2-names → Settings →
Variables and Secrets*.

## Trying it on your computer

```sh
cd names
npm install
printf 'KEEPER_TOKEN=local-keeper-token\nORIGINS=http://localhost:5173,http://localhost:8123\nHOLD_WORDS=forbiddenword\nPRINTS=http://localhost:8124/\n' > .dev.vars
npm run dev        # http://localhost:8787, with its own database in .wrangler/
npm test           # in another terminal: tries it the way visitors, AIs and robots will
```

And the room, using it: `cd simulation-2 && VITE_NAMES_URL=http://localhost:8787 npm run dev`.

Never run `npm test` against the real service: it gives names.

Code: EUPL-1.2, Chris-Armel Iradukunda (daqhris) with Claude, an AI by Anthropic.
