# Settings on any page

## Why

Settings only opens over your own profile, so clicking it takes you away from what you were doing. People without a player page can't open it at all, so they never reach Sessions.

## What it does

- Settings opens over the page you're on, public pages and dashboard included, for everyone signed in. Closing it, or Back, leaves you on the same page.
- What is edited underneath stays as it was, unsaved edits included.
- Saving keeps the window open and doesn't move you. Deleting your page still logs you out and goes home.

### Sections

| Group      | Section          | What's in it                                                | Where it can be edited |
| ---------- | ---------------- | ----------------------------------------------------------- | ---------------------- |
| Your page  | Links            | as today                                                    | anywhere               |
| Your page  | Visibility       | hide, show, delete, as today                                | anywhere               |
| Your page  | **Colors** (new) | color, intensity, theme: the top half of today's Appearance | only on your profile   |
| (no title) | Appearance       | my color across the site, when I visit others, Animations   | anywhere               |
| (no title) | Sessions         | as today                                                    | anywhere               |

Without a player page there is no "Your page" group, and Appearance shows only Animations.

### Colors away from your profile

You need to see colors change live, so Colors away from your profile shows one line and a button instead of the controls:

> Colors are edited on your page, so you can see them change.
> **[Edit on my page]**

The button opens your profile with Settings on Colors. Nothing moves you until you click it. Back from there returns to the page you came from.

### Unsaved changes

- With unsaved changes in the window, closing it, Back, Edit on my page and logging out shake its save bar, as today.
- With unsaved edits on the page underneath, whatever would leave that page (Edit on my page, deleting your page, logging out) closes the window first and shakes that page's bar, so you can see what's blocking.
- While the window is open, the bar of the page underneath is hidden, in the dashboard too.

### Opening it

- The account menu on the site and in the dashboard opens it in place, for everyone signed in. It goes to the last section you used; phones start on the section list, as today.
- The Settings buttons on your profile work as today.
- `?settings=<section>` opens it on any page, so a reload keeps it open. It always opens _your_ settings. Signed out, it does nothing. A section you don't have opens the first one you do.
- Old links keep working: `/player/<you>?settings=links`, `?settings=appearance` and `?tab=settings`.

### Loading

- The window opens right away. Links and Visibility show placeholders of the same size until their data arrives, and a "Try again" if it fails. On your own profile the data is already there, so there is no wait.
- The window's code is a separate file, fetched when the account menu or the profile's menu opens, so it is usually ready by the click. Other visits never download it.

## Approaches

1. **One window in the root layout, loaded on demand (chosen).** One place covers the site and the dashboard. The root layout only gets a few lines that check whether Settings is open.
2. **The window mounted in the public layout and again in the dashboard's.** Same result with two hosts to keep equal, and pages outside both would miss it.
3. **A `/settings` page of its own.** The simplest to load, but it leaves the page you're on, which is what this is fixing.

## How

- The `settings/` folder moves from the profile route to `src/lib/settings/`, since it no longer belongs to one page. Opening it lives in a small file without UI, so menus don't pull the window in.
- **Host:** a small component in the root layout imports the window the first time a section is open. The window starts fresh on each page, so drafts never carry from one page to another.
- **Data:** a new Convex query, `players.ownSettings`, returns only the name, links and hidden state. `getOwn` reads every skin and who else uses it, which is too much for this. It is served by `GET /api/me/page`, only when the window opens away from your profile.
- **After a save:** only the signed-in user's data, the window's own data and your profile (if you're on it) reload. Today everything on the page reloads, which over the dashboard would read all its lists again. Dashboard lists show a hidden page the next time they load.
- **Colors** is the only section tied to the profile: its draft, the live preview and the theme editor hand-off exist only there. The theme editor itself doesn't move. Closing it returns to Colors instead of Appearance.
- **Leaving:** the window asks the guard of the page underneath before doing anything that navigates.
- New texts in English and Portuguese. No schema change and no migration. The new query is an addition, so it is safe to deploy before the site.

## Not included

- Moving the theme editor to other pages.
- The "Settings window deferred minors" card, apart from what this touches anyway.

## Testing

- Unit: which sections each person gets, the fallback for a section they don't have, the addresses, and the leave check with edits in the window, underneath, and both.
- Convex: `ownSettings` returns only its three fields, and nothing for someone without a page.
- Browser, at 1280, 375 and 320 px: open from the players list, a skin, someone else's profile and the dashboard; Back, reload and save on each; Colors away and the trip to the profile; the theme editor and back; unsaved edits underneath; an account without a page; slow and failed loading.
- Measured before and after: JavaScript on a public page that never opens Settings (target: under 1 KB more, compressed), Convex reads on opening and saving, and time from click to open.
