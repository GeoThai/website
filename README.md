# GeoThai website

[![CI](https://github.com/GeoThai/website/actions/workflows/ci.yml/badge.svg)](https://github.com/GeoThai/website/actions/workflows/ci.yml)
[![Deploy](https://github.com/GeoThai/website/actions/workflows/deploy.yml/badge.svg)](https://github.com/GeoThai/website/actions/workflows/deploy.yml)

The website for [GeoThai/data](https://github.com/GeoThai/data): every province, district, subdistrict and postal code of Thailand, one page each, plus a data catalog, browser CSV DOPA matcher, choropleth map tool, and static HTTP JSON API.

Live at [geothai.fasu.dev](https://geothai.fasu.dev).

## What it builds

| Output                                                        |   Count | Example                                                   |
| ------------------------------------------------------------- | ------: | --------------------------------------------------------- |
| Hub pages (Home, Downloads, Docs, API, Map, Match, Address Kit, Changelog) |       8 | `/downloads/`, `/match/`, `/api/`                         |
| Provinces                                                     |  1 + 77 | `/84-surat-thani/`                                        |
| Districts                                                     |     928 | `/84-surat-thani/8405-ko-pha-ngan/`                       |
| Subdistricts                                                  |   7,436 | `/84-surat-thani/8405-ko-pha-ngan/840501-ko-pha-ngan/`    |
| Postal codes                                                  | 1 + 976 | `/postal-codes/84280/`                                    |
| Static HTTP API v1 + OpenAPI 3.1                              |   2,990 | `/api/v1/postal-codes/10200.json`, `/api/v1/openapi.json` |
| LLM & search indexes                                          |       3 | `/llms.txt`, `/llms-full.txt`, `/data/search.json`        |

Every page is static HTML. The area and postal code pages include an SVG map from [`@geothai/maps`](https://github.com/GeoThai/maps), drawn at build time, with tooltips and zoom. `/downloads/` lists all CSV (UTF-8 BOM), JSON, GeoJSON, TopoJSON and Datawrapper files with live column previews; `/match/` attaches official 6-digit DOPA codes to uploaded or pasted CSVs in the browser using [`@geothai/core`](https://github.com/GeoThai/npm-packages); `/map/` turns a pasted table into a filled choropleth map; `/api/` documents and tests the 2,990 static `/api/v1/*` JSON files. [`/address-kit/`](https://geothai.fasu.dev/address-kit/) documents `@geothai/address-kit` and lets you try Thai address autocomplete, cascading selects, postal-first autofill and retired DOPA codes. The build also emits `llms.txt`, `llms-full.txt`, `data/search.json`, a sitemap (HTML pages only) and JSON-LD for search engines.

## Requirements

- [Bun](https://bun.sh) 1.4.2 or later
- Internet access during the build. The build downloads the data from GitHub.

## Get started

```sh
bun install
bun run dev
```

The dev server runs at `http://localhost:4321`. Every HTML URL ends with `/`, so open `/provinces/`, not `/provinces`.

## Commands

| Command             | What it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `bun run dev`       | Starts the dev server                                              |
| `bun run build`     | Builds the site into `dist/`                                       |
| `bun run preview`   | Serves `dist/` to check a build                                    |
| `bun run check`     | Runs Biome: format, lint and Tailwind class rules                  |
| `bun run check:fix` | Runs Biome and applies the safe fixes                              |
| `bun run typecheck` | Runs `astro check`                                                 |
| `bun run test`      | Runs the unit and integration tests in `src/utils/` and `src/lib/` |

Run `check`, `typecheck` and `test` before you commit. CI runs them on every push, then builds the site.

## Data

The data comes from [GeoThai/data](https://github.com/GeoThai/data) (CC BY 4.0) and boundaries from [GeoThai/boundaries](https://github.com/GeoThai/boundaries) (CC BY 3.0 IGO). To see how the data is built and checked, read [How it is built](https://github.com/GeoThai/data#how-it-is-built).

The site shows one release of GeoThai/data. The release is in `data.version`, such as `v2026.10.23`.

`update.yml` moves the site to each new release by itself. It runs daily and on the `data-release` event that GeoThai/source sends when a release ships. To move by hand, write the new release tag in `data.version` and run `bun run build`.

The build reads the JSON files, `datapackage.json` and `CHANGELOG.md` of that release from `raw.githubusercontent.com`, plus the boundaries `manifest.json`. If a file is missing, the build stops with the file name and the HTTP status.

## Project structure

```text
public/
└── _headers       Cloudflare Workers security, cache and CORS rules (/*, /_astro/*, /llms*.txt, /api/v1/*)
src/
├── components/
│   ├── address-kit/ interactive address form playground
│   ├── api/         interactive API playground
│   ├── changelog/   the map of each release
│   ├── downloads/   catalog file lists and table column previews
│   ├── home/        sections of the home page
│   ├── layout/      header and footer
│   ├── place/       parts of the area pages: heading, maps, list filter, source line
│   └── ui/          button, input, card, container, code blocks, page TOC, install tabs
├── layouts/       Base: head tags, header, footer, smooth scroll
├── lib/           data & downloads loading, @geothai/core matcher, custom select, motion, map zoom
├── pages/         routes including /downloads/, /match/, /address-kit/, /map/, /api/, /api/v1/*, /llms*.txt
├── styles/        Tailwind theme: colors, type, radius, scrollbars, motion
└── utils/         pure functions with tests: api/OpenAPI, batch match, csv, downloads, llms, meta, schema, search
```

## Deploy

The site runs on Cloudflare Workers as static assets. `wrangler.jsonc` holds the settings and `public/_headers` configures security headers (`nosniff`, `DENY`, `Permissions-Policy`), immutable `/_astro/*` caching, `text/plain` + CORS `*` on `/llms*.txt`, and CORS `*` + `Cache-Control: public, max-age=3600, stale-while-revalidate=86400` on `/api/v1/*`.

| Workflow     | When it runs           | What it does                                                                                                    |
| ------------ | ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| `deploy.yml` | On a push to `main`    | Tests, builds and deploys the site                                                                              |
| `update.yml` | Every day at 04:00 UTC | If GeoThai/data has a new release, it writes the tag to `data.version`, builds, commits and starts `deploy.yml` |

The `production` environment on GitHub holds two secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Stack

- [Astro](https://astro.build) for static pages and JSON/text endpoints
- [`@geothai/core`](https://github.com/GeoThai/npm-packages) for browser CSV batch DOPA matching on `/match/`
- [`@geothai/address-kit`](https://github.com/GeoThai/npm-packages) for the `/address-kit/` Thai address form playground
- [`@geothai/maps`](https://github.com/GeoThai/maps) for the maps
- [Tailwind CSS](https://tailwindcss.com) v4 for styles
- [GSAP](https://gsap.com) and [Lenis](https://lenis.darkroom.engineering) for motion. If the system asks for reduced motion, both stop.
- [Biome](https://biomejs.dev) for format and lint
- Fonts: Bai Jamjuree and JetBrains Mono, [SIL Open Font License 1.1](https://openfontlicense.org)
- Icons: [Solar](https://www.figma.com/community/file/1166831539721848736) by 480 Design, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), through [Iconify](https://iconify.design)

## License

The code is [MIT](./LICENSE). The GeoThai name and logo are not part of it: see [TRADEMARKS.md](./TRADEMARKS.md).

The data is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Boundaries are [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). When you use them, credit GeoThai (and OCHA COD-AB / Royal Thai Survey Department for boundaries).
