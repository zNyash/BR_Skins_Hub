# UI Library (`@brskins/ui`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the generic UI kit (primitives, generic components, tokens, utils, icon plugin) into a source-only Bun workspace package, `@brskins/ui`, with no visible change to the app.

**Architecture:** `packages/ui` is a workspace package whose `exports` point at raw `.svelte`/`.ts` files. The app's Vite and Tailwind compile and scan it like `src/`. The app imports `@brskins/ui/primitives/<name>`, `@brskins/ui/<name>`, and a few module paths (`utils`, `hue`, `dates`, `confirm`, `vite`, `theme.css`).

**Tech Stack:** Bun workspaces, SvelteKit 2 / Svelte 5 runes, Tailwind v4, shadcn-svelte + bits-ui, Vitest (node + Playwright browser projects).

**Spec:** `docs/superpowers/specs/2026-12-06-ui-library-design.md`. Its **Folder structure** section overrides any path in this plan that conflicts with it: helpers live in `src/lib/`, each component gets a folder with an `index.ts` using named exports, and there's no `./confirm` export.

## Global Constraints

- **Branch:** `feat/ui-library`, cut from `main`.
- **Pre-commit hook:** never use `--no-verify`; the hook runs `bun fmt --staged`, then `bun lint`, then `bun check`.
- **Commits:**
  - Format: `type(scope): summary`.
  - No `Co-Authored-By` trailer.
- **Moves:** use `git mv` for every moved file.
- **Package:**
  - Name `@brskins/ui`, `"private": true`, `"version": "0.0.0"`, `"type": "module"`.
  - No build script, no `dist/`.
- **Imports inside the package:**
  - Generic components import primitives only through `@brskins/ui/primitives/<name>`.
  - Nothing in `packages/ui` may import `$lib`, `$comp`, `$convex` or `$app`.
- **No visual or behavioral change:** the class strings and markup of moved components stay as they are, except for the contract changes in Task 5.
- **Gates:** after every task, `bun run test`, `bun check` and `bun lint` must pass.

## Review Focus

1. **A class used only in the package is missing from the CSS.**
   - Cause: the `@source` line is wrong.
   - Effect: the dialog and popover lose their background or padding in production.
   - Covered by the Task 1 build check.
2. **An icon used only in the package isn't bundled.**
   - Example: `card`'s info icon renders empty.
   - Covered by the Task 3 `collectIconNames` test.
3. **The confirm state loads as two module instances.**
   - Cause: the dialog imports `confirm` through a different path than the app's `askConfirm` call, so `askConfirm` resolves but no dialog opens.
   - Covered by the Task 4 harness, which imports both through public paths.
4. **Package files compile in legacy (non-runes) mode.**
   - Cause: the path resolves through `node_modules`.
   - Effect: `$props` errors at build time.
   - Covered by the `bun run build` steps in Task 1 and Task 6.
5. **A component's `class` or extra props stop reaching its root after the move.**
   - Effect: call sites lose their layout tweaks.
   - Covered by the Task 5 contract tests.

---

### Task 1: Workspace, package skeleton, utils, hue, dates, theme

**Files:**

- Modify:
  - `package.json`: add `"workspaces": ["packages/*"]`; move dependencies.
  - `svelte.config.js`: add `kit.typescript.config`.
  - `vite.config.ts`: add the test globs.
  - `src/routes/layout.css`
  - `src/lib/hue.ts`
  - `src/lib/hue.test.ts`
  - `bunfig.toml`: add `/packages/ui/node_modules/` to the format ignore list if bun creates it.
- Create:
  - `packages/ui/package.json`
  - `packages/ui/src/lib/hue.ts`
  - `packages/ui/src/lib/hue.test.ts`
  - `packages/ui/src/theme.css`
- Move:
  - `src/lib/utils.ts` and `src/lib/utils.test.ts` → `packages/ui/src/lib/`
  - `src/lib/dates.ts` and `src/lib/dates.test.ts` → `packages/ui/src/lib/`

**Interfaces:**

- Produces:
  - `@brskins/ui/utils`: `cn`, `tv`, `twMergeConfig`, `WithElementRef`, `WithoutChild`, `WithoutChildren`, `WithoutChildrenOrChild`. Same signatures as today.
  - `@brskins/ui/hue`: `clampHue(value: unknown): number | null` and `parseHue(input: string): number | null`.
  - `@brskins/ui/dates`: `formatDay(timestamp: number): string` and `timeAgo(timestamp: number, now?: number): string`.
  - `@brskins/ui/theme.css`
  - In the app, `src/lib/hue.ts` keeps `pickHue` with the same signature and imports `clampHue` from `@brskins/ui/hue`.

- [ ] **Step 1: Cut the branch.** Run `git switch main && git pull && git switch -c feat/ui-library`. If the uncommitted spec and plan come along, keep them; they're committed with this task.

- [ ] **Step 2: Create `packages/ui/package.json`.**
  - Exports map:
    - `"./utils"`, `"./hue"`, `"./dates"` → `./src/lib/<name>.ts`.
    - `"./theme.css"`.
    - `"./primitives/*": "./src/primitives/*/index.ts"`.
    - `"./*": "./src/components/*/index.ts"`.
    - Task 3 adds `"./vite"`.
  - Dependencies and peer dependencies as listed in spec decision 11, at the versions currently in the root `package.json`.
  - Then remove each moved dependency from the root, unless `grep -rn "from \"<dep>" src` still finds a direct import in the app.
  - Run `bun install`. Expected: `node_modules/@brskins/ui` is a symlink to `packages/ui`.

- [ ] **Step 3: Make the tooling see the package.**
  - **`svelte.config.js`:** add `kit.typescript.config: (c) => { c.include.push("../packages/**/*.ts", "../packages/**/*.svelte"); }`.
  - **`vite.config.ts`:**
    - Client `include`: add `"packages/**/*.svelte.{test,spec}.{js,ts}"`.
    - Server `include`: add `"packages/**/*.{test,spec}.{js,ts}"`.
    - Server `exclude`: add `"packages/**/*.svelte.{test,spec}.{js,ts}"`.

- [ ] **Step 4: Split hue (test first).**
  - Create `packages/ui/src/lib/hue.test.ts` holding the existing `clampHue` and `parseHue` cases from `src/lib/hue.test.ts`, imported from `"./hue"`.
  - Remove those cases from `src/lib/hue.test.ts`. The `pickHue` cases stay.
  - Run `bunx vitest run packages/ui/src/lib/hue.test.ts`. Expected: FAIL, because the module isn't there yet.
  - Move the two functions into `packages/ui/src/lib/hue.ts`. `src/lib/hue.ts` keeps `pickHue` and imports `clampHue` from `@brskins/ui/hue`.
  - Rerun. Expected: PASS.

- [ ] **Step 5: Move utils and dates.**
  - `git mv` the files.
  - Rewrite every `$lib/utils` / `$lib/utils.js` import (about 100 of them) to `@brskins/ui/utils`, and `$lib/dates` to `@brskins/ui/dates`.
  - `hue-picker` gets `parseHue` from `@brskins/ui/hue`.
  - Check: `grep -rnE "\\\$lib/(utils|dates)" src` returns nothing.

- [ ] **Step 6: Split the CSS.**
  - Move these from `layout.css` into `packages/ui/src/theme.css`, keeping comments and order:
    - the font, `tw-animate-css` and shadcn imports;
    - the `dark` custom variant;
    - the `:root, .dark` tokens;
    - both `@theme` blocks;
    - both `@layer base` blocks;
    - the scrollbar `@supports`;
    - `::selection`;
    - the utilities and rules listed in spec decision 6, including the tabs-indicator rules and the `tw-animate` reduced-motion block.
  - `layout.css` starts with:
    ```css
    @import "tailwindcss";
    @import "@brskins/ui/theme.css";
    @source "../../packages/ui/src";
    ```
    followed by what spec decision 6 keeps.

- [ ] **Step 7: Verify that nothing changed visually and the build works.**
  - Run `bun run test && bun check && bun lint`. Expected: all pass.
  - Run `bun run build`. Expected: success, with no `$props` / runes errors (Review Focus 4).
  - Run `grep -l "scroll-list\|popover-trigger" .svelte-kit/output/client/_app/immutable/assets/*.css`. Expected: at least one file (Review Focus 1).

- [ ] **Step 8: Commit.**
  ```bash
  git add -A
  git commit -m "feat(ui): workspace package with tokens, utils, hue and dates"
  ```
  The commit includes the spec and the plan.

---

### Task 2: Primitives

**Files:**

- Move: `src/lib/components/ui/*` → `packages/ui/src/primitives/*`, all 21 directories.
- Modify: every importer of `$comp/ui/...` or `$lib/components/ui/...`, inside the package and in the app.

**Interfaces:**

- Consumes: `@brskins/ui/utils` (Task 1).
- Produces: `@brskins/ui/primitives/<dir>` for each of `avatar`, `badge`, `button`, `button-group`, `command`, `context-menu`, `dialog`, `dropdown-menu`, `input`, `input-group`, `popover`, `progress`, `select`, `separator`, `sonner`, `switch`, `tabs`, `textarea`, `toggle`, `toggle-group`, `tooltip`. Each exports what its `index.ts` exports today.

- [ ] **Step 1: Move the folders** with `git mv src/lib/components/ui packages/ui/src/primitives`.
- [ ] **Step 2: Rewrite imports to the index paths.**
  - Deep file imports become imports through the index path. Example: `import Button from "$comp/ui/button/button.svelte"` becomes `import { Button } from "@brskins/ui/primitives/button"`.
  - Primitives that import each other use the same public paths.
  - Check: `grep -rnE "(\\\$comp|\\\$lib/components)/ui" src packages` returns nothing.
- [ ] **Step 3: Verify.** Run `bun run test && bun check && bun lint`. Expected: pass.
- [ ] **Step 4: Commit.** Message: `refactor(ui): move shadcn primitives into @brskins/ui`.

---

### Task 3: Icon plugin

**Files:**

- Move:
  - `src/lib/icons/bundle.ts` and `bundle.test.ts` → `packages/ui/src/vite/`
  - `src/lib/icons/vite-plugin.ts` → `packages/ui/src/vite/index.ts`
  - `src/virtual-icons.d.ts` → `packages/ui/src/vite/virtual-icons.d.ts`
- Modify:
  - `vite.config.ts`: `import { bundledIcons } from "@brskins/ui/vite"`.
  - `packages/ui/package.json`: add `"./vite": "./src/vite/index.ts"`.
- Test: `packages/ui/src/vite/collect.test.ts`

**Interfaces:**

- Produces:
  - `bundledIcons(appDirs: string[] = ["src"]): Plugin`. It scans `appDirs`, resolved from the working directory, plus the package's own `src/`, resolved from `import.meta.url`.
  - `collectIconNames(dirs: string[]): Set<string>`, exported from `packages/ui/src/vite/index.ts`. It does the scanning `build()` does today: `.svelte`/`.ts` files, skipping `*.test.ts`.

- [ ] **Step 1: Write the failing test** `collectIconNames reads every given dir and skips tests`.
  - Write fixtures into a temp dir (`mkdtempSync`):
    - `a/x.svelte` containing `<Icon name="house" />`;
    - `b/y.ts` containing `"lucide:star"`;
    - `b/z.test.ts` containing `"lucide:trash"`.
  - Assert that `collectIconNames([a, b])` contains the names for `house` and `star` and not `trash`. Use the same name format `findIconNames` returns; check `bundle.test.ts` for it.
- [ ] **Step 2: Run it.** Run `bunx vitest run packages/ui/src/vite/collect.test.ts`. Expected: FAIL, because `collectIconNames` isn't exported yet.
- [ ] **Step 3: Implement.** Pull the scanning loop out of `build()` into `collectIconNames`. `build()` calls it with `[...appDirs, packageSrc]`. `handleHotUpdate` is unchanged.
- [ ] **Step 4: Rerun the test.** Expected: PASS. Also run `bunx vitest run packages/ui/src/vite/bundle.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `bun run test && bun check && bun lint`, then commit with message `refactor(ui): icon bundling plugin moves into @brskins/ui`.

---

### Task 4: Generic components

**Files:**

- Move each component into its own folder, `packages/ui/src/components/<name>/<name>.svelte`, for `card`, `confirm-dialog`, `fade-text`, `hue-picker`, `icon`, `list-row`, `popover` and `relative-time`.
- Tests and harnesses go into the same folder:
  - `confirm-dialog.svelte.test.ts` and `__tests__/confirm-dialog-harness.svelte` → `components/confirm-dialog/`
  - `popover.svelte.test.ts` and `__tests__/popover-harness.svelte` → `components/popover/`
- Internal helpers go into the same folder:
  - `src/lib/popover.ts` and `popover.test.ts` → `components/popover/place.ts` and `place.test.ts`
  - `src/lib/confirm.svelte.ts` → `components/confirm-dialog/confirm.svelte.ts`
- Create `components/<name>/index.ts` for each of the 8 components.
- Modify every app importer.

**Interfaces:**

- Consumes: `@brskins/ui/primitives/{button,dialog,input}`, `@brskins/ui/utils`, `@brskins/ui/hue`, `@brskins/ui/dates`, `virtual:icons`.
- Produces:
  - `@brskins/ui/<name>`, with a named export in PascalCase: `Card`, `ConfirmDialog`, `FadeText`, `HuePicker`, `Icon`, `ListRow`, `Popover`, `RelativeTime`.
  - `@brskins/ui/confirm-dialog` also exports `askConfirm(options: ConfirmOptions): Promise<boolean>` and `type ConfirmOptions`.
  - `answerConfirm` and `confirmState` stay internal.

- [ ] **Step 1: Move the files** with `git mv`, into the folders above.
- [ ] **Step 2: Add the index files.** Write each `index.ts` as `export { default as <Pascal> } from "./<name>.svelte";`. `confirm-dialog`'s index adds `export { askConfirm, type ConfirmOptions } from "./confirm.svelte";`.
- [ ] **Step 3: Rewrite imports.**
  - **Inside the package:**
    - Generic components import primitives only through the public paths.
    - Components import each other through relative index paths, e.g. `../popover`.
    - `popover.svelte` imports `./place`.
  - **In the app:**
    - `import X from "$comp/<name>.svelte"` → `import { X } from "@brskins/ui/<name>"`.
    - `$lib/confirm.svelte` → `@brskins/ui/confirm-dialog`.
  - Check: `grep -rnE "\\$(lib|comp|app|convex)" packages/ui/src` returns nothing.
- [ ] **Step 4: Make the confirm harness use the public path** (Review Focus 3). Change `confirm-dialog-harness.svelte` and its test so that `askConfirm` and `ConfirmDialog` both come from `@brskins/ui/confirm-dialog`. The existing test must still assert that calling `askConfirm` opens the dialog and that confirming resolves to `true`.
- [ ] **Step 5: Verify.** Run `bun run test && bun check && bun lint`. Expected: pass.
- [ ] **Step 6: Commit.** Message: `refactor(ui): generic components move into @brskins/ui`.

---

### Task 5: Component contract

**Files:**

- Modify: whichever of `card`, `fade-text`, `hue-picker`, `icon`, `list-row`, `popover` and `relative-time` in `packages/ui/src/components/*/` fail the test.
- Test: `packages/ui/src/components/contract.svelte.test.ts`

**Interfaces:**

- Produces: every component listed above accepts `class?: string`, merged onto its root with `cn`, passes `...rest` to its root element, and accepts `ref = $bindable(null)` typed to its root element.

- [ ] **Step 1: Write the failing tests.** Add one `it` per component: `"<name> merges class, forwards props and binds ref"`.
  - Render the component with its minimal required props, plus `class: "contract-x"`, `"data-testid": "root"`, and `ref` bound in a small harness.
  - Assert that the element with test id `root` has class `contract-x`, that it still has one of the component's own classes, and that the bound `ref` is that same element.
  - For `hue-picker`, the root is its wrapper element.
- [ ] **Step 2: Run** `bunx vitest run packages/ui/src/components/contract.svelte.test.ts`. Expected: FAIL for the components that don't follow the contract yet. `relative-time` already passes rest props but has no `ref`.
- [ ] **Step 3: Implement.** For each failing component, add the missing `class` merge, `...rest` spread and `ref` to the props, using the `WithElementRef<HTMLAttributes<...>>` pattern the primitives already use. Change no styling.
- [ ] **Step 4: Rerun.** Expected: PASS. Then run `bun run test && bun check && bun lint`.
- [ ] **Step 5: Commit.** Message: `feat(ui): generic components share the class/props/ref contract`.

---

### Task 6: shadcn CLI and docs

**Files:**

- Move: `components.json` → `packages/ui/components.json`. If the step 2 check fails, it stays at the root instead.
- Create, only if the CLI needs it: `packages/ui/tsconfig.json` with `paths` mapping `@brskins/ui/*` to `./src/*`.
- Create: `packages/ui/README.md`. Keep it short: the two layers, the import map from the spec's folder tree, how to add a primitive, and the component contract.
- Modify: `CLAUDE.md`

- [ ] **Step 1: Move the config and repoint its aliases.**
  - `git mv components.json packages/ui/`.
  - Aliases: `"ui": "@brskins/ui/primitives"`, `"utils": "@brskins/ui/utils"`, `"components": "@brskins/ui"`, `"lib": "@brskins/ui"`.
  - `tailwind.css` points to `src/theme.css`.
- [ ] **Step 2: Check that the CLI installs into the package.**
  - From `packages/ui`, run `bunx shadcn-svelte@latest add kbd`, or any component that isn't installed yet.
  - Expected: the files land in `packages/ui/src/primitives/kbd/` and import `@brskins/ui/utils`.
  - Then delete it: `rm -r packages/ui/src/primitives/kbd`, and restore any edited files with `git checkout`.
  - If it fails, fall back to spec decision 10: keep `components.json` at the root, point the aliases at the package paths, and repeat the check from the root.
- [ ] **Step 3: Update `CLAUDE.md`.**
  - In Architecture → UI, describe:
    - the `packages/ui` package and its two layers;
    - that `theme.css` holds the tokens;
    - that `$comp` now means app components only;
    - the `@brskins/ui/*` import paths;
    - that shadcn installs into the package.
  - Update the token file reference from `src/routes/layout.css` to `packages/ui/src/theme.css`.
- [ ] **Step 4: Verify.** Run `bun run test && bun check && bun lint && bun run build`. Expected: pass.
- [ ] **Step 5: Smoke-check in the browser.** Use the user's running dev server, or start it with `preview_start`.
  - Load `/`, `/skins`, a `/player/<osuId>` page and `/dashboard`.
  - Check: no console errors, icons render, a confirm dialog opens, and popovers and tooltips are styled.
  - Take a screenshot of each page for the PR.
- [ ] **Step 6: Commit.** Message: `chore(ui): shadcn CLI installs into @brskins/ui; document the package`. Tell the user before opening the PR.
