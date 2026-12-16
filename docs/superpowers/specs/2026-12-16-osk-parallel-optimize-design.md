# Faster .osk optimizing

Date: 2026-12-16. Status: built while the user was away, who asked for it to be done start to finish.

## Goal

Optimizing a skin before upload (making missing SD images, recompressing every PNG with oxipng)
took about a minute for a big skin, because one worker did every image in turn on one core.
Use every core instead. The result must be the same bytes as before.

## Decisions

- **A pool of PNG workers, started by the optimizer worker.** `osk-optimize.worker.ts` still
  unzips, zips and reports progress. It starts one `png.worker.ts` per core (capped at 8, and at
  the number of PNGs) and hands each one the next job when it finishes one (`runPool`). A job is
  one image: `sd` (make the half-size SD from an HD PNG) or `shrink` (oxipng it). The PNG code
  for one job lives in `png-jobs.ts`.
- **No multithreaded oxipng.** jsquash's oxipng has a threaded build, but it needs
  `SharedArrayBuffer`, so the page must be cross-origin isolated (COOP/COEP headers). That would
  break the cross-origin images the dashboard shows (UploadThing, osu! avatars). One image per
  worker needs none of that, and a skin has hundreds of images, so it spreads well.
- **One queue, SD jobs first.** SDs read the untouched HD bytes, so they're queued before the
  shrink jobs. All results are applied after the pool. There's no wait between the two kinds:
  a worker that runs out of SD jobs picks up a shrink job. Biggest image first inside each kind,
  so a big background doesn't end up running alone at the end.
- **Same status lines.** "Making SD versions (n/total)" while SD jobs are left, then "Compressing
  images (n/total)". No dictionary changes.
- **Fallbacks.** A browser that can't start a worker from a worker gets one lane that runs the
  jobs inside the optimizer worker (the old speed). A PNG worker that fails to load turns its lane
  into the same thing. A failed job keeps the original image, as before.
- **Zip stays at level 9.** Measured: zipping a 20 MB WAV at level 9 takes about 0.5 s. The
  PNGs are where the time goes.

## Measurements

Headless Chromium on 8 cores, from the browser test and a skin made of 42 real screenshot PNGs
(1440×900 and similar), all HD without an SD:

| Skin                          | Before | After |
| ----------------------------- | ------ | ----- |
| 42 large PNGs (+42 SDs made)  | 36.2 s | 9.0 s |
| Synthetic test skin (76 PNGs) | 7.0 s  | 2.1 s |

Output size is the same byte for byte in both cases.

## Tests

- `osk-optimize.test.ts`: `poolSize` and `runPool` (order kept, never more than `lanes` at
  once, every lane used, no items).
- `osk-optimize.svelte.test.ts` (browser): runs `optimizeOsk` on a generated skin through the
  real workers. Checks that the missing SDs are added at half size, junk is dropped, no PNG grows,
  and other files are unchanged.
