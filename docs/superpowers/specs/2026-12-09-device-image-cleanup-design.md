# Device image cleanup + save progress

## Why

Every device image gets hand-edited before upload: white background removed, cropped to the
object. This moves that step into the dashboard so picking a product photo is enough. While
there, saving gets visible progress: today an upload shows only disabled buttons on the unsaved
bar, so it looks frozen (devices, skin images, and the `.osk` when its dropzone is scrolled away).

## Goals

- Picking a device image removes its white background and crops it with a margin, in the browser,
  before anything is uploaded. On by default; a toggle turns it off for the image at hand.
- The result is previewed on a checkerboard; nothing uploads until **Save changes** (today's flow).
- While saving, the unsaved bar shows what is happening, with a percentage when known. This applies
  to every dashboard editor (devices, skins, players).

## Non-goals

- Non-white backgrounds (AI background removal is another feature).
- Background removal on skin screenshots (the skin editor's image gallery); they still upload on
  Save, with progress in the bar. Also not on device images that are already uploaded: only newly
  picked files.
- Progress overlays on the fields themselves. The `.osk` dropzone keeps its existing status as is.

## Anti-goals

- An image uploading before Save.
- The processed image silently replacing the original with no way back (the toggle restores the
  original without reprocessing).

## Constraints

- Uploads go through UploadThing (`imageUploader`, 8MB per file), not Convex; only the URL is
  stored on the device. `device-draft.svelte.ts` uploads `draft.image.file` as-is, so the cleaned
  image just has to be a PNG `File` in the draft.
- Output is PNG, or lossy WebP only when the PNG is over 8MB (never JPEG: no alpha).
- Pixel logic lives in a plain `.ts` module with colocated tests (repo convention).

## Approaches (picked: status in the unsaved bar)

1. **Status in the unsaved bar (picked).** `send` reports `{label, percent}`; the bar shows it while
   saving. One implementation for all editors, and it's where the user is looking after clicking Save.
2. Per-field overlays (image preview, skin image grid, `.osk` dropzone). Hidden when the field is
   scrolled away, the same "frozen" feel; three implementations.
3. Both. Shows the same thing twice for little gain.

Background removal has one sensible way: the Canvas algorithm below, on the main thread at pick time.
A Worker (like the `.osk` optimizer) isn't worth it for a step that takes a fraction of a second.

## Design

### 1. Background removal module

`src/routes/(admin)/dashboard/devices/[id]/remove-background.ts`:

- `removeWhiteBackground(pixels: {data, width, height}, {tol = 12, pad = 25, edge = 3, keepLargest = true})`, pure,
  no canvas. Returns the crop rectangle and the RGBA data with the new alpha, or throws when no
  pixel is foreground ("the image looks all white").
  1. `darkness = 255 − min(R, G, B)`; a pixel is light if `darkness <= tol` or its alpha is 0.
  2. Background = light pixels 4-connected to the image border (BFS seeded from all four edges).
     Light areas inside the object stay opaque.
  3. With `keepLargest`, only the biggest 8-connected island of foreground is kept; the rest
     (a separate shadow under the product) becomes background.
  4. Edge cleanup (added after testing on real photos, where tolerance alone left a white fringe):
     edge pixels are a mix of object and white, `observed = f·object + (1 − f)·white`. For
     foreground pixels within `edge` px of the background, and background within 2px of the
     object, `f = darkness / reference`, where `reference` is the darkness of the nearest
     foreground pixel deeper than the band (255, i.e. black, when there is none within `edge + 2`
     px). Alpha becomes `f·255` and each channel `255 − (255 − c) / f`, which removes the white.
     Other background gets alpha 0, other foreground keeps its colour. Alpha never exceeds the
     input's, so transparent PNGs keep their soft edges.
  5. Bounding box of the kept foreground, grown by `pad` and clamped to the image.
- `cleanImageFile(file: File, options): Promise<File>`, the browser wrapper:
  `createImageBitmap` → `OffscreenCanvas` → `getImageData` → the pure function → crop → `convertToBlob({type: "image/png"})`
  → `File` named like the original with its extension swapped for `.png`.

Tests (server project, synthetic arrays): white-bordered object is cropped to bbox + pad; a white
detail inside the object stays opaque; an already-transparent PNG stays transparent and is cropped;
an all-white image throws; pad clamps at the edges; the edge ring gets partial alpha.

### 2. Image field (`image-field.svelte`)

- A **"Remove white background"** switch (`@brskins/ui/primitives/switch`), shown while a picked,
  not-yet-uploaded file is set. It defaults to on for each new file.
- The field keeps the **original** file in local `$state`. With the switch on, the draft holds the
  cleaned file; off swaps the draft back to the original with no reprocessing; on again reuses the
  cleaned file while the settings haven't changed.
- While processing: the preview shows "Removing background…" (dimmed, spinner). Picking another
  file meanwhile wins (the stale result is dropped).
- The pending-file preview sits on a **checkerboard** so transparency and halos are visible.
- An **"Adjust"** disclosure holds three sliders: tolerance 0–200 (default 12; high values remove a light shadow touching a dark device), margin 0–100px
  (default 25) and edge cleanup 0–6px (default 3), plus a **"Remove shadow"** switch (on;
  `keepLargest`). Changing them reprocesses the original (sliders after a 150ms debounce). They
  reset to the defaults for each new file.
- A cleaned PNG over 8MB is re-encoded as **lossy WebP** (keeps alpha), stepping quality down
  (0.9, 0.8, … 0.5) until it fits; the file is then named `.webp`. Only if it still doesn't fit
  does it count as a failure.
- On failure (all white, decode error, too big even as WebP): a toast explaining it, the switch
  turns off, and the original is kept.
- A caption under the switch: works for white or near-white product photos; white parts touching the
  background get removed too, so check the preview.

### 3. Save progress (all editors)

- `DraftOptions.send(draft, base, report)`: `report(status: SaveStatus | null)` where
  `SaveStatus = {label: string; percent: number | null}` (same shape as `OskStatus`; one type reused).
- `createDraft` exposes the current status; `unsaved` reads it from the registered editor.
- `unsaved-bar.svelte`: while saving, the text becomes the status label (with `…`, "Saving…" when
  nothing is reported) and, when `percent` is known, the number and a `Progress` bar. The spinner
  sits on the Save button, which reads "Saving" (like the create and delete dialogs), so every
  editor shows it in the same place. The buttons stay disabled as today.
- Reports:
  - Devices: "Uploading image" with UploadThing's `onUploadProgress` percent → "Saving".
  - Skins: every `.osk` status forwarded as is (the dropzone keeps showing it too) → "Uploading
    images" with percent → "Saving".
  - Players: nothing reported, so "Saving…".

## Left to the builder

- Exact markup and styling of the checkerboard, spinner, and the bar's progress row, within the
  Design System tokens and the 4px grid.
- How the switch, caption and "Adjust" disclosure are laid out inside the field.
- Wiring of `onUploadProgress` (per `createUploadThing` instance; it already exists in each draft).

## Testing checklist (manual)

1. RGB keyboard on white: cropped close with margin, corners alpha 0, no white halo on the checkerboard.
2. Object with a white detail in the middle: detail stays opaque.
3. Already-transparent PNG: stays transparent, gets cropped.
4. All-white image: toast, original kept, switch off.
5. Saved file is `image/png` with alpha (download, open in GIMP or Krita).
6. Saving a device, a skin with `.osk` + images, and a player: the bar shows the steps and percentages.
