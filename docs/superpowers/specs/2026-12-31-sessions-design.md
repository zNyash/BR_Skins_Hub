# Sessions

## Why

People should see where they're logged in, and be able to end one session or all of them.

## What it does

Settings gets a new section, **Sessions**, under Appearance. It isn't called "Devices" because on this site that means tablets and mice.

- **This device** comes first, in its own group. **Other sessions** follow, last used first. Nothing else logged in: that group is hidden.
- Each row shows the browser and system ("Chrome on Windows"), a rough place ("São Paulo, BR"), when it was last used (not on this device's row) and when it logged in.
- **Log out** on a row ends that session right away, with no confirm. On this device's row it's the same as the normal Log out.
- **Log out everywhere** asks first, then ends every session, this one too.
- A session that was ended is logged out on its next request. The next full page load shows a toast: "Your session ended. Log in again."
- Sessions still end 30 days after the login.
- Deleting your own page ends all your sessions. When staff delete a page, its player stays logged in.
- The Owner can end all of one person's sessions, from the "…" menu in the dashboard's player editor and from each Team row. It asks first. The Owner never sees that person's list. They can log in again, so it isn't a ban.
- Everyone logs in once after this ships.

## What we store

One row per login in a `sessions` table:

| Field             | Example         | Notes                                                            |
| ----------------- | --------------- | ---------------------------------------------------------------- |
| `osu_id`          | 123             | whose session it is                                              |
| `browser`, `os`   | Chrome, Windows | optional; the full user agent is never stored                    |
| `city`, `country` | São Paulo, BR   | optional; from Vercel's location headers, the IP is never stored |
| `last_used_at`    | timestamp       | saved at most once every 24 hours                                |

- The row's own `_id` is the session's ID, and `_creationTime` is the login date, so neither needs a field.
- One index, `by_osu_id`. Cleanup uses Convex's built-in creation time index.
- Saving `last_used_at` also replaces the browser and place. Only the latest is kept.
- A row goes away when its session ends. A daily Convex cron deletes rows older than 30 days, reading only those.

The privacy page (both languages, new date) says all of this, and also that we keep the time and result of each login, which `loginEvents` already does.

## How

### Login and logout

- The cookie's token holds only the session's ID. A token without one reads as logged out.
- `auth.login` adds the row in its own transaction and returns `session_id`. It also takes the ID of the session this browser already had, if any, and deletes that row, so logging in again doesn't leave duplicates.
- `/auth/logout` deletes the row, then the cookie. If the row can't be deleted, it answers with an error and keeps the cookie, and the button shows a toast. Both Log out buttons (site menu and dashboard) share one helper.

### Each request

- `hooks.server.ts` checks the signature, then calls `roles.viewer` with the session's ID. That same query reads the row, finds the person from it, and returns `null` when there's no row. It's still one Convex call per request.
- `roles.viewer` takes either a `session_id` or an `osu_id`. `osu_id` is for `bun run dev`, which has no session.
- No row: the hook deletes the cookie (with `COOKIE_OPTIONS`) and sets a `session_ended` login notice. A Convex failure is not "no row": it fails the request like today and never logs anyone out.
- `locals.user` gets `session_id` (`null` in dev). It's never sent to the browser with the page data.
- The query never reads the clock, so Convex can keep caching it. The hook compares `last_used_at` with the current time. When it's over 24 hours old, the hook starts `sessions.touch` next to the page's own work and waits for both. The mutation checks the 24 hours again, so parallel requests write once. If it fails, it's logged and the page still loads.
- UploadThing's two checks use `roles.viewer` too, through one shared helper.

### Endpoints

| Route                          | Does                                                            |
| ------------------------------ | --------------------------------------------------------------- |
| `GET /api/me/sessions`         | the person's own list, with `current` on this one               |
| `DELETE /api/me/sessions/[id]` | ends one; 404 unless it's theirs                                |
| `DELETE /api/me/sessions`      | ends all of theirs                                              |
| `DELETE /api/sessions/[osuId]` | the Owner ends all of someone's (new permission `sessions.end`) |

- Ending the current session also deletes the cookie, and the page goes home with a full load.
- None of these change the cached public pages, so they join the list in `cache-clearing.ts`.
- The acting person always comes from the session, never from the request body.

### The section

- It loads its own list when it opens, so normal pages cost nothing extra. It doesn't use the player page's data, so it can move to a Settings window that opens anywhere.
- While loading: rows of the same height, so nothing jumps. If it fails: a short message and Try again. In dev there's no "This device" group, only the Owner's real rows, if any.
- Missing browser: "Unknown browser". Missing place: "Unknown place".
- Nothing here waits for the save bar.
- Built from the existing `SettingsGroup`, `SettingsRow` and `askConfirm`. Buttons are 44px tall on phones.

### Reading the browser

A small function with a fixed list: Chrome, Edge, Opera, Firefox, Safari and Samsung Internet, on Windows, macOS, Linux, Android, iPhone and iPad. Anything else is unknown. Known limits: Brave says it's Chrome, and newer iPads say they're Macs.

## Shipping it

- Convex goes live a few minutes before the site, so the old site has to keep working against the new functions. `roles.viewer` still takes `osu_id`, `auth.login`'s new fields are optional and it still returns `session`, and `roles.roleFor` stays until a later cleanup.
- Keep the logins switch on that day, or only staff can log in again.

## Cost

- Each uncached `roles.viewer` call reads one more row, about 200 to 300 bytes (an estimate, to measure).
- Writes: one per login, one per logout, and at most one a day per session.
- Measure before finishing: the row's real size, and the hook's time before and after.

## Approaches

- **Where the list loads:** when the section opens (picked), or with every page. Loading it with the page saves a short wait, but costs reads on every visit for a screen people rarely open.
- **The session's ID:** the row's `_id` (picked), or a random ID of our own. Ours would need an extra field and index for the same result.
- **Saving last used:** once a day (picked), or on every request. Every request would be exact, but it's a write per click and it empties Convex's cache for that person each time.

## Tests

- A session with a row signs in. Without a row, with a bad ID, or with a token that has no ID, it doesn't.
- No row deletes the cookie and leaves the notice. A Convex failure does neither.
- Login adds a row, replaces this browser's old one, and adds none when logins are paused.
- Ending one: yours works, someone else's is a 404 and stays. Ending all leaves other people's rows.
- Last used, and the 30-day cleanup: each side of the limit.
- Deleting your own page ends your sessions; a staff delete doesn't.
- Only the Owner can end someone else's.
- Uploads are refused once the session has ended.
- Dev still signs in as the Owner with no session.
- Reading the browser: one real user agent per browser and system, plus an unknown one.
- Places with accents and broken encoding.

## Not in this

- **Settings on any page, for everyone.** It comes right after, in its own spec and PR. Until then, people without a player page can log out but don't see this list.
- Alerts about new logins, a log-everyone-out button, and bans.
- **Known limit:** a tab that's already open can keep showing the person's avatar after the session ended, until a full page load. Anything they try to save is refused.
