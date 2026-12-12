# Page titles and share cards

Roadmap: "Fix page tab titles" (`js7drdefep17ypka44019ba3kx8kwmad`). Designed 2026-12-12.

## Why

Tab titles are inconsistent ("Players Listing | BRSkinsHub", "nyash · player info | BRSkinsHub"),
the dashboard has none at all, and links shared on Discord / Twitter show a bare card: no image on
the lists, no `twitter:` tags, no `theme-color`. Profiles and skins get shared in Discord servers
(PRODUCT.md), so the embed is often the first thing someone sees of the site. Each page should get
a title and a card that fit what it is.

## Goals

- One title format on every page, the dashboard included.
- A share card per page: title, description, image, site name, accent colour.
- Player pages get a generated image (the "main skin hero", chosen on 2026-12-12 from mockups in
  `.impeccable/mocks/decision/`); a link to a specific profile tab gets that tab's card text.
- Lists, privacy and error pages share one fixed image with the logo.

## Non-goals

- Designed images for skin pages: they show their first screenshot with nothing drawn on it.
- Per-tab images: every tab of a profile shares one image.
- Search text (`?q=`) in titles or cards.
- Translating anything: the site stays in English.

## Anti-goals

- A card that shows nothing or a broken image because a player has no banner, no main skin, or an
  image host is down. Every fallback ends in a real image.
- Titles that change as you click around a profile (the tab title stays plain).

## Titles

Format `<page> · BR Skins Hub`. The tab title (`<title>`) never changes with `?tab=`.

| Page              | `<title>`                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `/`               | Players · BR Skins Hub                                                                    |
| `/skins`          | Skins · BR Skins Hub                                                                      |
| `/player/[osuId]` | `<name>` · BR Skins Hub                                                                   |
| `/skins/[skinId]` | `<skin>` by `<author>` · BR Skins Hub (no author: `<skin>` · BR Skins Hub)                |
| `/privacy`        | Privacy · BR Skins Hub                                                                    |
| error, 404        | Not found · BR Skins Hub                                                                  |
| error, other      | Error · BR Skins Hub                                                                      |
| `/dashboard/...`  | `<section>` · Dashboard, e.g. Players · Dashboard, Roadmap · Dashboard, Theme · Dashboard |
| dashboard editors | `<player / skin / device name>` · Dashboard                                               |

`/dashboard` itself is whatever its page shows (it may redirect; title it after its section).

## Share card tags

Every public page emits: `og:site_name` = BR Skins Hub, `og:type` = website, `og:title`,
`og:description`, `og:url`, `og:image` (absolute URL), `og:image:width` / `height` when known,
`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`, and
`<meta name="theme-color">`.

- `og:url` is the canonical URL on `CURRENT_DOMAIN`: the path plus `?tab=` when present; `?q=` and
  every other param dropped. Image URLs are absolute on the same domain.
- `og:title` is the page name without the suffix (the card shows `og:site_name` separately), except
  a profile tab link (below).
- `theme-color` is the page's accent colour as hex: `oklch(75% 0.16 <hue>)` of the page hue (the
  player's hue on their page, the site default elsewhere). Discord paints the embed stripe with it.
  Needs a small oklch→sRGB hex conversion (no new dependency).
- Dashboard pages emit only `<title>` and `<meta name="robots" content="noindex">`.

| Page         | og:title               | og:description                                                                                     | image                            | twitter:card        |
| ------------ | ---------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------- | ------------------- |
| players list | Players                | Brazilian osu! players, the skins they use and their setups.                                       | fixed logo image                 | summary_large_image |
| skins list   | Skins                  | osu! skins used by Brazilian players.                                                              | fixed logo image                 | summary_large_image |
| player       | `<name>`               | see Player card text                                                                               | generated player image           | summary_large_image |
| skin         | `<skin>` by `<author>` | osu! skin by `<author>` · used by N players · N downloads (parts with no data dropped; "1 player") | `/og/skin/<id>.png` (Skin image) | summary_large_image |
| privacy      | Privacy Policy         | What BR Skins Hub stores and why.                                                                  | fixed logo image                 | summary             |
| error        | Not found / Error      | the error message when there is one                                                                | fixed logo image                 | summary             |

### Player card text

Counts and "main skin" only look at skins the player has not hidden. The main skin is the first
visible skin marked main, in the player's display order (a player may mark several).

- No `?tab=`: the bio when there is one, then a line `Uses N skins · main: <skin>`. Drop the main
  part with no main skin; with no visible skins the line is `No skins yet`.
- `?tab=skins`: title `<name> · Skins`, description `Uses N skins · main: <skin>`.
- `?tab=setup`: title `<name> · Setup`, description `Plays on <device>, <device>…`, the linked
  device names (falling back to the typed model) in the order tablet, mouse, keyboard, monitor,
  then `<main input>` when set. No setup: `No setup yet`.
- `?tab=about`: title `<name> · About`, description the bio, else the first ~160 characters of the
  description as plain text, else the default line.
- An unknown `?tab=` value is treated as no tab.

Descriptions are cut to ~200 characters on a word boundary with `…`.

## Generated player image

`GET /og/player/[osuId].png`, 1200×630 PNG, the "main skin hero" layout
(`.impeccable/mocks/decision/skin-hero.html` is the reference, drawn at 1200×630):

- Background: the main skin's first preview screenshot, cover-fit. No main skin → the first visible
  skin's screenshot; none → the osu! banner (`cover_url`); none → the player's hue as a flat
  `layer-1` colour. Any image that fails to load moves to the next fallback.
- A scrim from the left (crust → transparent at ~75%) and from the bottom, in the player's hue, so
  the text always reads.
- Top-left: logo + "BR Skins Hub". Top-right: accent pill "N skins" (hidden when 0).
- Bottom-left: avatar (160px, rounded, outlined in the banner/hue colour), name at ~96px extra-bold,
  and "plays **<main skin>**" in muted text with the skin name in the accent colour (line hidden with
  no main skin).
- Colours come from the player's hue through the same token formulas as `tokens.css` (converted to
  hex, since the renderer does not read oklch). Font: Inter (static files, since the renderer does
  not read woff2).
- Unknown player → 404. Response cached `public, max-age=86400` (and the CDN equivalent), so a
  change can take up to a day to show in new shares.

## Skin image

`GET /og/skin/[skinId].png`, 1200×630: the first preview screenshot, cover-fit, with nothing drawn
over it. It goes through the site because screenshot URLs are arbitrary (any URL the admin typed,
Drive download links that Discord won't show), and only a route of ours can fall back: a failed
fetch or no screenshot serves the fixed site image instead. Same renderer, same fetch-with-timeout
and cache headers as the player image. _(Builder's call, 2026-12-12.)_

## Fixed site image

`GET /og/site.png`, 1200×630: crust ground in the default hue, the logo large, "BR Skins Hub" and
the line "Brazilian osu! players, their skins and setups". Rendered by the same code, cached for a
long time (it only changes on deploy).

## Approaches

- **A. Render on request with Satori + resvg (WASM) — chosen.** A SvelteKit `+server.ts` builds the
  layout as Satori elements from player data, Satori makes an SVG, resvg-wasm a PNG. Layout logic in
  a plain `.ts` module with a test. The WASM build is chosen because server functions run on Bun on
  Vercel (`experimental_bun1.x`) and the native binding is the riskier fit.
- B. `@vercel/og`: the same Satori, built for Next.js; needs a wrapper and the Edge runtime, which
  conflicts with the Bun runtime. Rejected.
- C. Render on save and store with the uploads: never stale, but every save, osu! sync and skin
  assignment would have to re-render and re-upload. Rejected for the moving parts.

## Constraints

- Reads stay server-side (`+page.server.ts` / `+server.ts` through `src/lib/server/convex.ts`).
- Bun toolchain; any new dependency must run on Bun locally and on Vercel's Bun runtime. The plan's
  first step proves a bare PNG route on a Vercel preview deploy. If Satori + resvg-wasm can't run on
  `experimental_bun1.x`, only the `/og/*` routes move to Node through the route's
  `export const config = { runtime: "nodejs22.x" }`; the rest of the site stays on Bun.
  _(Builder's call, 2026-12-12.)_
- Remote images (osu! avatars and banners, uploadthing / Drive screenshots) are fetched by the
  server with a short timeout and passed to the renderer inlined.

## Left to the builder

- Module layout: e.g. one metadata builder (pure, tested) that turns page data into the tag set, a
  `PageHeading` rewrite that renders it, and an `og/` module for the image layouts.
- How the page hue reaches the root layout's `theme-color` (it already resolves `page_hue`).
- Exact font files and how they're bundled for the server function.
