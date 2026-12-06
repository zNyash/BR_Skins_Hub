# @brskins/ui

BR Skins Hub's UI library: a Bun workspace package, consumed as source (no build step). The app's Vite compiles it and Tailwind scans it (`@source` in `src/routes/layout.css`), so an edit here shows up in the app right away.

## Layers

| Import                          | What                                                                                    | Lives in                 |
| ------------------------------- | --------------------------------------------------------------------------------------- | ------------------------ |
| `@brskins/ui/primitives/<name>` | shadcn-svelte primitives (button, dialog, select…)                                      | `src/primitives/<name>/` |
| `@brskins/ui/<name>`            | Generic components built on the primitives (card, popover, icon, confirm-dialog…)       | `src/components/<name>/` |
| `@brskins/ui/theme.css`         | Design tokens (`--hue`, layers, accent, radii, type scale, motion) and shared utilities | `src/theme.css`          |
| `@brskins/ui/utils`             | `cn`, `tv`, `WithElementRef` and friends                                                | `src/lib/utils.ts`       |
| `@brskins/ui/hue`, `.../dates`  | `clampHue`, `parseHue`; `formatDay`, `timeAgo`                                          | `src/lib/`               |
| `@brskins/ui/vite`              | `bundledIcons()`: serves `virtual:icons`, the icons used in the app and in this package | `src/vite/`              |

Everything is a named export: `import { Card } from "@brskins/ui/card"`, `import { Button } from "@brskins/ui/primitives/button"`, `import { askConfirm } from "@brskins/ui/confirm-dialog"`.

## Theming

Every color is a variable in `theme.css`. Override any of them after the import to restyle the whole app; setting `--hue` alone recolors everything.

## Adding a primitive

From this folder: `bunx shadcn-svelte@latest add <name>`. `components.json` and `tsconfig.json` point the CLI at `src/primitives/`. Restyle only the class strings, to the tokens.

## Adding a generic component

Make `src/components/<name>/` with `<name>.svelte`, an `index.ts` (`export { default as <Name> } from "./<name>.svelte";`) and its tests. Import primitives through `@brskins/ui/primitives/...` and sibling components through `../<name>`. Never import from the app (`$lib`, `$comp`, `$app`, `$convex`).

The contract, checked by `src/components/contract.svelte.test.ts`: a component with a single root element accepts `class` (merged with `cn`), forwards other props to the root, and exposes it as a bindable `ref`.
