# Preservation

How Simulation #2 is kept, so that it can be shown, studied and cited after its hosts are gone.

The work lives in three places, and each is copied somewhere else:

| What | Where it lives | Copied to | How often |
|---|---|---|---|
| Code, texts, pictures, data, history | This repository, on GitHub | [Software Heritage](https://archive.softwareheritage.org/browse/origin/?origin_url=https://github.com/awalkaday/exhibition/) | Every Monday ([Preserve](.github/workflows/preserve.yml)) |
| The pages as visitors see them | GitHub Pages, exhibition.awalkaday.art | [Wayback Machine](https://web.archive.org/web/*/exhibition.awalkaday.art/*) | Every Monday ([Preserve](.github/workflows/preserve.yml)) |
| Names given online | The names service, on Cloudflare | `simulation-2/public/data/names.json` in this repository, so Software Heritage as well | Every hour ([Names given online](.github/workflows/names.yml)) |
| Names at a given moment | | `records/`, fixed and fingerprinted | By hand ([Record of the names](.github/workflows/names-record.yml)) |

## At the close, 31 January 2027

1. On the [keeper's page](https://names.exhibition.awalkaday.art/keeper), set naming to **closed**, or leave it open if the work goes on.
2. In the repository's **Actions** tab, run **Record of the names** with the label `closing`. It writes `records/names-2027-01-31-closing.json` and its `.sha256`, publishes them at exhibition.awalkaday.art/records/, and runs **Preserve** at once.
3. If the work is to be minted or cited, use that file and its SHA-256: it is the names as they stood, and any copy can be checked against it.

## Records

A record holds every published name with its photograph, signature, what the namer saw, whether an AI gave it, and the time. It holds nothing about the sender's connection. A record is never changed or overwritten. If a name must be taken out later at its namer's request, the next record leaves it out, and the old one is withdrawn from the site but stays in the repository's history.

## Not done automatically

- **A DOI.** Connecting the repository to [Zenodo](https://zenodo.org) gives each GitHub release a permanent identifier, read from [CITATION.cff](CITATION.cff). It needs the artist's own Zenodo account, so it is left to him.
- **The 3D room as software.** The room is built from the source in `simulation-2/`. Software Heritage keeps the source and its history, but not the built files or the libraries they need. To run it again in years to come, build it from a tagged release with the Node version written in the deploy workflow.
