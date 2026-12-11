# Player row → profile morph — design

Roadmap card: "Better transition between pages" (Planning).

## Why

Page changes should feel fluid and helpful: when you click a player on the players list (`/`), you
should see that row _become_ the profile instead of the page swapping. The avatar grows into the
big one, the name slides into the page title, the row's cover becomes the banner. It keeps your eye
on what you picked.

## Goals

- Player row → profile: avatar, name and cover morph into the profile header's avatar, title and
  banner.
- Back (profile → list): the reverse morph into the same row.
- Quick and quiet: about 300ms, ease-out, in line with the rest of the site's motion.

## Non-goals (follow-ups)

- "Used by" avatars on skin cards → profile.
- Skin card → skin page (cover into the skin page header).
- Any change to the dashboard's transitions.

## Anti-goals

- A morph that slows down clicking through many profiles in a row.
- Two players blending into each other (profile → another profile).
- Breaking what exists: the steady navbar, the header staying put on tab switches, the 100ms
  fallback that never blocks a navigation.

## Constraints

- Builds on the existing View Transitions setup: `onNavigate` in `src/routes/+layout.svelte`,
  motion in `src/routes/layout.css`, `transitionKind` in `src/lib/transition.ts`.
- A `view-transition-name` must be unique on the page at snapshot time, so only the clicked row
  (or, on Back, the matching row) carries the names, never the whole grid.
- `ListRow` lives in `@brskins/ui` and must not learn about players; the names come from the app.
- The transition starts after the profile's `load()` finishes. Hover preload is already on
  site-wide (`data-sveltekit-preload-data="hover"` in `app.html`), so the data is usually ready
  by the click.
- Svelte 5 runes, Tailwind classes, colocated tests for any logic in plain `.ts`.

## Approaches

1. **Native View Transitions with shared names (picked).** Give the clicked row's avatar, name and
   cover the same `view-transition-name`s the profile header uses; the browser animates each pair
   between the old and new spots on the GPU. Builds on the transition every navigation already runs.
2. **Hand-written measuring and animating of copies.** Works in every browser, but would fight
   the View Transition already running on every navigation, and would have to hold the old page
   on screen during loading itself.
3. **Svelte `crossfade`.** Only works inside one component tree; the list is unmounted before the
   profile mounts. Ruled out.

## Design (as decided)

- **Which link:** only player rows on `/` → `/player/[osuId]`, plus Back from that profile to `/`.
- **Names:** three shared names, e.g. `player-avatar`, `player-name`, `player-cover`.
  - Profile header: the avatar, the `<h1>` and the banner box get them always (they're unique on
    that page). The header's current single `profile-header` name is split up or kept on a
    wrapper so tab switches still leave the header still.
  - Players list: only the row for the player being navigated to (forward) or from (Back) gets
    them, and only for the duration of that navigation.
- **Banner (C1):** grows from the row's box to the banner's box, fading from the row's 20%
  strength to full; the image keeps its crop while resizing (`object-fit: cover` on the
  transition snapshots), so it never stretches.
- **Name (C2):** moves and scales from row size to title size. The row's skin count and setup
  icons just fade out with the old page.
- **Rest of the profile (C3):** the tabs and sidebar start rising in about 80ms after the header
  starts moving.
- **Back (Q2):** the reverse morph, only when the matching row is on screen after the list is
  restored; if it was scrolled away or filtered out by the search, the normal fade plays.
- **Profile → another profile, tab switches (C5):** today's dissolve, no morph.
- **Phones (C6):** same morph.
- **Reduced motion (C6):** a plain crossfade, no morph.
- **No View Transitions support (C7):** pages switch as today.
- **Timing (Q3):** about 300ms ease-out for the morphing pieces.

## Left to the builder

- How the names reach the clicked row (e.g. set in `onNavigate` by finding the link whose `href`
  matches the target URL, or a per-row flag), and how they are cleared after the transition.
- Making Back work with scroll restoration: the matching row must be laid out (and scrolled into
  its restored place) before the new snapshot is taken.
- Exact keyframes and whether the avatar's squircle shape and rounded corners need special
  handling during the scale.
- Testing: `transitionKind`-style helpers (which navigations get the morph) as plain `.ts` with
  colocated tests; the visual check in the browser.
