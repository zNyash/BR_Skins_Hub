Banner and face pile replaced by `2026-12-25-skin-page-redesign-design.md`.

# Skin page layout: banner, screenshot grid, face pile

Date: 2026-12-17. Mock: https://claude.ai/artifact/EFZr2RMKotHDfCMGvjrboL (tab "D · Banner + grid").

## Problem

`/skins/[skinId]` puts the image carousel beside an 18rem panel that lists every player as a full row. With more than a few players the panel grows far taller than the carousel and leaves an empty gap under it. The carousel's dots also don't say what the other images show.

## Layout

```
┌──────────────────────── banner (first image) ─────────────── [staff] ┐
│                                                                       │
│  vv_idke_trail                                                        │
│  by (G [Garin]) (A Aristia) (Various)        [⬇ Download .osk · 18.9 MB][🔗] │
└───────────────────────────────────────────────────────────────────────┘
┌──── screenshots (3 columns) ─────────────┐ ┌── panel (18rem) ────────┐
│ [img] [img] [img]                        │ │ Downloads   267         │
│ [img] [img] [img]                        │ │ Added       9 months ago│
│                                          │ │ [Extras · 4.2 MB]       │
│                                          │ │ Used by 11 players      │
│                                          │ │ ● ● ● ● ● ●             │
│                                          │ │ ● ● ● ● ● +N            │
└──────────────────────────────────────────┘ └─────────────────────────┘
```

Phones (below `lg`): banner, then the panel, then the grid in 2 columns.

### Banner

- Image: the skin's first image (`preview_images[0]`), cropped to fill, with its `preview_hashes[0]` placeholder and `optimizedSrcset`. Once the "Labels on skin images" roadmap card ships, this becomes the song selection image, falling back to the first one. Pick it in one place (a small helper) so that change is one line.
- Height: `clamp(14rem, 30vw, 20rem)`. A dark fade (`--crust` toward the bottom) keeps the text readable.
- Bottom row: name (`text-page-title`), author chips, then the download button and the copy link button. They wrap under the name on narrow widths.
- Clicking the image (not the text or buttons) opens the viewer at index 0.
- The staff menu moves to the banner's top-right corner.

### Author chips

Built from `author_parts`. Each part with text becomes a chip; the separator text between names (", ", " & ") is dropped.

- Linked (`osu_id`): a filled pill (`bg-white/10`, blurred backdrop) with a 20px round avatar and the name, linking to the player's page. Height 24px, 4px gap, 8px padding on the text side, 2px on the avatar side.
- Unlinked: the same shape, outlined (1px inset ring at `white/16`), muted text, no avatar.
- Chips sit 4px apart, after a muted "by".

### Screenshot grid

- Every image, the banner's included, in a grid: 3 columns from `lg`, 2 below. Each tile is 16:9 with its placeholder and `optimizedSrcset`, lazy loaded.
- Clicking a tile opens `ImageViewer` at that index. Closing it focuses the tile at the index the viewer ended on (replaces `carousel.show(i)`).
- A skin with one image shows no grid; the banner opens the viewer.
- No "show more": skins have about 4 to 11 images.

### Panel

- Downloads and Added, as today.
- Extras button, as today.
- "Used by N players": round avatars (36px, 4px apart), 12 shown, then a "+N" circle. Clicking "+N" adds the rest as more faces, which pop in one after another (skipped under reduced motion), and a "Show less" link appears beside the heading. Each face links to the player's page and shows the name on hover (`title` plus an `aria-label`). No players: today's "No players yet" line.

## What goes away

- `ImageCarousel` on this page, with its dots and arrows. Skin cards keep the carousel.
- The full player rows (`ListRow`) in the panel.

## Unchanged

Download counting (the shared `downloadButton` snippet used by the page and the viewer), the extras link, the download sources menu, `PageMeta` and the embed image, the `+page.server.ts` load.

## Edge cases

- No author: no "by" row.
- An image that fails to load keeps its placeholder; the banner falls back to the page's `bg-layer-1`.
- Back/forward to another skin reuses the component: the viewer state and the expanded face pile reset per skin, like `viewerOpen` does today.

## Tests

- Author chips: linked parts render as links with an avatar, plain parts as chips, separators dropped (component test).
- Face pile: 12 faces plus "+N" for 20 players, all 20 after clicking it, back to 12 after "Show less"; no "+N" at 12 or fewer.
- Grid: one tile per image, clicking a tile opens the viewer at that index; no grid for a one-image skin.

Then a browser check at desktop and phone widths, with a skin that has many players and one with linked authors.
