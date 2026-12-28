# Device dialog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the device cards' "…" with a dialog opened from the device's name or thumbnail.

**Architecture:** `Card` (packages/ui) gets an optional `onOpen`; when set, its thumbnail and title are buttons, and the thumbnail's hover photo goes away. `FadeText` gets an `onclick` mode so a cut-off title is one button that still shows the full name on hover. A new app component `device-dialog.svelte` shows the device and holds Report and View on dashboard. Dates come from `players.byOsuId`.

**Tech Stack:** Svelte 5 runes, Convex, shadcn-svelte Dialog, vitest (server + Playwright client).

**Spec:** `docs/superpowers/specs/2026-12-28-device-dialog-design.md`

## Global Constraints

- Every string goes through the dictionaries in `src/lib/i18n/dict/{en,pt}` (both languages).
- Tokens only: dialog `bg-layer-1`, photo well `bg-layer-2`, chips like the existing color chips in the card editor.
- Only `packages/ui` changes may not import from the app.
- The "…" on the profile banner and skin page stay.

## Review Focus

- A brand-new device: `updated_at` equals its creation time, so only "Added" shows (Task 1 test).
- A device with one color or none: no Colors row (Task 3 test).
- A signed-out visitor: "Sign in to report" instead of Report, no dashboard link (Task 3 test).
- A title that isn't cut off: still a button that opens the dialog, no popover (Task 2 test).
- Closing the dialog returns focus to the button that opened it (Task 3 test).

---

### Task 1: Device dates on the profile data

**Files:**

- Modify: `convex/players.ts` (devices map near line 205), `src/lib/setup/setup.ts` (`LinkedDevice`)
- Test: `src/lib/setup/setup.test.ts`

**Interfaces:**

- Produces: `LinkedDevice` gains `added_at: number; updated_at?: number`. `deviceDates(device: Pick<LinkedDevice, "added_at" | "updated_at">): { added: number; updated?: number }` in `src/lib/setup/setup.ts`.

- [ ] **Step 1: Write the failing test** `deviceDates` in `setup.test.ts`:
  - `deviceDates({ added_at: 1000 })` → `{ added: 1000 }`
  - `deviceDates({ added_at: 1000, updated_at: 1000 + 30_000 })` → `{ added: 1000 }` (saved in the same minute it was made)
  - `deviceDates({ added_at: 1000, updated_at: 1000 + 61_000 })` → `{ added: 1000, updated: 62_000 }`
- [ ] **Step 2:** `bunx vitest run src/lib/setup/setup.test.ts -t deviceDates` → FAIL (not exported).
- [ ] **Step 3:** Implement `deviceDates` (shows Updated only when more than 60 000 ms after added). In `convex/players.ts` add `added_at: device._creationTime, updated_at: device.updated_at` to the map entry and its type.
- [ ] **Step 4:** Same command → PASS. `bun check` → 0 errors.
- [ ] **Step 5:** Commit `feat(setup): device dates reach the profile`.

### Task 2: Clickable Card title and thumbnail

**Files:**

- Modify: `packages/ui/src/components/fade-text/fade-text.svelte`, `packages/ui/src/components/card/card.svelte`
- Test: `packages/ui/src/components/card/card.svelte.test.ts` (new, with a small harness if needed)

**Interfaces:**

- Produces: `FadeText` prop `onclick?: (event: MouseEvent) => void`. With it, the outer element is a `<button type="button">` (always, cut off or not), the popover shows on hover only (`pin={false}`), and clicking calls `onclick`. Without it, behavior is unchanged.
- Produces: `Card` props `onOpen?: () => void` and `openLabel?: (title: string) => string` (default `` `${title} details` ``). With `onOpen`: thumbnail is a button with `aria-label={openLabel(title)}` and no hover popover; the title's `FadeText` gets `onclick={onOpen}`, hover underline + `cursor-pointer`. Without `onOpen`: thumbnail is a plain `<img>`, title as today.

- [ ] **Step 1: Write the failing tests** in `card.svelte.test.ts`:
  - "opens from the title": render Card with `title="Wacom CTL-472"` and an `onOpen` spy; click `getByRole("button", { name: "Wacom CTL-472" })` → spy called once.
  - "opens from the thumbnail": with `image`, click `getByRole("button", { name: "Wacom CTL-472 details" })` → spy called once.
  - "is plain without onOpen": no `button` roles in the header.
- [ ] **Step 2:** `bunx vitest run packages/ui/src/components/card` → FAIL.
- [ ] **Step 3:** Implement both props as above.
- [ ] **Step 4:** Same command → PASS; `bun lint && bun check` clean.
- [ ] **Step 5:** Commit `feat(ui): card title and photo can open something`.

### Task 3: The device dialog, wired into the Setup tab

**Files:**

- Create: `src/lib/components/device-dialog.svelte`, `src/lib/components/device-dialog.svelte.test.ts`
- Modify: `src/routes/(public)/player/[osuId]/components/setup-card.svelte`, `setup-panel.svelte`, dictionaries (`public.setup.device.*`: `colors`, `added`, `updated`, `report`, `sign_in_to_report`, `details`)

**Interfaces:**

- Consumes: `LinkedDevice`, `deviceDates` (Task 1); `Card` `onOpen` / `openLabel` (Task 2); `ReportDialog`; `formatDay`, `timeAgo` from `@brskins/ui/dates`.
- Produces: `<DeviceDialog bind:open device={LinkedDevice} kind={string} color={string | undefined} dashboardHref={string | undefined} signedIn={boolean} />`. `SetupCard` loses `menu` and gains `onOpen?: () => void`.

- [ ] **Step 1: Write the failing tests** in `device-dialog.svelte.test.ts`:
  - Shows the name as the dialog title, the kind, an `img`, and "Added" with the formatted day.
  - Colors: with 3 colors and `color="White"`, "White" is pressed (`aria-pressed="true"`); clicking "Black" changes the `img` src to Black's photo. With 1 color: no "Colors" text.
  - `signedIn={false}`: link "Sign in to report" present, no Report button, no "View on dashboard".
  - `signedIn` + `dashboardHref`: both Report and "View on dashboard" present; clicking Report shows the report dialog (`getByRole("dialog", { name: /Report/ })`).
  - Focus: open from a button, press Escape → that button has focus.
- [ ] **Step 2:** `bunx vitest run src/lib/components/device-dialog.svelte.test.ts` → FAIL.
- [ ] **Step 3:** Build `device-dialog.svelte` per the spec's sketch (Dialog `sm:max-w-sm bg-layer-1`; photo `aspect-square w-full object-contain bg-layer-2 rounded-md`; color chips are toggle buttons; sign-in link uses the same URL as `user-icon.svelte`, `/auth/login` with the current page as return). In `setup-panel.svelte`, drop `deviceMenu` and `ReportMenu`; per card keep `let openCard = $state<CardId | null>(null)`, pass `onOpen` only when `player.devices[id]` exists and not editing, and render one `DeviceDialog` for `openCard`. `linkedDevice` no longer needs `user`.
- [ ] **Step 4:** Same command → PASS. Then `bun run test`: only the known `screenshot-grid` failure is allowed. `bun lint && bun check` clean.
- [ ] **Step 5:** Check in the browser at 1024 px and 375 px: long LoL name + Main input on the mouse card, dialog open, Tab/Enter/Escape. Note dialog open time (Performance panel) before/after: it should mount only when opened.
- [ ] **Step 6:** Commit `feat(setup): device dialog replaces the card's "…"`.
