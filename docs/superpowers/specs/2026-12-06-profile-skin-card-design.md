# Profile skin card: main, mod tags, hidden, and profile views

Worked out with the user on 2026-12-05/06 during the UI critique experiments (`exp/ui-critique`),
over three rounds on a throwaway mockup page (`/mockups/profile-card`, deleted after the build).

## Why

On a player's page the skin card wastes space: there are no "used by" avatars there (every skin is
this player's), so under the title sits only the download count. Players also want to say which
skins are their mains and what mods they use each one for, and the profile views the site already
counts are shown nowhere.

## Goals

- A **separate profile skin card** (the `/skins` card stays as it is).
- Per player × skin, set by the player on their own page in Edit mode:
  - **Main** (several skins can be main),
  - **Mod tags**, from a fixed osu! list,
  - **Hidden** (today only admins set it, in the dashboard).
- Fill the card's empty space with data that already exists: author, last updated, how many other
  players use the skin.
- Show the **profile view count** on the player's page.

## Non-goals

- Dashboard controls for main/mods (later, if needed). Admins can already use Edit mode on any
  profile.
- Skin variants (a skin family with shared UI and different gameplay). A different feature.
- Skin view counts (only player views are tracked).
- The per-player note on a skin ([[player-skin-description-idea]]); leave room, don't build.
- Sorting mains first: the order stays the player's own (they can drag mains to the front).

## Approaches (picked: 1)

1. **The player sets it on their own profile, in Edit mode, through a "⋯" popover on each card.**
   Fits "player-maintained profiles"; admins reach it too, since Edit mode works for them on any
   profile.
2. Admins only, in the dashboard next to Hidden. Least work, but players must ask for every change.
3. Both. Deferred.

## The card (layout "D" + tag style "2")

```
┌──────────────────────────────┐
│ [HD][DT]                     │  ← mod tags, top-left over the screenshot
│        screenshot carousel   │
├──────────────────────────────┤
│ zdryash              [★ Main]│  ← title (1 line, truncated) + Main badge
│ nyash · Jul 2026    👥+2  ⬇137│  ← author · updated (truncates) | others | downloads
└──────────────────────────────┘
```

- **Mod tags:** inverse style: opaque light tag (`--text` background, `--surface` text), 11px mono
  bold, `rounded-sm`, with a hairline dark edge and a small drop shadow
  (`0 0 0 1px oklch(0 0 0 / 0.5), 0 1px 3px oklch(0 0 0 / 0.6)`) so it reads over dark and bright
  screenshot areas. Order as the fixed list below.
- **Main:** the existing accent `Badge` (`h-5 rounded-sm`, star icon + "Main") on the right of the
  title row.
- **Second row:** "author · Mon YYYY" (`updated_at`, else creation) truncates first; then a people
  icon + "+N" for the other players using the skin (tooltip lists their names; hidden when N = 0);
  then the download count. "+N" and downloads never truncate.
- **Hidden** skins keep today's look (dimmed image, eye-off badge) when "Show all skins" is on.
- The whole card stays one link to the skin page, as today.

## Edit mode: the "⋯" popover

- Only in Edit mode (owner or admin). A solid `bg-layer-2` "⋯" button top-right on the image opens
  a popover (shadcn/bits-ui) with:
  - **Main skin** switch,
  - **Hidden** switch ("Hide from my page"),
  - **Mods I use it for**: seven toggle buttons NM EZ HD HR DT HT FL (several allowed).
- Each change saves at once (optimistic, reverts with a toast on failure), then reloads the
  player (`invalidate("app:player:<osuId>")`).
- The drag handle (top-left, Custom order only) and the "⋯" button (top-right) don't overlap.

## Profile views

- A muted caption line in the profile header under the name and the "aka" line:
  "1,234 profile views" (`players.views`, already counted once per visitor). Hidden when 0 or
  missing.

## Data

- `playerSkins` gets two optional fields next to `position` and `hidden`; missing = not main / no
  mods, so no migration:
  - `main: v.optional(v.boolean())`
  - `mods: v.optional(v.array(v.union(v.literal("NM"), v.literal("EZ"), v.literal("HD"),
v.literal("HR"), v.literal("DT"), v.literal("HT"), v.literal("FL"))))`
- `players.get` returns per skin: `main`, `mods`, and `others` (`{ osu_id, name }[]` of the other
  players using it, via the `by_skin` index).
- Writes: a new `serverMutation` `players.updateSkin` `{ actor_osu_id, id, skin_id, main?, mods?,
hidden? }`, owner-or-admin checked inside Convex exactly like `updateSetup`; 404 when the player
  doesn't use that skin.
- API: `PATCH /api/players/[id]/skins/[skinId]`, same pattern as `/api/players/[id]/setup`
  (requireUser → owner-or-admin → `parseBody` with a valibot schema → `mutateAsServer` → 204;
  session ids spread last).

## Constraints

- Built on `exp/ui-critique` like the other experiments; nothing committed until the user asks.
  Schema change goes to the dev Convex deployment (`bunx convex dev`).
- Logic in plain tested modules (e.g. a mods normaliser/orderer, the caption builder), components
  thin. Svelte 5 runes, shadcn primitives, Design System tokens, 4px grid.
- Reduced motion respected for any popover motion (shadcn default).

## Left to the builder

- Popover anchoring/size on phones; whether the "⋯" button shows on hover only (desktop) or always
  (always in Edit mode is fine).
- Exact file names (e.g. `components/profile-skin-card.svelte`, `skin-options.svelte`).
- Test split between `convex/*.test.ts`, route helpers and component tests.
