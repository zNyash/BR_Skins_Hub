# Profile Field Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The profile's bio, description and links keep their drafts through the dashboard's `createDraft`, moved to `src/lib/unsaved/`.

**Architecture:** `createDraft` moves next to the guard and makes `reload` / `savedMessage` optional. Without them, `save()` only checks `problem` and sends. The profile's guard already reloads once, toasts "Profile saved" and calls each saved editor's `reset()`, which brings the draft back to the freshly loaded base. Three profile cards replace their hand-written `$state` + re-sync `$effect` with one `createDraft` call each.

**Tech Stack:** SvelteKit, Svelte 5 runes, Vitest (server project for `.svelte.ts` logic tests), Bun.

**Spec:** `docs/superpowers/specs/2026-12-12-profile-field-editor-design.md`

## Global Constraints

- Dashboard behaviour is unchanged; all 10 existing `createDraft` tests pass unchanged apart from their import path.
- No visible change besides reloads: messages stay "Your bio is too long", "Your description is too long", "Fill in or remove the blank link"; one "Profile saved" toast from the guard.
- Bio limit 200 (trimmed length); description limit `DESCRIPTION_MAX`.
- Colors card, `profile-tabs` tab/skin order, `preferences-card`, `skin-options` and `setup-dialog` are not touched (except imports).
- Commits `type(scope): summary`; no Claude Co-Authored-By trailer; never `--no-verify`.

## Review Focus

1. Typing a bio, then flipping a Preferences switch (it reloads the whole page's data): the bio draft must be kept and stay dirty. Test in Task 1 ("keeps edits through a reload, compared with the fresh data" already covers it at the helper; Task 2 adds no new test).
2. Saving text the server trims (bio `" hi "`): after the guard's reload the bar clears and the field shows `"hi"`. Test: Task 1, guard + draft integration.
3. Bio/description with Edit off: never dirty, even if the draft differs. Test: Task 2 gating is a one-liner at registration; covered by the browser check in Task 3.
4. A save that fails (description too long, or the request rejects): the draft is kept and still dirty. Test: Task 1 "keeps the draft when sending fails" (existing) plus the no-reload variant.
5. Moving from one profile to another (the page component is reused): an untouched draft follows the new player's data. Covered by "follows a reload while untouched" (existing); browser check in Task 3.

---

### Task 1: Move `createDraft` to `src/lib/unsaved/`, reload and toast optional

**Files:**

- Move: `src/routes/(admin)/dashboard/draft.svelte.ts` → `src/lib/unsaved/draft.svelte.ts`
- Move: `src/routes/(admin)/dashboard/draft.svelte.test.ts` → `src/lib/unsaved/draft.svelte.test.ts`
- Modify: imports in `src/routes/(admin)/dashboard/{players,skins,devices}/[id]/*-draft.svelte.ts` → `$lib/unsaved/draft.svelte`

**Interfaces:**

- Produces: `createDraft<T>(options: DraftOptions<T>)` from `$lib/unsaved/draft.svelte`, same return shape (`draft` get/set, `isDirty()`, `status()`, `reset()`, `save()`). `DraftOptions<T>` now has `reload?: () => Promise<unknown>` and `savedMessage?: string`. `Report` and `SaveStatus` exported from the same module.

- [ ] **Step 1: `git mv` both files and update the three dashboard imports.** Run `bunx vitest run src/lib/unsaved/draft.svelte.test.ts`: the 10 existing tests PASS.

- [ ] **Step 2: Write the failing tests** in `src/lib/unsaved/draft.svelte.test.ts` (add `import { createUnsavedGuard } from "./guard.svelte";`):

```ts
it("without reload, save only sends: no toast, the draft waits for the page", async () => {
	const { draft, send } = setup({ reload: undefined, savedMessage: undefined });
	draft.draft.name = "b";
	await draft.save();
	expect(send).toHaveBeenCalledTimes(1);
	expect(toast.success).not.toHaveBeenCalled();
	expect(draft.draft.name).toBe("b");
});

it("on a page's guard, takes what the server stored after the guard reloads", async () => {
	// The guard's own reload brings the tidied value, then it resets the saved editor.
	let h!: ReturnType<typeof setup>;
	const g = createUnsavedGuard({
		tabSwitchKeepsDrafts: false,
		confirm: async () => true,
		redo: async () => {},
		reload: async () => h.load({ name: "tidied" }),
		savedMessage: "Profile saved"
	});
	h = setup({ reload: undefined, savedMessage: undefined });
	g.add(h.draft);
	h.draft.draft.name = " tidied ";
	await g.save();
	expect(h.draft.draft.name).toBe("tidied");
	expect(h.draft.isDirty()).toBe(false);
	expect(toast.success).toHaveBeenCalledTimes(1);
});

it("without reload, a failed send keeps the draft dirty", async () => {
	const send = vi.fn(async () => {
		throw new Error("Nope");
	});
	const { draft } = setup({ send, reload: undefined, savedMessage: undefined });
	draft.draft.name = "b";
	await expect(draft.save()).rejects.toThrow("Nope");
	expect(draft.isDirty()).toBe(true);
});
```

- [ ] **Step 3: Run them.** `bunx vitest run src/lib/unsaved/draft.svelte.test.ts` → the first FAILS (`options.reload is not a function` / success toast called).

- [ ] **Step 4: Make `reload` and `savedMessage` optional in `createDraft.save()`.** With no `reload`, return right after `send` (no toast, no `tick`, no rebase). With `reload`, keep today's sequence; toast only when `savedMessage` is set.

- [ ] **Step 5: Run** `bunx vitest run src/lib/unsaved` → all PASS (draft + guard).

- [ ] **Step 6: Commit**

```bash
git add -A src/lib/unsaved "src/routes/(admin)/dashboard"
git commit -m "refactor(unsaved): createDraft lives next to the guard, reload optional"
```

### Task 2: Bio, description and links on `createDraft`

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/components/profile-sidebar.svelte` (bio)
- Modify: `src/routes/(public)/player/[osuId]/components/about-panel.svelte` (description)
- Modify: `src/routes/(public)/player/[osuId]/components/links-card.svelte`
- Modify: `src/lib/limits.ts` (add `BIO_MAX = 200`)

**Interfaces:**

- Consumes: `createDraft` from Task 1; `registerEditor` from `$lib/unsaved/context.svelte`; `sendProfile` from `../save-profile`.

- [ ] **Step 1: Bio.** Replace `draft`/`saved`/the re-sync `$effect` with:
      `const bio = createDraft<string>({ loaded: () => player.bio ?? "", isChanged: (d, b) => d !== b, problem: (d) => (d.trim().length > BIO_MAX ? "Your bio is too long" : null), send: (d) => sendProfile({ bio: d }) })`.
      Register `{ isDirty: () => editable && bio.isDirty(), reset: bio.reset, save: bio.save }`. The textarea binds `bind:value={bio.draft}`; `length` reads `bio.draft`. Import `BIO_MAX` from `$lib/limits`.

- [ ] **Step 2: Description.** Same shape in `about-panel.svelte`: `loaded: () => player.description ?? ""`, problem `d.length > DESCRIPTION_MAX` → "Your description is too long", `send: (d) => sendProfile({ description: d })`, registration gated on `editable`.

- [ ] **Step 3: Links.** `createDraft<Link[]>` (the element type of `PlayerWithSkins["links"]`): `loaded: () => player.links ?? []`, `isChanged: (d, b) => JSON.stringify(d) !== JSON.stringify(b)`, problem `hasBlankLink(d)` → "Fill in or remove the blank link", `send: (d) => sendProfile({ links: d })`. Register the draft directly (no gating, as today). `LinksEditor` binds to `links.draft`. Delete `copyOf` and the `$effect`.

- [ ] **Step 4: Run** `bun run test` and `bun check` → PASS, 0 errors. `untrack` imports that are now unused are gone (lint).

- [ ] **Step 5: Commit**

```bash
git add src/lib/limits.ts "src/routes/(public)/player/[osuId]/components"
git commit -m "refactor(profile): bio, description and links keep their drafts in createDraft"
```

### Task 3: Cleanup and browser check

**Files:**

- Modify: `src/routes/(public)/player/[osuId]/save-profile.ts` (delete `saveProfile` and the `invalidate` import)

- [ ] **Step 1: Delete `saveProfile`.** `grep -rn "saveProfile\b" src` → no hits. `save-skin.ts` and `save-setup.ts` stay (the skin card test mocks `../save-skin`; step 4 reworks the Setup dialog).

- [ ] **Step 2: Run** `bun lint && bun check && bun run test` → all pass.

- [ ] **Step 3: Browser check on the user's running dev server** (don't start another), signed in as the owner with Edit on:
  - type a bio, flip "My color everywhere" in Settings → bio text kept, bar still shows;
  - bio `"  hi  "` → Save → one "Profile saved", field shows `hi`, bar gone;
  - description over the limit → "Your description is too long", stays dirty;
  - add a blank link → "Fill in or remove the blank link";
  - Edit off with no edits → no bar; open another player's profile → their bio/links show.

- [ ] **Step 4: Commit**

```bash
git add "src/routes/(public)/player/[osuId]/save-profile.ts"
git commit -m "refactor(profile): drop the unused saveProfile"
```
