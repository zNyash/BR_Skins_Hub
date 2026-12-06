# UI library (`@brskins/ui`)

Settled through `/grill-me` on 2026-12-06.

## Why

`src/lib/components` mixes the generic UI kit with app components, which clutters `src/`. The goal is to move the generic part into its own package inside this repo, with two requirements:

- Changing a component or token there updates the app immediately.
- The whole look is driven by CSS variables, so a theme can restyle the app by overriding them.

This is the foundation for two later projects, each with its own spec:

- An admin **theme generator** with curves for lightness and chroma, per-token formulas and manual colors. It outputs CSS that overrides the defaults.
- **Per-visitor site themes**, which split today's "My color everywhere" setting into separate choices.

Neither is part of this spec.

## Goals

- **Package location:** a Bun workspace package, `@brskins/ui`, at `packages/ui`, in this repo.
- **Two layers, each with its own import paths:**
  - **Primitives** (the shadcn-svelte components): `@brskins/ui/primitives/<name>`.
  - **Generic components** built on the primitives: `@brskins/ui/<name>`.
- **Theme:** the package owns the design tokens. The app imports them and keeps only app-specific CSS.
- **Behavior:** the app looks and behaves exactly the same after the move.

## Non-goals

- Publishing to npm, a build step, or a `dist/` folder.
- A showcase page. A live component preview arrives with the theme generator.
- Changing how any token is computed. Theme work comes later.
- Moving the app into `apps/`.

## Anti-goals

The move fails, even if it technically works, if any of these happen:

- The package depends on Convex, app routes or app logic.
- A class that only the package uses silently disappears from the CSS.
- An icon that only the package uses is missing from the bundle.
- A package edit needs a rebuild before the app sees it.

## Decisions

1. **Repo shape.**
   - The app stays at the repo root.
   - The root `package.json` gets `"workspaces": ["packages/*"]`.
   - The package is `"private": true` at version `0.0.0`.
2. **Source-only.**
   - The package's `exports` point at raw `.svelte`/`.ts` files, and the app's Vite compiles them like its own.
   - `layout.css` gets an `@source` line pointing at the package so Tailwind scans it.
3. **Primitives.** `src/lib/components/ui/*` moves to `packages/ui/src/primitives/*`, imported as `@brskins/ui/primitives/<name>`.
4. **Generic components.** These move to `packages/ui/src/components/*`, imported as `@brskins/ui/<name>`:
   - `card`, `confirm-dialog`, `fade-text`, `hue-picker`, `icon`, `list-row`, `popover`, `relative-time`.
   - Generic components import primitives only through the public `@brskins/ui/primitives/...` paths.
5. **What stays in the app (`$comp`):**
   - `device-picker` (Convex types).
   - `links-editor` (`$lib/links`).
   - `search/*` (`list-query`).
   - `skin/*`.
   - `icons/i-osu-standard.svelte`.
   - **My call:** `avatar` stays too, because it builds osu! avatar URLs (`$lib/osu`).
   - **My call:** `page-heading` stays too, because it holds the BRSkinsHub title and SEO defaults.
6. **Tokens.**
   - `packages/ui/src/theme.css` holds:
     - the `:root` tokens and `@theme static` / `@theme inline`;
     - the type scale, radii and motion curves;
     - the base layer, scrollbar styles and `::selection`;
     - the generic utilities: `scroll-list`, `popover-trigger`, `no-scrollbar`, `trim`, `fade`, `shape-squircle`, `.corner-conditional`, `radius-*-inherit`, `duration-fast`/`duration-base`, `press`;
     - the reduced-motion and easing rules for `tw-animate-css`;
     - the tabs-indicator CSS.
   - **My call:** the `tw-animate-css`, `shadcn-svelte/tailwind.css` and Inter imports and the `dark` custom variant also move to `theme.css`, since the primitives need them.
   - `layout.css` keeps:
     - `@import "tailwindcss"`;
     - the `theme.css` import and `@source`;
     - `main`, `section` and `common-grid`;
     - the download-drop animation;
     - the page, navbar and profile-header view transitions.
7. **Icons.**
   - The icon Vite plugin, its `bundle.ts` and the `virtual:icons` type declaration move into the package. The plugin is exported as `@brskins/ui/vite`.
   - It always scans the package's own `src/`, plus the app directories it's given (default `["src"]`).
   - The `@iconify-json/*` sets and `@iconify/types` become package dependencies.
8. **Hue.**
   - `clampHue` and `parseHue` move to `@brskins/ui/hue`.
   - `pickHue` stays in `src/lib/hue.ts` and imports `clampHue`.
9. **Helpers that move with their components:**
   - **Utils:** `cn`, `tv`, `twMergeConfig` and the `With*` types become `@brskins/ui/utils`, and `src/lib/utils.ts` is removed.
   - **Confirm:** `confirm.svelte.ts` becomes `@brskins/ui/confirm`.
   - **Popover:** `popover.ts` becomes internal to the package.
   - **Dates:** **my call:** all of `dates.ts`, including `formatDay`, becomes `@brskins/ui/dates`, because the app uses `formatDay` too.
10. **shadcn CLI.** `components.json` moves into `packages/ui`, with its aliases pointing at the package, so `bunx shadcn-svelte add` installs primitives there. If the CLI can't work from the package, it stays at the root with aliases pointing into the package instead. Either way, the CLI must write into `packages/ui/src/primitives`.
11. **Dependencies.**

- Package dependencies: `bits-ui`, `tailwind-variants`, `tailwind-merge`, `clsx`, `@lucide/svelte`, `@iconify-json/lucide`, `@iconify-json/simple-icons`, `@iconify/types`, `tw-animate-css`, `@fontsource-variable/inter`.
- Peer dependencies: `svelte`, `tailwindcss`, `@sveltejs/kit`.
- The app keeps a dependency only if its own code imports it directly.

12. **Tooling.**

- No config files inside the package. The root `bun fmt`, ESLint, `svelte-check` and Vitest cover `packages/**`.
- `svelte-check` reaches the package through `kit.typescript.config`, which adds it to the include list.
- Vitest's `client` project adds `packages/**/*.svelte.test.ts` and its `server` project adds `packages/**/*.test.ts`.
- `bunfig`'s Tailwind class sorting keeps pointing at `layout.css`.

13. **Tests** move next to their components, and the `__tests__` harnesses move with them.
14. **Component contract.** Every generic component that renders a root element:

- accepts `class`, merged with `cn`;
- passes any other props through to that root element;
- exposes a bindable `ref`.

Components that don't do this yet are brought in line. `confirm-dialog` is exempt because it's a single global instance with no props. 15. **Delivery.**

- One PR from a fresh branch off `main`.
- Ordered commits: workspace and tokens/utils, then primitives, then icons, then generic components, then the contract, then the CLI and docs.
- Files move with `git mv`.
- `bun check`, `bun lint` and the tests pass after every commit.
- `CLAUDE.md` is updated: new aliases, the package, and `$comp` now meaning app components only.

## Folder structure (DX pass, after grilling)

```
packages/ui/
  package.json  components.json  README.md   # README: layers, import map, adding a primitive, contract
  src/
    theme.css                                # @brskins/ui/theme.css
    lib/          utils.ts hue.ts dates.ts   # @brskins/ui/utils | hue | dates (tests alongside)
    primitives/<name>/                       # @brskins/ui/primitives/<name>  (shadcn, generated)
    components/<name>/                       # @brskins/ui/<name>
      <name>.svelte  index.ts  *.test.ts  <harness>.svelte  <internal helpers>.ts
    vite/         index.ts bundle.ts virtual-icons.d.ts   # @brskins/ui/vite
```

- Every generic component has its own folder with an `index.ts` that uses **named exports**: `import { Card } from "@brskins/ui/card"`. This matches the primitives.
- A component's tests, harness and internal helpers stay in its folder:
  - `popover.ts` → `components/popover/place.ts`.
  - `confirm.svelte.ts` → `components/confirm-dialog/`.
- `askConfirm` and `ConfirmOptions` are exported from `@brskins/ui/confirm-dialog`. This replaces the separate `@brskins/ui/confirm` path from decision 9, so there's one import path per component.
- Exports map:
  - exact keys: `./theme.css`, `./utils`, `./hue`, `./dates`, `./vite`;
  - patterns: `./primitives/*` → `./src/primitives/*/index.ts`, `./*` → `./src/components/*/index.ts`.

## Left to the builder

- The exact `exports` map shape, as long as the import paths above work in Vite, `svelte-check` and Vitest.
- How imports are rewritten: by script or by hand.
