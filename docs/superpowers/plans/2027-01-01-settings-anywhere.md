# Settings on Any Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Settings opens over whatever page you're on, for everyone signed in.

**Architecture:** The `settings/` folder moves from the profile route to `src/lib/settings/`. A small host in the root layout imports the window the first time a section is open. The window takes its data from the profile when you're on your own, and from a small query everywhere else.

**Tech Stack:** SvelteKit 2, Svelte 5 runes, Convex, vitest (browser mode) + convex-test, `@brskins/ui`.

**Spec:** `docs/superpowers/specs/2027-01-01-settings-anywhere-design.md`

## Global Constraints

- Pages that never open Settings get under 1 KB more JavaScript (gzipped). Nothing in the root layout or the menus imports `settings-window.svelte` statically.
- Changed Convex functions must work with the old site. This plan only adds one query. `getOwn` stays.
- The acting person comes from `locals.user`, never from the body or the URL.
- Copy lives in `src/lib/i18n/dict/{en,pt}`; each English line has a `note`. Both languages always.
- Move files with `git mv`, so their history follows.
- Names say what things do. Plain `if`s, no nested ternaries. Comments: few, short, the why only.
- The repo is public: commits and comments describe the feature only.
- Commits: `type(scope): summary`, no `Co-Authored-By`. Never `--no-verify`. Never push.
- Don't run `bunx convex dev`, `deploy` or `codegen`. No new Convex module is added, so `_generated` doesn't change.
- Every command that tests, checks or commits needs: `export OWNER_OSU_ID=1 JWT_SECRET=throwaway CONVEX_SERVER_SECRET=throwaway PUBLIC_CONVEX_URL=http://localhost:3210 OSU_CLIENT_ID=1 OSU_CLIENT_SECRET=x CURRENT_DOMAIN=http://localhost:5173`
- One browser test in `screenshot-grid` already fails on main.

## Review Focus

- The window's code fails to download (offline, or a deploy in between): a toast, and the page isn't stuck with `?settings=` open (Task 3).
- A slow answer to an older load arrives after a newer one: the newer one stays (Task 2).
- `?settings=links` opened by someone with no player page: Appearance, never an empty window (Task 1).
- The last section used was Colors or Links, and the page has since been deleted: first available section (Task 1).
- Unsaved edits both in the window and underneath: only the window's bar shakes, and it stays open (Task 3).

---

### Task 1: Move the folder, and decide which sections each person gets

**Files:**

- Move: `src/routes/(public)/player/[osuId]/settings/*` → `src/lib/settings/*`
- Move: `src/routes/(public)/player/[osuId]/theme-editor.svelte.ts` and its test → `src/lib/theme/theme-editor.svelte.ts` (`.test.ts`). The editor's components stay in the route.
- Modify: every importer (`+page.svelte`, `profile-tabs.svelte`, `profile-sidebar.svelte`, `theme-editor.svelte`, `theme-editor-shell.svelte`, `src/app.d.ts`), `src/lib/settings/settings-url.ts`, `drafts.svelte.ts` (calls `request("/api/me/profile", { method: "PATCH", body })` itself; `save-profile.ts` stays where it is)
- Test: `src/lib/settings/settings-url.test.ts`

**Produces:**

```ts
// settings-url.ts
export type SettingsSection = "links" | "visibility" | "colors" | "appearance" | "sessions";
/** The sidebar's groups. Without a player page, only the sections that don't need one. */
export function settingsGroups(hasPage: boolean): readonly SettingsGroup[];
/** The first section stands in for one that's unknown or not available. */
export function availableSection(value: string | null, hasPage: boolean): SettingsSection;
export function openSection(
	state: App.PageState,
	url: URL,
	hasPage: boolean
): SettingsSection | null;
```

`settingsUrl` and `legacySettingsRedirect` don't change. Colors uses the `palette` icon, Appearance now uses `sun-moon`.

- [ ] **Step 1: Move the files and fix the imports.** `bun check` gives 0 errors.
- [ ] **Step 2: Write the failing tests** (and pass `true` in the existing `openSection` ones):

```ts
const ids = (hasPage: boolean) =>
	settingsGroups(hasPage).flatMap((g) => g.sections.map((s) => s.id));

it("gives a player every section", () => {
	expect(ids(true)).toEqual(["links", "visibility", "colors", "appearance", "sessions"]);
});
it("gives someone without a page only what doesn't need one", () => {
	expect(ids(false)).toEqual(["appearance", "sessions"]);
});
it("opens the first available section for one that needs a page", () => {
	expect(openSection({}, url("?settings=links"), false)).toBe("appearance");
	expect(openSection({ settings: "colors" }, url(), false)).toBe("appearance");
	expect(availableSection("nope", true)).toBe("links");
	expect(availableSection(null, false)).toBe("appearance");
});
```

- [ ] **Step 3: Implement, run `bun run test --project server src/lib/settings`**, all pass.
- [ ] **Step 4: Commit** `refactor(settings): move the settings window out of the profile`

### Task 2: The data the window needs away from your profile

**Files:**

- Modify: `convex/players.ts`, `src/routes/api/me/page/+server.ts`, `src/routes/+layout.server.ts`, `src/lib/types.ts`
- Create: `src/lib/settings/own-page.svelte.ts`, `src/lib/settings/own-page.svelte.test.ts`
- Test: `convex/players.test.ts`, `src/routes/api/me/page/server.test.ts`

**Produces:**

```ts
// convex/players.ts: one document read, no skins
ownSettings = serverQuery({ actor_osu_id }); // { name, links, disabled_at } | null; links defaults to []

// src/lib/types.ts
export type OwnPageSettings = {
	name: string;
	links: NonNullable<PlayerWithSkins["links"]>;
	disabled_at?: number;
};

// GET /api/me/page → OwnPageSettings, or 404 "errors.player.no_own_page" when there is none

// own-page.svelte.ts
/** You're on your own profile, which already has your page's data, color and theme. */
export function onOwnProfile(data: App.PageData): boolean; // data.page_look !== undefined && data.user && data.player?.osu_id === data.user.osu_id
export function createOwnPage(): {
	readonly value: OwnPageSettings | null; // the profile's player when on it, otherwise what was fetched
	readonly failed: boolean; // only when there is no value to show
	load(): Promise<void>; // does nothing on your own profile; never rejects
	reload(): Promise<void>; // the same, but only if it was loaded before
};
```

The root layout's load gets `depends("app:user")`.

- [ ] **Step 1: Write the failing tests.**
  - Convex `ownSettings`: for SELF with one link and `disabled_at: 5`, `toEqual({ name: "self", links: [<the link>], disabled_at: 5 })`; for STRANGER, `toBeNull()`.
  - `GET`: 401 without a session; calls the query with `{ actor_osu_id: 7 }` and returns its JSON; 404 when the query gives `null`.
  - `createOwnPage`, with `$lib/api` and `$app/state` mocked: on your own profile `value` is the player and `load()` makes no request; elsewhere `load()` requests `/api/me/page`; a rejected request sets `failed` and a second `load()` that works clears it; a failed `reload()` keeps the old value and `failed` stays false; two `load()` calls where the first answers last keep the second's value.
- [ ] **Step 2: Implement, then run both** `bun run test --project server convex/players.test.ts src/routes/api/me/page` and `bun run test --project client src/lib/settings`. All pass.
- [ ] **Step 3: Commit** `feat(settings): load your page's settings on their own`

### Task 3: Open it anywhere

**Files:**

- Create in `src/lib/settings/`: `open-settings.ts`, `current-section.svelte.ts`, `settings-host.svelte`, `leave-check.ts`, `leave-check.test.ts`, `colors-away.svelte`, `own-page-state.svelte`, `settings-window.svelte.test.ts`
- Rename: `appearance-section.svelte` → `colors-section.svelte`
- Modify: `settings-window.svelte`, `drafts.svelte.ts`, `sessions-section.svelte`, `visibility-section.svelte`, `src/lib/unsaved/context.svelte.ts`, `src/lib/theme/theme-editor.svelte.ts`, `src/routes/+layout.svelte`, the profile's `+page.svelte`, `profile-tabs.svelte`, `profile-sidebar.svelte`, `src/routes/(admin)/dashboard/+layout.svelte`, `src/lib/i18n/dict/{en,pt}/profile.ts`

**Produces:**

```ts
// open-settings.ts — no UI imports, so menus stay light
export function openSettings(): void; // last section used, via availableSection(saved, hasPage)
export function openSettingsAt(section: SettingsSection): void;
export function rememberSection(section: SettingsSection): void;
export function takeStartOnList(): boolean; // true once after openSettings()
/** Fetches the window's code. Remembers the promise, and forgets it if it fails so it can be retried. */
export function loadSettingsWindow(): Promise<typeof import("./settings-window.svelte")>;

// current-section.svelte.ts — reads page.state, page.url and page.data.user
export function currentSection(): SettingsSection | null; // null when signed out
export function settingsShown(): boolean; // a section is open and the theme editor isn't

// context.svelte.ts
/** provideGuard for a page: Settings, which sits over it, can also ask it before leaving. */
export function providePageGuard(options: GuardOptions): UnsavedGuard; // registers in onMount, clears itself on destroy
export function pageGuard(): UnsavedGuard | null;

// leave-check.ts
export function createLeaveCheck(opts: {
	settings: UnsavedGuard;
	page: () => UnsavedGuard | null;
	showPage: () => void;
}): {
	pageLetsGo(): boolean; // false, after showPage(), when the page is dirty or saving
	mayLeave(): boolean; // settings.allow() first, then pageLetsGo()
};

// theme-editor.svelte.ts
/** Opens the editor on a profile, or brings it back if it's already open. */
export function editPageTheme(
	player: { _id: string; osu_id: number },
	look: Look,
	opts: { staff: boolean; fresh?: boolean }
): void;
```

**Decisions:**

- **Host** (in the root layout, after `children`): when `currentSection()` isn't null, `loadSettingsWindow()` and keep the component. Renders `{#key page.url.pathname}<SettingsWindow section={currentSection()} />{/key}` once loaded and while signed in, so drafts start fresh on each page. If the download fails: `toast.error(t("profile.settings.load_failed"))` and close the section the way the window's `close()` does.
- **Window props:** only `section: SettingsSection | null`. It reads the user and the profile's data from `page.data`. `onProfile` is read once, when it initializes.
- **Loading:** when Links or Visibility is shown, `ownPage.load()` once per opening. Without a value, `own-page-state.svelte` shows two placeholder rows in the style of `sessions-section`, or the failed line with Try again. `links` and `visibility` render only with a value.
- **Drafts:** `createSettingsDrafts(ownPage, guard, onProfile)` returns `{ links, prefs, colors }`; `colors` is `null` away from your profile, and its preview and theme-editor effects exist only with it. `links_base` is the value loaded.
- **Sections shown:** Colors is `ColorsSection` with `drafts.colors`, or `ColorsAway`. Appearance is `OthersSection` (only with a player page) then `MotionSection`.
- **ColorsAway:** one `bg-layer-2` group with the line and a primary `Button`, stacked on phones like the Animations row. Click: `if (mayLeave()) goto(`${playerPath(user.osu_id)}?settings=colors`)`.
- **After a save or hiding the page:** instead of `invalidateAll()`, `Promise.all([invalidate("app:user"), invalidate(`app:player:${osu_id}`), ownPage.reload()])`, as one `reloadSettings` function passed to the guard and to Visibility. Deleting the page keeps `goto("/", { invalidateAll: true })`.
- **Leaving:** Sessions gets `mayLeave` as a prop and uses it instead of `guard.allow()`. Visibility gets `pageLetsGo` and asks it at the top of `startDelete`. `showPage` closes the window and shakes the page's guard once the closing finished (the dialog's `onOpenChangeComplete`), so the bar is visible when it shakes.
- **Theme editor closing** brings the window back on `colors`, not `appearance`.
- **Pages:** the profile and the dashboard layout use `providePageGuard` and hide their `UnsavedBar` with `settingsShown()`. The window keeps `provideGuard`. The profile stops mounting the window and uses `editPageTheme`.
- Copy:

| Key                               | English                                                     | Portuguese                                                           |
| --------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------- |
| `profile.settings.section.colors` | Colors                                                      | Cores                                                                |
| `profile.settings.colors.away`    | Colors are edited on your page, so you can see them change. | As cores são editadas na sua página, pra você ver a mudança na hora. |
| `profile.settings.colors.go`      | Edit on my page                                             | Editar na minha página                                               |
| `profile.settings.load_failed`    | Couldn't load your settings                                 | Não deu pra carregar suas configurações                              |

"Try again" reuses `profile.settings.sessions.retry`, renamed to `profile.settings.retry` in both files and where it's used.

- [ ] **Step 1: Write the failing tests for `createLeaveCheck`** with real guards: both clean → `mayLeave()` true; settings dirty → false, settings shakes, `showPage` not called; page dirty → false, `showPage` called once; both dirty → only settings shakes, `showPage` not called; `pageLetsGo()` ignores settings being dirty; no page guard → true.
- [ ] **Step 2: Implement everything above.**
- [ ] **Step 3: Write browser tests for the window** (`$app/state` and `$app/navigation` mocked, as in `profile-tabs.svelte.test.ts`):
  - away from the profile, `section: "colors"` shows the line and the button, and no sliders; the click calls `goto` with `/player/1?settings=colors`
  - the same with a dirty page guard: `goto` isn't called
  - `section: "links"` shows the placeholders, then the links from `/api/me/page`; on failure, Try again loads them
  - a user without `player_id`: the sidebar has Appearance and Sessions only, and Appearance has no switches
- [ ] **Step 4: Run** `bun run test --project server src/lib`, `bun run test --project client src/lib/settings "src/routes/(public)/player"` and `bun check`. All pass.
- [ ] **Step 5: Commit** `feat(settings): open over any page, with Colors as its own section`

### Task 4: The menus

**Files:**

- Modify: `src/routes/(public)/components/user-icon.svelte`, `src/routes/(admin)/dashboard/shell/profile-menu-items.ts`, `profile-row.svelte`, `src/lib/components/report-menu.svelte`, the profile's `profile-tabs.svelte`
- Test: `src/routes/(admin)/dashboard/shell/profile-menu-items.test.ts`

`MenuItem` becomes `{ id, label, icon } & ({ href: string; external?: boolean } | { onSelect: () => void })`. Settings has `onSelect: openSettings` and is there for everyone; "page" still needs `player_id`.

- [ ] **Step 1: Update the tests:** with a page, ids are `["page", "settings", "osu"]` and `items[1]` is `toMatchObject({ onSelect: openSettings })`; without one, `["settings", "osu"]`. They fail.
- [ ] **Step 2: Implement.** A button, not a link, for Settings in both menus and in the inline drawer (close the drawer first, with `onnavigate`). Opening the account menu, the inline menu or the profile's "..." menu calls `loadSettingsWindow().catch(() => {})`; the profile's desktop Settings button does on `pointerenter` and `focus`.
- [ ] **Step 3: Run the whole suite, `bun check` and `bun lint`.** Only `screenshot-grid` fails.
- [ ] **Step 4: Commit** `feat(settings): open Settings in place from the account menus`
