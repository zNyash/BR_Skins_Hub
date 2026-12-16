# Faster skin image loading

Date: 2026-12-16. Status: built while the user was away, who asked for it to be done start to finish.

## Goal

Skin cards (the Skins page, a player's Skins tab, the skin page) loaded every preview at full
size, mostly 1920×1080 PNG, WebP or JPEG, and showed an empty box until it arrived. The
user's priority: **there's an image the moment a card renders**, even a blurry one, and it gets
sharp as the real one loads. No extra image sizes to upload.

## What the browser can and can't do

No browser setting alone makes an image show up sooner. `loading`, `fetchpriority` and `decoding`
only change when a download starts. Progressive JPEG would show a rough version early, but most
of the images are PNG or WebP, and the bytes still have to arrive first. So two things together:

1. **A placeholder in the HTML.** Each preview image has a ThumbHash (about 28 base64
   characters) saved on the skin. The carousel turns it into a tiny blurry PNG and sets it as
   the `<img>`'s background. It's in the server-rendered HTML, so it shows before any request
   and before hydration. The real image paints over it.
2. **Smaller images, made on demand.** Vercel's image optimizer resizes and converts to WebP on
   the first request, then serves from its cache. The carousel's `srcset` offers 640, 1280 and
   1920 wide, so a card gets about 640 instead of the full screenshot. Still one upload per image.

## Decisions

- **ThumbHash, not a stored tiny image.** It's a 25-byte hash and the picture is made from it, so
  page data grows by about 17 KB for all 478 images. thumbhash's own `thumbHashToDataURL` writes an
  uncompressed PNG (3.3 KB). `$lib/thumbhash` deflates it, drops alpha when opaque and uses the
  "sub" row filter, which brings it under 1 KB. Only the slides someone may look at get one (the
  first, then the neighbours on hover, focus or swipe, the same rule as the images), so 24 cards
  add about 24 KB of HTML.
- **Stored as `preview_hashes`, by position, next to `preview_images`.** `alignHashes`
  (convex/lib/previews.ts) keeps each hash with its image URL on every `upsert`: a reorder, a
  removal, or a write that leaves the hashes out never mixes them up. "" means no hash yet.
- **Hashed in the browser.** The editor hashes each new file while it uploads (native decoding, so
  every format works). Convex can't decode images without native packages such as sharp, which
  has known loading problems there. Old skins are filled once by
  `scripts/backfill-preview-hashes.ts`, which downloads each image and hashes it in Playwright's
  Chromium. Downloading outside the page also covers the one host without CORS (s-ul.eu).
- **Vercel optimizer limits.** Hobby includes 5,000 transformations a month, and past that it
  answers 402. Each width of each image is one transformation, cached for 31 days
  (`minimumCacheTTL`, image URLs never change). 478 images at the 1–2 widths a page uses comes to
  about 1,000. WebP only, because AVIF would double the count. Only the four known image hosts are
  allowed (`src/lib/image-hosts.js`, shared with svelte.config.js), so nobody else can spend the
  quota. If the optimizer fails anyway, the carousel drops the `srcset` and loads the original.
- **Dev uses originals.** The dev server has no optimizer, so `srcset` is only set outside dev.
- **The full-screen viewer keeps the originals**, since that's where people look at details. Its
  thumbnail strip uses the 640 version, usually cached already from the cards.

## Rollout

1. Deploy Convex (the schema gets the optional `preview_hashes` field, plus
   `skins:setPreviewHashes`).
2. Run `bun scripts/backfill-preview-hashes.ts --prod` once. A second run only does what's left.

## Tests

- `thumbhash.test.ts`: the PNG encoder (signature, sub filter, RGB when opaque, IEND), the
  placeholder's size and shape, broken hashes.
- `thumbhash.svelte.test.ts` (browser): `hashImage` on PNG, WebP and JPEG, colors kept, non-images.
- `images.test.ts`: only known hosts over https go through the optimizer, and every width is listed.
- `convex/lib/previews.test.ts` and `convex/skins.test.ts`: hashes follow their image through
  reorders, removals and writes without hashes, and the backfill never lands on a removed image.
- `skin-images.test.ts` / `skin-fields.test.ts`: the editor keeps and sends hashes in image order.
- `image-carousel.svelte.test.ts`: the first slide has its placeholder on the first render, the
  others don't until they're wanted, and there's no `srcset` in dev.
