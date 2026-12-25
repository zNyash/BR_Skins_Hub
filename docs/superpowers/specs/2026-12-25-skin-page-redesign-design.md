# Skin page redesign: whole image, side panel, "More from these players"

Date: 2026-12-25. UI audit item 12 (and item 13, done in the same pass). Replaces the banner part of
`2026-12-17-skin-page-layout-design.md`; its author chips, viewer and download rules still hold.
Mockup: layout B, picked in the chat on 2026-12-25.

## Problem

The banner crops the first screenshot to 14–20 rem and puts the title, the authors and Download
on top of the picture, which the Design System says not to do. The grid below repeats the first
image, four images leave one alone on a second row, and the page ends at about 60% of the screen.
"Used by" is bare faces while the authors get named chips. 70 of the 170 skins have one image, so
their page is a banner and a stats box.

## Layout (from `lg`)

```
┌──────────── image 1, whole ───────────┐ ┌──── panel ─────────── [⋯] ┐
│                                        │ │ - _• sparxie               │
│              (16:9 mostly)             │ │ by (shwq)                  │
│                                        │ │ [⬇ Download .osk · 11.9 MB][🔗] │
│                                        │ │ Downloads 12 · Added …     │
│                                        │ │ [Extras · 4.2 MB]          │
└────────────────────────────────────────┘ │ Used by 3 players          │
                                           │ (● Hylu) (● NYASH) (● ocr) │
                                           └────────────────────────────┘
[ img 2 ] [ img 3 ] [ img 4 ] [ +2 ]          ← one row, the full width
More from these players
[ skin card ] [ skin card ] [ skin card ]
[ skin card ] [ skin card ] [ skin card ]
```

- Image column `minmax(0, 2fr)`, panel `minmax(18rem, 1fr)`, 16 px gap. The panel's top lines up
  with the image's.
- Phones and tablets (below `lg`): image, panel, gallery row, More from, one column.

### Main image

- `preview_images[bannerImage(...)]` (still the first image), shown whole (`object-contain`) at
  its own aspect ratio. No text and no fade over it.
- Its box takes the image's shape before it loads, read from its thumbhash
  (`thumbHashToApproximateAspectRatio`), so nothing jumps; 16:9 when there's no hash.
- Never taller than 16:9 for its width: a taller picture is centred on `bg-layer-1` inside a 16:9 box. Wider pictures keep their own shape.
- Clicking it opens the viewer at that image, as today.
- No images: the panel takes the whole width and no image box is drawn.

### Panel (`bg-layer-1`, 16 px padding)

Top to bottom:

1. Title (`text-page-title`) with the staff "…" menu (`ReportMenu`) at its right.
2. Author chips, restyled for a solid surface: linked ones on `bg-layer-2` (one up from the panel),
   unlinked ones outlined with `ring-1 ring-border`. No white tints or blur.
3. Download button (fills the row) and the copy link button.
4. Downloads and Added. Downloads is hidden at 0.
5. Extras button, as today.
6. "Used by N players": chips with a 20 px round avatar and the name, the same shape as a linked
   author chip, linking to the player. 12 shown, then a "+N more" chip; "Show less" beside the
   heading once opened. The extra chips pop in as the faces do today. None: "No players yet".

### Gallery row

- The images after the main one, in one row across the full page width: up to 4 columns from
  `lg`, 3 from `sm`, 2 on phones, always, so a skin with one or two extra images keeps tile-sized
  images (filling the row made a single image as wide as the page). 16:9 tiles, lazy, with placeholders, as today.
- When there are more than the columns, the last tile shows the next image dimmed under "+N"
  (the count of images not shown, itself included). Clicking it opens the viewer at that image.
- Closing the viewer focuses the tile of the image it ended on; for an image with no tile (past
  the "+N"), the "+N" tile; for the main image, the main image.
- One image: no row.

### More from these players

- The skins that this skin's players also have on their page, most shared players first, then
  most downloads, then name. This skin, deleted skins, hidden players and skins the player hid
  (`playerSkins.hidden`) don't count. Up to 6.
- Shown with the existing `SkinCard` in a grid: 3 columns from `lg`, 2 from `sm`, 1 on phones,
  with the `enter-rows` entrance.
- The heading is "More from these players". No section when nothing is left.
- Computed in `+page.server.ts` from the cached `skins.listWithPlayers` (the one `/skins` already
  uses) by a plain helper in `skin-page.ts`, so no new Convex query.

### Skin cards (item 13)

- The download count on `SkinCard` is hidden at 0, on every list.

## What goes away

- The banner's fade, its fixed height and the see-through author chips.
- The first image's tile in the grid.
- The round face pile (replaced by chips).

## Unchanged

Download counting (one `downloadButton` snippet for the page and the viewer), the download
sources menu, the extras link, `PageMeta` and the embed image, the image viewer itself.

## Edge cases

- Back/forward to another skin reuses the component: the viewer state, the expanded "Used by" and
  the image's failed-optimizer fallback reset per skin, as today.
- An image that fails to load keeps its placeholder.
- Long titles wrap in the panel (`text-balance`, `break-words`).
- A skin whose players use nothing else: no More from section.

## Tests

- `moreFromPlayers` helper: ranks by shared players, then downloads, then name; leaves out this
  skin, hidden relations and hidden players; caps at 6.
- Gallery: no tile for the main image; "+N" with the right count past the columns; clicking it
  opens the viewer at that image.
- "Used by" chips: 12 then "+N more"; all after clicking; back to 12 on "Show less".
- Skin card: no download count at 0.

Then a browser check at 1280 px and 375 px with a one-image skin, a five-image skin and a skin
with many players.
