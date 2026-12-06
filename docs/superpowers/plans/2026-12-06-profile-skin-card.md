# Profile Skin Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A separate profile skin card (layout D, inverse mod tags) with per-player Main / Hidden / mod tags set from a "⋯" popover in Edit mode, plus a profile views line.

**Architecture:** Two optional fields on `playerSkins` (`main`, `mods`); `players.get` returns them plus the other players per skin; a new owner-or-admin `players.updateSkin` mutation behind `PATCH /api/players/[id]/skins/[skinId]`. Pure logic (mod ordering, the write patch, other-player lists, card captions) lives in tested `.ts` modules; the card and the popover are thin Svelte components.

**Tech Stack:** SvelteKit 2, Svelte 5 runes, Convex, valibot, Tailwind v4, shadcn-svelte (bits-ui), Vitest (server + Playwright client projects), Bun.

**Spec:** `docs/superpowers/specs/2026-12-06-profile-skin-card-design.md`

## Global Constraints

- Branch `exp/ui-critique`, **no commits** (the user commits later); commit steps below are replaced by "run the checks".
- Checks: `bun fmt`, `bun lint`, `bun check`, `bun run test`. Never `--no-verify`.
- Mod list, in this order everywhere: `NM EZ HD HR DT HT FL`.
- Mod tag look: background `var(--text)`, text `var(--surface)`, 11px mono bold, `rounded-sm`, `box-shadow: 0 0 0 1px oklch(0 0 0 / 0.5), 0 1px 3px oklch(0 0 0 / 0.6)`.
- Main badge: existing accent `Badge`, `h-5 rounded-sm`, star icon + "Main".
- Profile views copy: "1,234 profile views" (`toLocaleString("en-US")`), hidden when 0/missing.
- The browser never talks to Convex; API routes: `requireUser` → owner-or-admin → `parseBody` → `mutateAsServer` → 204, session ids spread last.
- 4px spacing grid; Design System tokens; Svelte 5 runes only.

## Review Focus

1. Admin in Edit mode on someone else's profile saves main/mods/hidden → must succeed (owner-or-admin, both in the route and in Convex), and a non-owner non-admin gets 403.
2. A skin the player doesn't use (stale page, crafted request) → 404, nothing written.
3. Rapid toggles (click two mods quickly, or Main then Hidden) → each save carries the full intended state, no flicker back to an old value once the reload lands.
4. Toggling Hidden on while "Show all skins" is off → the card leaves the grid; the popover must not stay floating; counts ("x of y shown", tab count) update.
5. Narrow card (phone, 343px) with a long author, three mods and "+N" → mods stay on one row over the image, author truncates, "+N" and downloads stay whole.

---

### Task 1: Mods list and write-patch helpers (Convex lib)

**Files:**

- Create: `convex/lib/playerSkins.ts`, Test: `convex/lib/playerSkins.test.ts`

**Interfaces:**

- Produces:
  - `MODS = ["NM","EZ","HD","HR","DT","HT","FL"] as const`, `type Mod = (typeof MODS)[number]`
  - `modValidator` = `v.union(...MODS.map(v.literal))` (Convex `v`)
  - `orderMods(mods: readonly Mod[]): Mod[]` — dedupes, sorts by `MODS` order
  - `skinPatch(input: { main?: boolean; hidden?: boolean; mods?: readonly Mod[] }): { main?: boolean; hidden?: boolean; mods?: Mod[] }` — keeps only given keys, mods ordered; `mods: []` stays `[]`
  - `otherPlayers<P extends { _id: string }>(relations: { player_id: string }[], playersById: Map<string, P>, selfId: string): P[]` — players of a skin minus `selfId`, missing players skipped

- [ ] **Step 1: Write the failing tests**

```ts
it("orders and dedupes mods by the osu! list", () => {
	expect(orderMods(["DT", "HD", "DT", "NM"])).toEqual(["NM", "HD", "DT"]);
});
it("keeps only the keys given", () => {
	expect(skinPatch({ main: true })).toEqual({ main: true });
	expect(skinPatch({ mods: ["FL", "EZ"], hidden: false })).toEqual({
		mods: ["EZ", "FL"],
		hidden: false
	});
	expect(skinPatch({ mods: [] })).toEqual({ mods: [] });
});
it("lists the other players of a skin", () => {
	const byId = new Map([
		["a", { _id: "a" }],
		["b", { _id: "b" }]
	]);
	expect(
		otherPlayers([{ player_id: "a" }, { player_id: "b" }, { player_id: "x" }], byId, "a")
	).toEqual([{ _id: "b" }]);
});
```

- [ ] **Step 2:** `bunx vitest run convex/lib/playerSkins.test.ts` → FAIL (module missing)
- [ ] **Step 3:** implement the module
- [ ] **Step 4:** same command → PASS

### Task 2: Schema, `players.get`, `players.updateSkin`

**Files:**

- Modify: `convex/schema.ts` (playerSkins: `main: v.optional(v.boolean())`, `mods: v.optional(v.array(modValidator))`, doc comments like `hidden`'s)
- Modify: `convex/players.ts` (`get`, new `updateSkin`)

**Interfaces:**

- Consumes: Task 1 (`modValidator`, `skinPatch`, `otherPlayers`)
- Produces: each `players.get` skin gains `main: boolean`, `mods: Mod[]` (missing → `false` / `[]`), `others: { osu_id: number; name: string }[]`; `players.updateSkin` serverMutation args `{ actor_osu_id: v.number(), id: v.string(), skin_id: v.string(), main: v.optional(v.boolean()), hidden: v.optional(v.boolean()), mods: v.optional(v.array(modValidator)) }`

- [ ] **Step 1:** add the fields; in `get`, per relation query `playerSkins` `by_skin` and the players it points to, map with `otherPlayers` to `{ osu_id, name }`.
- [ ] **Step 2:** `updateSkin`: normalize ids (`normalizePlayerId`, `ctx.db.normalizeId("skins", …)` → 404 "Skin not found"); owner-or-admin check copied from `updateSetup` (403 "You can only edit your own skins"); find the relation via `by_player_skin` → 404 "This player doesn't use that skin"; `ctx.db.patch(relation._id, skinPatch(rest))`. Doesn't bump `updated_at`.
- [ ] **Step 3:** `bunx convex dev --once` (or the running `convex dev`) pushes cleanly; `bun check` → 0 errors (the `PlayerSkin` type now carries `main`, `mods`, `others`).

### Task 3: Request schema, API route, client save helper

**Files:**

- Modify: `src/lib/server/schemas.ts` (+ `schemas.test.ts`)
- Create: `src/routes/api/players/[id]/skins/[skinId]/+server.ts`
- Create: `src/routes/(public)/player/[osuId]/save-skin.ts`

**Interfaces:**

- Consumes: Task 2 `api.players.updateSkin`, Task 1 `MODS`
- Produces: `playerSkinPatch` (valibot `strictObject({ main: optional(boolean()), hidden: optional(boolean()), mods: optional(array(picklist(MODS))) })`); `saveSkin(playerId: string, osuId: number, skinId: string, body: { main?: boolean; hidden?: boolean; mods?: Mod[] }): Promise<void>` (PATCH via `request`, then `invalidate("app:player:" + osuId)`)

- [ ] **Step 1: failing test** in `schemas.test.ts`:

```ts
it("accepts a skin patch and rejects unknown mods and keys", () => {
	expect(v.safeParse(playerSkinPatch, { main: true, mods: ["HD"] }).success).toBe(true);
	expect(v.safeParse(playerSkinPatch, { mods: ["XX"] }).success).toBe(false);
	expect(v.safeParse(playerSkinPatch, { order: 1 }).success).toBe(false);
});
```

- [ ] **Step 2:** run → FAIL; **Step 3:** add the schema; **Step 4:** run → PASS
- [ ] **Step 5:** route: same shape as `api/players/[id]/setup/+server.ts` (owner-or-admin, message "You can only edit your own skins"), body spread first, then `id: event.params.id, skin_id: event.params.skinId, actor_osu_id: user.osu_id`; 204.
- [ ] **Step 6:** `save-skin.ts` like `save-setup.ts`. `bun check` → 0 errors.

### Task 4: Card caption helpers

**Files:**

- Create: `src/routes/(public)/player/[osuId]/skin-card-meta.ts`, Test: `skin-card-meta.test.ts`

**Interfaces:**

- Produces:
  - `skinMeta(skin: { author?: string; updated_at?: number; _creationTime: number }): string` → `"nyash · Jul 2026"`, or `"Jul 2026"` without author (`en-US`, `{ month: "short", year: "numeric" }`)
  - `othersTitle(names: readonly string[]): string` → `"Also used by a, b"`
  - `viewsLabel(views?: number): string | null` → `"1,234 profile views"`, `"1 profile view"`, `null` for 0/undefined

- [ ] **Step 1: failing tests** with those exact strings (use `new Date(2026, 6, 15).getTime()` for Jul 2026; `updated_at` wins over `_creationTime`)
- [ ] **Step 2:** FAIL; **Step 3:** implement; **Step 4:** PASS

### Task 5: Profile skin card + "⋯" popover

**Files:**

- Run: `bunx shadcn-svelte@latest add popover` (generated into `src/lib/components/ui/popover/`; restyle class strings to tokens: `bg-layer-2`, `shadow-float`, `rounded-lg`)
- Create: `src/routes/(public)/player/[osuId]/components/profile-skin-card.svelte`
- Create: `src/routes/(public)/player/[osuId]/components/skin-options.svelte`
- Modify: `components/profile-tabs.svelte` (use `ProfileSkinCard` instead of `SkinCard`; pass `editable={editorEditing}` and the player)
- Test: `components/profile-skin-card.svelte.test.ts`

**Interfaces:**

- Consumes: Task 2 skin shape (`PlayerSkin`), Task 3 `saveSkin`, Task 4 helpers, `MODS`
- Produces: `<ProfileSkinCard skin={PlayerSkin} player={{ _id, osu_id }} editable={boolean} />`; `<SkinOptions skin player />`

Card (spec layout D): `ImageCarousel` with mod tags top-left (`pointer-events-none absolute top-2 left-2`, style from Global Constraints); hidden → existing dim + eye-off badge; body `p-2 gap-1`: row 1 title link (`truncate`, stretched `after:absolute after:inset-0` like `skin-card.svelte`) + Main badge; row 2 `text-caption text-text-muted`: `skinMeta` (`min-w-0 flex-1 truncate`), `users` icon + `+N` (`title={othersTitle(...)}`, only when N > 0), download icon + count. In `editable`, `SkinOptions` sits `absolute top-2 right-2 z-10` (solid `bg-layer-2` `size-8` button, `aria-label="Options for {name}"`).

Popover: "Main skin" switch, "Hide from my page" switch, label "Mods I use it for" + seven `aria-pressed` toggle buttons (`h-8 min-w-10`, pressed = `bg-accent-color text-on-accent`). Local optimistic copy of `{ main, hidden, mods }`; each change sends the **whole** new state with `saveSkin`, on error restore the previous state and `toast.error(message)`. Hiding while "Show all skins" is off closes the popover first (it unmounts with the card).

- [ ] **Step 1: failing component tests:**

```ts
it("shows mod tags in osu! order, the Main badge and others", async () => {
	render(ProfileSkinCard, {
		skin: skin({ main: true, mods: ["DT", "HD"], others: [{ osu_id: 2, name: "b" }] }),
		player,
		editable: false
	});
	expect(
		page.getByText("HD").element().compareDocumentPosition(page.getByText("DT").element()) & 4
	).toBeTruthy();
	await expect.element(page.getByText("Main")).toBeVisible();
	await expect.element(page.getByText("+1")).toBeVisible();
	await expect.element(page.getByRole("button", { name: /Options for/ })).not.toBeInTheDocument();
});
it("offers the options button only in edit mode", async () => {
	render(ProfileSkinCard, { skin: skin({}), player, editable: true });
	await expect.element(page.getByRole("button", { name: /Options for/ })).toBeVisible();
});
```

(`skin()` builds a `PlayerSkin` stub with `download_count`, `preview_images: []`, `others: []`, `mods: []`, `main: false`, `hidden: false`; mock `save-skin` with `vi.mock`.)

- [ ] **Step 2:** FAIL; **Step 3:** build both components + wire `profile-tabs`; **Step 4:** PASS
- [ ] **Step 5:** `skin-options` test: toggling "HD" then "DT" calls `saveSkin` last with `{ main: false, hidden: false, mods: ["HD", "DT"] }`; a rejected save restores the toggle and shows the toast text (Review Focus 3).

### Task 6: Profile views, mockup removal, verification

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/+page.svelte` (`viewsLabel(player.views)` line under name/aka, `text-caption text-text-muted`)
- Delete: `src/routes/(public)/mockups/`
- Modify: `docs/superpowers/notes/2026-12-05-ui-experiment-notes.md` (new section 8, rows `_pending_`)

- [ ] **Step 1:** add the line; delete the mockup dir.
- [ ] **Step 2:** full checks: `bun fmt && bun lint && bun check && bun run test` → all green.
- [ ] **Step 3:** browser (dev server + `convex dev`): as a visitor, a profile shows layout D cards and the views line; Review Focus 5 at 375px; logged-in edit flow if a session exists (otherwise state it wasn't verified).
