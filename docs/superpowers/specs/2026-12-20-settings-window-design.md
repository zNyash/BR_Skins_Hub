# Settings window

Project 1 of 3 in the settings and theme editor rework. Research and references:
[Settings Window Research](https://claude.ai/artifact/HxAf9TCycSkueMPozYvSci).

1. **Settings window** (this spec): the profile's Settings tab becomes a Discord-style window over
   the profile.
2. **Theme editor redesign** (own spec, later): the theme sheet rebuilt as a Figma-style panel, with
   an OKLCH picker, manual or curve layers and undo.
3. **Advanced themes** (own spec, later): raw import, a template download, "Download my theme" and a
   guide page, which is also the starting point for FAQ, Docs and changelog pages.

The visual design of the window is settled in mockups before it's built. No mockups exist yet, so
the plan starts with that step. This spec covers what goes where and how it behaves.

## Why

The Settings tab is a two-column grid of narrow cards (about 330 px wide at 1440 px), with uneven
heights, inside the profile's content column. It reads like five widgets, not a settings page. On
top of that:

- intensity disappears, with no explanation, when the theme editor opens or when the player has a
  theme;
- with the sheet open, the Theme card's hue picker and the sheet's hue picker are on screen at
  once, both driving the same value under two names ("Profile color", "Page color");
- the tab saves three ways: hue through the unsaved bar, Preferences and "Allow others to copy"
  the moment they're flipped, and the sheet through its own Save.

The goal is a settings area that works like one: real width, a list of sections, one way to save,
and a clear step from the easy color choices to the full theme editor.

## Goals

- The profile's Settings tab is replaced by a window over the profile: a sidebar of sections on
  the left, the chosen section on the right, Esc or a close button to close it. On phones it's full
  screen.
- Every setting is the same row: label and an optional one-line description on the left, the
  control on the right. Rows sit in groups under a small group title.
- One save rule for the whole window: every change previews at once and waits for one save bar at
  the bottom of the window, like Discord.
- Appearance holds the easy choices (hue, intensity) and manages the custom theme. "Edit full
  theme" closes the window and opens the theme sheet over the profile. Saving or cancelling the
  sheet closes it and brings the window back on Appearance.
- Intensity is always there and always works, with or without a custom theme, and only affects the
  page's layers and text.
- The window has a link (`?settings=<section>`), and the browser's Back closes it.

## Non-goals

- Redesigning the theme sheet itself. That's project 2; in this project "Edit full theme" opens
  the sheet as it is today.
- Presets or starting looks on Appearance. They'll come later; leave room for a group above Hue.
- Moving staff editing of other players' themes. Staff keep opening the sheet straight from the
  player's page, with no window. Unifying where staff edit things is a later roadmap card.
- The site-wide redesign with more borders. The mockups use today's tokens.
- New settings. The window holds what the Settings tab holds today.

## Anti-goals

- Two hue (or intensity) controls on screen at the same time.
- A control that disappears or changes meaning without saying why.
- Settings that save on their own next to settings that wait for the bar.
- Losing pending window changes by going into the theme sheet and back.

## Approaches considered

- **A. A window on the profile page, with a link (picked).** `?settings=<section>` opens it through
  SvelteKit shallow routing (`pushState` / `replaceState` with page state), so Back closes it, a
  section can be linked, and the profile stays mounted behind it. That's what lets changes
  preview on the real page and lets the sheet take over without a page load.
- **B. Its own `/settings/[section]` page made to look like a window.** Simpler routing, but the
  profile is gone. The page behind isn't the player's, so the Edit full theme step needs a page
  load and live preview on the profile is lost.
- **C. Keep the tab, widen the cards.** Least work, but fixes none of the problems above.

## What's in the window

Sections, in sidebar order. Group and section names are working names; the mockups settle the
final wording.

**Your page**

- **Links**: the links editor (today's Links card).
- **Visibility**: hide my page, delete my page (today's Your page card), as a danger group at the
  end of the section, set apart from the rest.

**Appearance**

- **Appearance**:
  - _Page color_ group: Hue, then Intensity (0–200 %, step 5, as today).
  - _Your theme_ group: one row for the custom theme. With no theme: "Build a theme" button. With
    a theme: "Edit full theme", "Let others copy it" switch, "Remove theme", and the "Based on
    <name>" credit when the theme was copied.
- **Other players' pages**: "My theme is my site theme" and "Replace other players' themes"
  (today's Preferences card), keeping the rule that the second needs the first and turning the
  first off clears the second.

Tab order leaves settings: the Tab order card is deleted, and tabs are reordered only by dragging
them on the tab bar in Edit mode, as today, on the profile's own save bar. Making the tabs look
more draggable in Edit mode is a later change.

Search at the top of the sidebar, as in the references, isn't needed with four sections. Leave it
out; the sidebar has room for it later.

## Visual design

Picked from the mockups ([Settings Window Mockups](https://claude.ai/artifact/6S1FVcwkKHETNSz75D7y24),
layout A, "Discord"):

- A large window, about 1040 × 700 px, capped to the viewport, on the overlay.
- Sidebar on the left, about 232 px, with small uppercase group headings (Your page, Appearance)
  and icon + label items; the current one sits a layer up.
- The content shows the section title, then groups: a small uppercase group title with an optional
  one-line description, and below it one block of rows, a layer up from the window, with thin
  dividers between rows. Each row has a label and an optional description on the left and the
  control on the right.
- A round close button with "ESC" under it, top right of the content.
- The save bar floats over the bottom of the content, a layer above it, and slides up when
  something changes.
- Visibility's group is the danger group: its title in the error color, Delete as an outlined
  error button.
- The flat, borderless rows of layout C were rejected: without the blocks, groups and rows read as
  one list and the hierarchy is lost.

## Behaviour

### Opening and closing

- The Settings button on the profile's tab bar (owner only, as today) opens the window on the last
  section used in this browser, or Links the first time.
- `?settings=<section>` opens the window on that section on load. An unknown section falls back to
  the first one. A visitor who isn't the owner gets the profile with no window.
- `?tab=settings` (old links) opens the window on the first section and rewrites the URL to
  `?settings=links`.
- Esc, the close button and Back close the window. Clicking outside the window does nothing, so a
  stray click can't lose anything.
- Opening the window doesn't touch the profile's own Edit mode. If the profile has unsaved
  edit-mode changes, they stay pending behind the window with their own bar, which is hidden while
  the window is open.

### Saving

- Every change in the window, switches included, is pending until the window's save bar is used.
  The bar shows as soon as anything differs from what's saved, and has Reset and Save.
- Changes preview at once wherever they're visible: hue and intensity recolor the page, and links
  show in the profile sidebar if the window leaves that part visible. A change with nothing to preview on this page (the two "Other players'
  pages" switches) just waits for Save.
- Saving the bar saves every pending section together and shows one toast. If one part fails, the
  bar stays with that part still pending and shows its error; the parts that saved stay saved.
- Hide my page and Delete my page aren't pending: they act right away after their confirmation,
  as today, because they already have their own confirm step.
- Remove theme is pending like everything else: the page previews the look without the theme
  (hue and intensity only) until Save.
- Switching sections inside the window keeps every pending change.
- Closing the window (Esc, button, Back) with pending changes is blocked: the window stays and the
  bar shakes once, like Discord. Leaving the page by a link is blocked the same way.

### Edit full theme

- "Build a theme" / "Edit full theme" closes the window and opens the theme sheet over the profile.
  The profile's own Edit mode isn't turned on. The window's pending changes are kept while the
  sheet is open.
- Pending hue and intensity carry into the sheet's draft, still unsaved.
- The sheet's Save saves the theme together with its hue and intensity (`/api/me/theme` and
  `themes.saveOwn` take `chroma_scale` too). Save or Cancel closes the sheet and reopens the window
  on Appearance, with the other pending changes and the bar still there. The hue and intensity the
  sheet just saved are no longer pending in the window.
- With Remove theme pending, the button reads "Build a theme" and the sheet opens on the site
  default. Saving the sheet replaces the pending removal (the new theme is what's saved). Cancel
  brings the window back with the removal still pending.
- While the sheet is open, the window's hue and intensity aren't on screen, so they're never shown
  twice.
- Shrinking the sheet to its pill and coming back keeps this flow: the window comes back only when
  the sheet is saved or cancelled.

### Intensity

- Intensity is shown and works with or without a custom theme.
- It scales the color strength of the layers and text only: the layer series (follow factor,
  fixed chroma or a chroma series), per-layer overrides, text and muted text. Accent, on-accent,
  status colors, overlay and aliases are left as they are, so buttons and errors stay readable at
  0 %. This is today's `scaleChroma` minus the accent, status, overlay and alias parts.
- With a custom theme, intensity applies on top of the theme's own colors, by the same rule.
  Hand-picked CSS colors (`kind: "manual"`) aren't scaled, since they have no chroma to scale.
  (Project 2's link icon decides per color whether it follows intensity; until then every derived
  layer and text color does.)
- Intensity is saved per player as it is today (`chroma_scale`), and the theme keeps its own
  values, so removing a theme or changing intensity never rewrites the other.
- Today a stored intensity is ignored when the player has a theme. So no themed page changes
  colors when this ships, a one-off migration sets `chroma_scale` back to 1 for every player who
  has a theme and a value other than 1.
- "Use this theme" copies the source player's intensity too, so the copy looks like the original.
- The sheet's draft uses the same intensity value. Project 2 adds an intensity control to the
  sheet; until then the sheet previews with the player's intensity.

### Phones

- Below the profile's phone breakpoint the window is full screen. Its first screen is the section
  list; tapping a section slides to it, with a back arrow to the list. The save bar sits at the
  bottom of the screen above the safe area.
- The theme sheet stays the bottom drawer it is today.

## Data

- No new tables or fields. `chroma_scale` stays where it is; the theme save and copy mutations
  start writing it, and one migration resets it for themed players (see Intensity).
- The look code changes so intensity applies on top of a theme and only to layers and text
  (`pickLook` / `lookStyle` in `src/lib/look.ts`, `scaleChroma` in `src/lib/theme/player-theme.ts`).
  This also changes the no-theme look: at intensity 0, the accent and status colors keep their
  color instead of going gray. OG share images use the same look code and follow.
- Players' saved hue, intensity, themes, links, tab order and preferences read exactly as before.

## Constraints

- The browser never talks to Convex; every save goes through the existing API routes
  (`/api/me/profile`, `/api/me/theme`, `/api/me/preferences`, `/api/me/page`).
- The page's existing unsaved-changes machinery (`src/lib/unsaved/`: `createDraft`,
  `registerEditor`, the guard and `UnsavedBar`) is what the window builds on. The window needs its
  own guard, separate from the profile's, so saving settings doesn't switch the profile out of Edit
  mode and the two bars don't mix.
- shadcn-svelte's Dialog is the base for the window (check the catalog before building anything
  custom), restyled to the Design System tokens. Layers follow the one-up rule: the window on the
  overlay, the sidebar and content on their own layers, rows one layer above their group.
- Spacing on the 4 px grid, same gap at every level.
- Every string through `t()`, in both languages.

## Left to the builder

- How the window keeps pending state while the sheet is open (keep it mounted and hidden, or keep
  the drafts outside it).
- Where the "last section used" is remembered (a cookie or local storage is fine).
- How the window's sections reuse the existing cards' logic (drafts, saves) while dropping their
  card frames.
- The exact phone breakpoint, matching what the profile already uses.
