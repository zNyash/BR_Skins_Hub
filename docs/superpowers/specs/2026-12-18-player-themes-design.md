# Player themes

Date: 2026-12-18. Roadmap card: "Per-visitor site theme" (Ideas, under "Personal site theme").

## Why

The theme generator (`/dashboard/theme`) is staff-only, and its output is pasted over `tokens.css` to change the site default. Players can only pick one hue for their page, and "My color everywhere" does too much. The goal is for every player to build their own color theme with the generator, so that:

- everyone who visits their page sees it;
- they can make it their own site theme, seen only by them;
- they can also make it replace other players' themes, again only for them.

## Goals

- Players edit **every color** the generator controls: each layer on its own, text, accent, status colors, overlay, aliases, chroma, plus the readability (contrast) report. It's flexible enough for an unevenly spaced theme like Gruvbox.
- Players without a full theme still pick a hue and, new, an **intensity** (chroma).
- Two viewer toggles take the place of "My color everywhere":
  1. **My theme is my site theme**: pages that don't belong to a player (players list, skins, dashboard…) use your look.
  2. **Replace other players' themes**: other players' pages also use your look.
- A theme's owner can allow copying. Then visitors see **Use this theme** on that profile, which copies it onto the visitor's own profile.
- The Owner (and Admins, see Decisions) can open any player's theme and edit it as if they were that player.
- The editor sits **on the player's real profile**: a side panel on desktop, and on phones a drawer that shrinks to a handle so they can look at the page and reopen it.

## Non-goals

- Radius and motion. Player themes are colors only; radius and motion stay the site's.
- Blocking unreadable themes. It's the player's page and the player's responsibility. The editor warns and never blocks.
- A theme gallery or browsing themes outside profiles.
- Changing the site default flow. `/dashboard/theme` stays the Owner's tool for `tokens.css`.

## Anti-goals

- Pages must not flash from the site colors into the player's colors. Themes are applied in the server-rendered HTML.
- No extra Convex load worth noticing. Themes never ride along with the players list (that table is loaded whole and cached), and no new Convex call is added to every request.
- A theme must never be able to inject CSS. Only values the server re-emits from parsed numbers reach the page.

## Approaches

- **A. A `playerThemes` table, applied by the server (chosen).** Theme data lives in its own table, one row per player. The server turns it into CSS variables and the root layout writes them into the page. The players list stays light, and nothing flashes. Chosen, partly to keep Convex usage down.
- B. The same table, storing finished CSS made at save time. Renders slightly cheaper, but the editor still needs the source data, and any change to the format or to how colors are worked out would mean rebuilding every stored copy.
- C. The theme on the `players` row, applied in the browser. Least code, but the page flashes from the site colors to the player's, and every player row gets heavier in the list.

## Data

New table `playerThemes`:

- `player_id` (index `by_player`), one row per player at most.
- `theme`: a **player theme** (see Format).
- `copyable: boolean`, default `false`.
- `copied_from: optional Id<"players">`, set by a copy and cleared by the first save after it.
- `updated_at`, `updated_by` (osu id of whoever saved it; the player or a staff member).

`players` gets `chroma_scale: optional number` (the intensity for players without a theme, 0–2, missing = 1). It's tiny, so it can sit on the row the list already reads.

`authUsers` gets `replace_others: optional boolean` (missing = off). Toggle 1 keeps the existing `site_hue_off` field (missing = on), so no migration is needed. Only the label changes.

When a player is deleted for good (Owner's Deleted page, the self-delete purge cron), their `playerThemes` row is deleted too. Soft delete leaves it alone, since a deleted player has no page.

### Format

A player theme is the generator's `Theme` without `radius` and `motion`, with its own `version: 1`. Import accepts a full generator theme JSON and drops those two fields. The valibot schema is the generator's own (`theme-json.ts`), reused. Hand-picked colors already have to pass `parseColor`, and every emitted value is re-formatted from parsed numbers (`tokenCss`), so no raw string from a player ever reaches the CSS. There's a size cap on the request body (e.g. 32 KB) in the API route.

## How a look is chosen

A **look** is one of:

- a player theme plus a hue;
- a hue plus an intensity, with no theme (the site default theme, its chroma scaled by the intensity);
- the plain site default.

A player's own look is their theme if they have one, otherwise their hue and intensity, otherwise the site default.

For each page (this replaces `pickHue` in `src/lib/hue.ts`, colocated tests):

1. An unsaved editor draft being previewed wins (as `huePreview` does today).
2. On player P's profile: if the viewer is logged in, has toggle 2 on and has a look of their own, the viewer's look. Otherwise P's look. A P with nothing gets the site default, never the visitor's look (as today).
3. Anywhere else: the viewer's look if toggle 1 is on, else the site default.

Toggle 2 can only be turned on while toggle 1 is on. Turning toggle 1 off turns off toggle 2. Logged-out visitors get the site default, plus each player's look on that player's page.

## Applying it

- The color logic (`model`, `resolve`, `color`, `bezier`, `emit`, `contrast`, `apca`, `theme-json`, `default-theme`) moves from `src/routes/(admin)/dashboard/theme/` into a shared place (e.g. `src/lib/theme/`), with its tests. The dashboard page and the player editor both import it. A `colorDeclarations(theme)` (the palette and alias part of `themeDeclarations`) gives the variables a player theme sets.
- The server builds the declarations. The viewer's own look comes back from the existing `auth.getUser` call (it already reads the player row; it adds the `playerThemes` read), so no new call is added per request. The profile owner's look comes with `players.get` / `players.getOwn`, which the profile page already makes and caches for 5 minutes. `players.list` never includes themes.
- The root layout extends today's `html:root { --hue }` style tag with those declarations. `themeColor` (the browser bar color) follows the chosen look.
- Saves go through API routes, which already clear the server cache (`hooks.server.ts`), then `invalidate("app:player:<osuId>")`, plus the root layout's dependency for the viewer's own look.

## API and Convex

All writes follow the usual pattern (`requireUser` / `requirePermission` → `parseBody` → `mutateAsServer` → 204), body spread first so it can't override the actor.

- `PUT /api/me/theme`: save your theme (theme and copyable). It clears `copied_from`.
- `DELETE /api/me/theme`: remove your theme, back to hue and intensity.
- `POST /api/me/theme/copy` `{ osu_id }`: copy that player's theme onto yours. Convex checks the source is public (`isPublic`) and `copyable`, and that you have a page. Your existing theme is replaced (the client asks first).
- `PATCH /api/me/preferences`: gets `replace_others` next to `use_my_color`. Intensity is saved with the hue wherever the hue is saved today.
- `PUT|DELETE /api/players/[osuId]/theme`: staff editing a player's theme. Needs the new permission `themes.edit` (`PERMISSIONS`, lowest role `admin`), checked in the route and again in a `staffMutation("themes.edit")`.

## Editor

- **Theme card** in profile Settings (next to Preferences): the hue for everyone, intensity only while there's no theme (a theme has its own chroma controls, and intensity never applies on top of one), an **Edit theme** button, **Remove theme** when there is one, the **Allow others to copy** switch, and "Based on X's theme" while `copied_from` is set.
- **Edit theme** opens the editor on the profile page itself, so the page behind it is the live preview. On desktop it's a side panel. On phones it's a bottom drawer with a handle: dragging it down or tapping it shrinks the drawer to a small pill at the edge, and tapping the pill reopens it. Follow the gestures and drag rules in memory.
- Contents: the generator's color groups (Layers, Text, Accent, Status, Overlay, Aliases), their controls (curves, per-layer overrides, hand-picked colors), the hue strip seeded with the player's hue, and the contrast list as warnings. Actions: Save, Cancel, Reset to site default, Import JSON, Export JSON. No Copy CSS.
- The editor and its draft live at the profile-page level, not inside the Settings card. They stay open while the player switches tabs (About, Setup, Settings), so the theme can be judged on real content. The draft is applied to the page through the same preview path as `huePreview`. Only leaving the profile counts as leaving with unsaved changes, and that asks first.
- The hue strip edits the player's hue. Save writes it to `players.hue` along with the theme. Export JSON includes the hue, and Import applies it to the draft, so an imported theme looks the same as the exported one.
- Saving with failing contrast pairs shows one notice ("some text may be hard to read") and saves anyway.
- Staff with `themes.edit` see **Edit theme** on any player's profile. It opens the same editor, which saves through the staff route.

## Copying

- **Use this theme** appears on a profile when the theme is `copyable`, the visitor is logged in, has a page, and isn't the owner. If the visitor already has a theme, a confirm dialog asks first.
- A copy also takes the source player's **hue** (written to the copier's `players.hue`), so it looks the way the visitor saw it. The confirm dialog says the hue changes too. The copier's `chroma_scale` is left alone, since it only applies without a theme.
- A copy is a snapshot. Later edits or deletion of the original never touch it.
- The credit "Based on X's theme" shows in the copier's Theme card and as a small line on the copier's profile until their first save. If X is no longer public, the credit is hidden.

## Decisions (my calls the user can still overturn)

- `themes.edit` goes to Admins and up, not only the Owner.
- Intensity is one slider that scales every chroma in the site default theme (status colors included), and it's only used when there's no theme.
- The editor stays open across profile tabs.
- Toggle 1 starts on (as "My color everywhere" does today); toggle 2 starts off.
- The dashboard counts as "not a player's page", so toggle 1 covers it.
- The credit line on the copier's profile disappears at their first save.

## Left to the builder

- Exact file names in `src/lib/theme/`, and how the generator's components are split between the dashboard page and the editor panel.
- The i18n keys (en + pt).
- The drawer's sizes and snap points, within the 4px grid.
- Tests: the look rules, the player-theme schema (it drops radius and motion), and Convex permission and copy checks. Keep them lean.
