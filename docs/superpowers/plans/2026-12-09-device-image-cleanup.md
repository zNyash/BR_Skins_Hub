# Device Image Cleanup + Save Progress Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Picking a device image removes its white background and crops it in the browser (on by default, previewed on a checkerboard, uploaded only on Save), and the unsaved bar shows save progress in every dashboard editor.

**Architecture:** A pure pixel function (`removeWhiteBackground`) plus a thin canvas wrapper (`cleanImageFile`) turn a picked `File` into a cropped PNG (or lossy WebP if the PNG is over 8MB). `image-field.svelte` keeps the original and the cleaned file and puts one of them in the draft. `createDraft`'s `send` gets a `report(status)` callback; the status flows through `unsaved` into `unsaved-bar.svelte`.

**Tech Stack:** SvelteKit, Svelte 5 runes, OffscreenCanvas, UploadThing (`@uploadthing/svelte`), shadcn-svelte primitives in `@brskins/ui`, Vitest (server + browser projects), Bun.

**Spec:** `docs/superpowers/specs/2026-12-09-device-image-cleanup-design.md`

## Global Constraints

- Defaults: `tol = 12`, `pad = 25`, `smooth = 40`. Sliders: tolerance 0–60, margin 0–100px, 150ms debounce.
- Upload limit: 8MB (`8 * 1024 * 1024` bytes), from `imageUploader` in `src/lib/server/uploadthing.ts`.
- Output PNG; over 8MB → lossy WebP at quality 0.9, 0.8, 0.7, 0.6, 0.5 (first that fits). Never JPEG.
- Nothing uploads before **Save changes**.
- Status shape `{ label: string; percent: number | null }` (same as `OskStatus` in `src/lib/osk/drive-upload.ts`).
- Labels exactly: "Removing background", "Uploading image", "Uploading images", "Saving" (the bar appends `…`).
- Spinner: `<Icon name="loader-circle" class="animate-spin" />` (as in `dialogs/delete-dialog.svelte`).
- UI follows the Design System tokens and the 4px spacing grid; runes only.
- Work on branch `feat/device-image-cleanup` in the main checkout. Commits `type(scope): summary`, no Co-Authored-By trailer. Never `--no-verify`.
- Run tests with `bunx vitest run <file>`; before each commit the hook runs `bun fmt --staged`, `bun lint`, `bun check`.

## Review Focus

1. **Reset from the unsaved bar while a cleaned file is pending:** the field must drop its stored original/cleaned files (and revoke their blob URLs) and hide the switch, not re-insert the old file. Covered in Task 3, step 4 (manual check).
2. **Picking a second file while the first is still processing:** the new file interrupts: processing restarts on it and the first file's result is thrown away. Task 3 uses a run counter; manual check in step 4.
3. **A save that fails mid-upload:** all or nothing. No PATCH is sent, the device keeps its saved image, the draft keeps the pending file, the bar's status clears and the bar returns to "Careful…" (a toast says why). Test in Task 4.
4. **PNG that is transparent with non-white RGB in transparent pixels** (e.g. transparent black): those pixels must count as background. Test in Task 1.
5. **Blob URL leaks:** whichever of original/cleaned is _not_ in the draft must be revoked when replaced, reset, or the field unmounts (the draft's `release` only revokes what's in the draft). Task 3.

---

### Task 1: Pure background removal

**Files:**

- Create: `src/routes/(admin)/dashboard/devices/[id]/remove-background.ts`
- Test: `src/routes/(admin)/dashboard/devices/[id]/remove-background.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
  export type CleanOptions = { tol?: number; pad?: number; smooth?: number };
  export type Crop = { x: number; y: number; width: number; height: number };
  export const DEFAULT_TOL = 12,
  	DEFAULT_PAD = 25,
  	DEFAULT_SMOOTH = 40;
  /** Returns a new RGBA buffer (same size as the input) with the new alpha, and the crop to apply. Throws Error("The image looks all white") when nothing is foreground. */
  export function removeWhiteBackground(
  	pixels: Pixels,
  	options?: CleanOptions
  ): { data: Uint8ClampedArray; crop: Crop };
  ```

- [ ] **Step 0: Branch and commit the spec**

```bash
git switch -c feat/device-image-cleanup
git add docs/superpowers/specs/2026-12-09-device-image-cleanup-design.md docs/superpowers/plans/2026-12-09-device-image-cleanup.md
git commit -m "docs(devices): spec and plan for image cleanup + save progress"
```

- [ ] **Step 1: Write the failing tests**

Use a helper `image(w, h, paint: (x, y) => [r, g, b, a])` building a `Pixels`, and `alpha(result, x, y)`.

```ts
it("crops a dark square on white to its box plus the margin", () => {
	// 100×100 white, black square x 40..59, y 30..49
	const { crop } = removeWhiteBackground(px, { pad: 5 });
	expect(crop).toEqual({ x: 35, y: 25, width: 30, height: 30 });
});
it("makes background far from the object fully transparent", () => {
	expect(alpha(result, 0, 0)).toBe(0);
});
it("keeps the object opaque", () => expect(alpha(result, 50, 40)).toBe(255));
it("keeps a white detail inside the object opaque", () => {
	// black ring x 20..79 (8px thick) with pure white inside
	expect(alpha(result, 50, 50)).toBe(255);
});
it("gives the near-white edge ring partial alpha from its darkness", () => {
	// pixel 1px left of the object with RGB (250,250,250): darkness 5 ≤ tol → background, within 2px
	expect(alpha(result, 39, 40)).toBe(Math.floor((5 * 255) / 40)); // 31
});
it("treats transparent pixels as background whatever their colour", () => {
	// transparent black border 10px wide, red object in the middle, rest transparent black
	expect(alpha(result, 0, 0)).toBe(0);
	expect(result.crop.width).toBeLessThan(100);
});
it("clamps the margin at the image edges", () => {
	// object touching the top-left corner, pad 25 → crop starts at 0,0
	expect(crop.x).toBe(0);
	expect(crop.y).toBe(0);
});
it("counts a saturated colour as object (uses min channel, not average)", () => {
	// pure red (255,0,0) square: darkness 255
	expect(alpha(result, 50, 40)).toBe(255);
});
it("throws on an all-white image", () => {
	expect(() => removeWhiteBackground(white)).toThrow("The image looks all white");
});
it("does not modify the input buffer", () => {
	/* compare a copy taken before the call */
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `bunx vitest run "src/routes/(admin)/dashboard/devices/[id]/remove-background.test.ts"`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `removeWhiteBackground`**

Follow the spec's algorithm (and the reference in the user's brief): `darkness = 255 − min(R,G,B)`; light = `darkness <= tol || a === 0`; BFS with an `Int32Array` queue seeded from all light border pixels, 4-neighbourhood; object mask = not background; `near` = object dilated twice (4-neighbourhood); alpha = 255 for object, `min(255, floor(darkness * 255 / smooth))` for background ∩ near, else 0; bbox of object grown by `pad`, clamped to `[0, w) × [0, h)`. Work on `data.slice()` so the input stays untouched.

- [ ] **Step 4: Run to verify they pass**

Same command. Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/routes/(admin)/dashboard/devices/[id]/remove-background.ts" "src/routes/(admin)/dashboard/devices/[id]/remove-background.test.ts"
git commit -m "feat(devices): remove white background and crop, pure pixel step"
```

---

### Task 2: Encoding under the limit + file wrapper

**Files:**

- Modify: `src/routes/(admin)/dashboard/devices/[id]/remove-background.ts`
- Test: `src/routes/(admin)/dashboard/devices/[id]/remove-background.test.ts`

**Interfaces:**

- Consumes: `removeWhiteBackground`, `CleanOptions` (Task 1).
- Produces:

  ```ts
  export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  export type Encode = (type: "image/png" | "image/webp", quality?: number) => Promise<Blob>;
  /** PNG if it fits, else lossy WebP at 0.9…0.5. Throws Error("The cleaned image is over 8MB even compressed") if none fits. */
  export function encodeWithinLimit(encode: Encode, maxBytes?: number): Promise<Blob>;
  /** "mouse.jpg" + "png" → "mouse.png"; "mouse" → "mouse.png". */
  export function withExtension(name: string, ext: string): string;
  /** Browser only: decode → removeWhiteBackground → crop → encodeWithinLimit → File named with the matching extension. */
  export function cleanImageFile(file: File, options?: CleanOptions): Promise<File>;
  ```

- [ ] **Step 1: Write the failing tests** (server project; `encode` is a fake)

```ts
const blob = (bytes: number) => new Blob([new Uint8Array(bytes)]);
it("keeps the PNG when it fits", async () => {
	const encode = vi.fn(async () => blob(10));
	await encodeWithinLimit(encode, 100);
	expect(encode).toHaveBeenCalledTimes(1);
	expect(encode).toHaveBeenCalledWith("image/png", undefined);
});
it("steps WebP quality down until it fits", async () => {
	const sizes: Record<string, number> = { png: 500, "0.9": 300, "0.8": 150, "0.7": 90 };
	const encode = vi.fn(async (type, q) => blob(sizes[type === "image/png" ? "png" : String(q)]));
	const out = await encodeWithinLimit(encode, 100);
	expect(out.size).toBe(90);
	expect(encode.mock.calls.map((c) => c[1])).toEqual([undefined, 0.9, 0.8, 0.7]);
});
it("throws when even quality 0.5 is too big", async () => {
	await expect(encodeWithinLimit(async () => blob(500), 100)).rejects.toThrow(
		"The cleaned image is over 8MB even compressed"
	);
});
it("swaps or adds the extension", () => {
	expect(withExtension("mouse.jpg", "png")).toBe("mouse.png");
	expect(withExtension("my.mouse.JPEG", "webp")).toBe("my.mouse.webp");
	expect(withExtension("mouse", "png")).toBe("mouse.png");
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `bunx vitest run "src/routes/(admin)/dashboard/devices/[id]/remove-background.test.ts"`
Expected: the new tests FAIL (not exported).

- [ ] **Step 3: Implement the three functions**

`cleanImageFile`: `createImageBitmap(file)` → `OffscreenCanvas` → `getImageData` → `removeWhiteBackground` → `putImageData` the result onto a crop-sized `OffscreenCanvas` at `(-crop.x, -crop.y)` → `encodeWithinLimit((type, quality) => out.convertToBlob({ type, quality }))` → `new File([blob], withExtension(file.name, blob.type === "image/webp" ? "webp" : "png"), { type: blob.type })`. Close the bitmap. Not unit-tested (canvas); covered manually in Task 3.

- [ ] **Step 4: Run to verify they pass**

Same command. Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git commit -am "feat(devices): encode the cleaned image under the upload limit"
```

---

### Task 3: Image field: switch, checkerboard, Adjust

**Files:**

- Create (generated): `packages/ui/src/primitives/slider/*` via shadcn
- Modify: `src/routes/(admin)/dashboard/devices/[id]/image-field.svelte`

**Interfaces:**

- Consumes: `cleanImageFile`, `DEFAULT_TOL`, `DEFAULT_PAD` (Tasks 1–2); `ImageItem` from `../../skin-images`; `Switch` from `@brskins/ui/primitives/switch`; `toast` from `svelte-sonner`.
- Produces: nothing new for other tasks; `image` stays the same bindable `ImageItem | null`.

- [ ] **Step 1: Add the slider primitive**

Run from `packages/ui`: `bunx shadcn-svelte@latest add slider`. Restyle its class strings to the Design System tokens only (as with the other primitives). Expected: `@brskins/ui/primitives/slider` importable.

- [ ] **Step 2: Implement the field behaviour**

Local state: `original: File | null`, `cleaned: { file: File; preview: string; tol: number; pad: number } | null`, `removeBg = true`, `tol = DEFAULT_TOL`, `pad = DEFAULT_PAD`, `processing = false`, `run = 0` (counter; a result is applied only if its run number is still the latest).

- `setFile(file)`: revoke any previous previews, store `original`, reset `tol`/`pad` to defaults and `removeBg = true`, put the original in `image` right away, then start cleaning.
- Cleaning: `processing = true`, `cleanImageFile(original, { tol, pad })`; on success (and still latest run, and `removeBg` still on) set `cleaned` and `image = { id: preview, kind: "file", file, preview }`. On error: `toast.error(message)` (the messages from Tasks 1–2; decode errors → "Couldn't read that image"), `removeBg = false`, keep the original in `image`.
- Switch off: `image` ← original (new preview URL only if none exists for it; keep one preview per file). Switch on: reuse `cleaned` if its `tol`/`pad` match, else clean again.
- Slider change: debounce 150ms, then clean again from `original`.
- If `image` stops being one of the two files this field holds (Reset in the unsaved bar, Remove, save turned it into a `url`), drop `original`/`cleaned` and revoke the preview that isn't in `image` (the draft's `release` handles the one that is). Also revoke on unmount.

- [ ] **Step 3: Implement the markup**

- When `original` is set: a `Switch` labelled **"Remove white background"** with the caption "Works on white or near-white product photos. White parts touching the background get removed too, so check the preview."
- Under it, an **"Adjust"** disclosure (closed by default) with two sliders: "Tolerance" 0–60 step 1 and "Margin" 0–100 step 1, showing the value (`{tol}`, `{pad}px`), disabled while the switch is off.
- Pending-file preview tile: checkerboard background (CSS `conic-gradient`, two layer tokens, 16px squares) instead of `bg-layer-2`. While `processing`: dim the image and overlay the spinner with "Removing background…".
- Uploaded (`url`) image: unchanged.

- [ ] **Step 4: Verify in the browser**

With the user's dev server (don't start a second one) open `/dashboard/devices/<id>` and check: (1) a product photo on white is cropped with margin, corners transparent on the checkerboard, no white halo; (2) switch off → original instantly, on → cleaned without the spinner; (3) sliders reprocess after a short pause; (4) an all-white image → toast, switch off, original kept; (5) pick a second file while the first is processing → only the second shows; (6) click **Reset** in the unsaved bar → switch and Adjust disappear, preview is the saved image; (7) the unsaved bar appears after picking and nothing uploads until Save. Run `bun check` and `bun lint`: no errors.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/primitives/slider "src/routes/(admin)/dashboard/devices/[id]/image-field.svelte"
git commit -m "feat(devices): clean up picked images before upload"
```

---

### Task 4: Save status through the draft and the unsaved bar

**Files:**

- Modify: `src/routes/(admin)/dashboard/draft.svelte.ts`
- Modify: `src/routes/(admin)/dashboard/unsaved.svelte.ts`
- Modify: `src/routes/(admin)/dashboard/components/unsaved-bar.svelte`
- Modify: `src/routes/(admin)/dashboard/__tests__/unsaved-harness.svelte` (accept an optional `status` prop, pass `status: () => status` to `registerEditor`)
- Test: `src/routes/(admin)/dashboard/draft.svelte.test.ts`, `src/routes/(admin)/dashboard/unsaved.svelte.test.ts`

**Interfaces:**

- Produces:

  ```ts
  // draft.svelte.ts
  export type SaveStatus = OskStatus; // { label: string; percent: number | null }
  export type Report = (status: SaveStatus | null) => void;
  // DraftOptions.send becomes: (draft: T, base: T, report: Report) => Promise<void>
  // createDraft(...) also returns: status: () => SaveStatus | null  (null whenever not inside send)
  // unsaved.svelte.ts: Editor gains optional `status?: () => SaveStatus | null`; `unsaved.status` getter returns editor?.status?.() ?? null
  ```

- [ ] **Step 1: Write the failing tests**

In `draft.svelte.test.ts`:

```ts
it("exposes what send reports, and clears it when send ends", async () => {
	let seen: unknown;
	const { draft } = setup({
		send: async (_d, _b, report) => {
			report({ label: "Uploading image", percent: 40 });
			seen = draft.status();
		}
	});
	draft.draft.name = "b";
	await draft.save();
	expect(seen).toEqual({ label: "Uploading image", percent: 40 });
	expect(draft.status()).toBeNull();
});
it("clears the status when send fails", async () => {
	const { draft } = setup({
		send: async (_d, _b, report) => {
			report({ label: "Uploading image", percent: 10 });
			throw new Error("Image upload failed");
		}
	});
	draft.draft.name = "b";
	await draft.save();
	expect(draft.status()).toBeNull();
});
```

In `unsaved.svelte.test.ts` (browser project):

```ts
it("shows the reported label and percent while saving", async () => {
	let finish!: () => void;
	render(Harness, {
		save: () => new Promise<void>((r) => (finish = r)),
		status: { label: "Uploading image", percent: 63 }
	});
	const saving = unsaved.save();
	await expect.element(page.getByText("Uploading image…")).toBeVisible();
	await expect.element(page.getByText("63%")).toBeVisible();
	finish();
	await saving;
});
it("says Saving… when nothing is reported", async () => {
	let finish!: () => void;
	render(Harness, { save: () => new Promise<void>((r) => (finish = r)) });
	const saving = unsaved.save();
	await expect.element(page.getByText("Saving…")).toBeVisible();
	finish();
	await saving;
	await expect.element(page.getByText("Careful — you have unsaved changes!")).toBeVisible();
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `bunx vitest run "src/routes/(admin)/dashboard/draft.svelte.test.ts" "src/routes/(admin)/dashboard/unsaved.svelte.test.ts"`
Expected: new tests FAIL.

- [ ] **Step 3: Implement**

- `createDraft`: `let status = $state<SaveStatus | null>(null)`; `save()` passes `(s) => (status = s)` as `report`, and sets `status = null` in a `finally` around `send`.
- `unsaved`: add the `status` getter.
- `unsaved-bar.svelte`: while `unsaved.saving`, replace the "Careful…" paragraph with a row: the spinner when `percent` is null (or no status), the label + `…` (`"Saving…"` when no status), and when `percent` is a number, `{percent}%` (tabular-nums, muted) and a `Progress` (`@brskins/ui/primitives/progress`, as in `components/osk-dropzone.svelte`). Keep `role="status"`.

- [ ] **Step 4: Run to verify they pass**

Same command. Expected: all PASS. Also `bun check`: the existing `send` callers still type-check (the extra parameter is optional to use).

- [ ] **Step 5: Commit**

```bash
git commit -am "feat(dashboard): show save progress in the unsaved bar"
```

---

### Task 5: Report progress from the device and skin editors

**Files:**

- Modify: `src/routes/(admin)/dashboard/devices/[id]/device-draft.svelte.ts`
- Modify: `src/routes/(admin)/dashboard/skins/[id]/skin-draft.svelte.ts`

**Interfaces:**

- Consumes: `Report`, `createDraft(...).status` (Task 4); `createUploadThing(..., { onUploadProgress: (p: number) => void })`.
- Produces: `createSkinDraft(...)` and `createDeviceDraft(...)` return objects that include `status` (the skin one wraps `createDraft`, so it must forward `status: editor.status`).

- [ ] **Step 1: Device draft**

`send: async (draft, _base, report)`: before `startUpload`, `report({ label: "Uploading image", percent: 0 })`; UploadThing progress updates the percent. Because `onUploadProgress` is fixed when `createUploadThing` is called, keep a `let onProgress: ((p: number) => void) | null` that `send` sets for the duration of the upload, and pass `onUploadProgress: (p) => onProgress?.(p)`. Then `report({ label: "Saving", percent: null })` before the PATCH.

- [ ] **Step 2: Skin draft**

`uploadPendingOsk`'s `onStatus` also calls `report(status)` (keep `oskStatus` for the dropzone). Images: `report({ label: "Uploading images", percent: 0 })` + the same `onProgress` pattern. Then `report({ label: "Saving", percent: null })`. Add `status: editor.status` to the returned object. Players: no change (bar shows "Saving…").

- [ ] **Step 3: Verify**

Run: `bun check` and `bunx vitest run "src/routes/(admin)/dashboard"`. Expected: no errors, all PASS.
In the user's dev server: save a device with a new image, a skin with a new `.osk` and images, and a player; the bar shows each step with a spinner or percent and goes back to normal afterwards. Download the saved device image and confirm it's `image/png` with alpha (or `.webp` for an oversize one).

- [ ] **Step 4: Commit**

```bash
git commit -am "feat(dashboard): report upload progress from the device and skin editors"
```
