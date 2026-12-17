# Automatic profiles for Brazilian players

Roadmap card `js79ft98yeyaf13t22zwwe0yj98m9ym0`: "All players that have the BR flag will have a profile".

## Goal

A Brazilian osu! player who logs in and has no page gets one made for them, so admins no longer add every player by hand. Because that opens the site's player features (own skins, skin requests) to anyone with a BR flag, this also puts barriers against fake accounts and request floods in front of it, and gives the Owner switches to stop it.

Later, out of scope here: spam from logged-in users (its own card) and site analytics (its own card). This work records login events now so that card starts with history.

## Who gets a page

On every login, `auth/callback` passes the osu! profile to one Convex mutation that decides. A page is made when all of these hold:

- No player row exists for that osu! id. A deleted row (by anyone) blocks it: deleted stays deleted.
- `country_code === "BR"`.
- Not `is_bot`, not `is_restricted`.
- `join_date` at least 1 year ago.
- Play time of at least 20 hours (`statistics.play_time`, the account's main mode).
- Plays in at least 6 different months (`monthly_playcounts` entries with a count above 0).
- Automatic profiles are switched on (see Owner switches).
- Fewer than 25 pages were made automatically in the last hour.

"First login" means any login without a page, so someone who logged in before (and had no page) gets one on their next login once they pass.

The country and activity values come only from the profile osu! returns to the server during OAuth. Nothing from the browser counts.

Admin-added players (`POST /api/players`) skip every check, as today.

### What the player sees

- **Page made**: they land on their new profile instead of where the login started, and get a welcome inbox message pointing at the edit mode and the Setup tab.
- **Failed a check**: login works as usual, no page. A one-time toast after the redirect says what a page needs (BR flag, account a year old, 20 hours played, 6 months of play). Bots and restricted accounts get the same generic note.
- **Hourly cap hit or automatic profiles paused**: login works, no page, a toast says pages are paused for now and to log in again later. The next login after that tries again.
- **Self-deleted page**: a toast says the page was deleted on that date and can be brought back by messaging the Owner (link to the Owner's osu! profile) until 30 days after the deletion.

The toasts are carried by a short-lived cookie that the callback sets and the next page load reads and clears.

## Hidden while empty

The players list (`/`) and its search show only players whose page has something on it: at least one visible skin or any filled setup field. This applies to every player, admin-added ones too. The page itself stays reachable at `/player/<osuId>`. The player's own navbar link to their page works as always.

## Player settings: disable and delete

Two new controls at the bottom of the profile's Settings tab, in a "Your page" card.

**Disable page.** Hides the page: visitors get the normal "player not found" page and it leaves the list. The player still sees it, with a "Your page is hidden" banner and a "Show my page" button. Staff see it in the dashboard players list marked Hidden. Turning it back on is instant. Stored as `players.disabled_at`. Every public read path treats a disabled player like a deleted one; the profile load uses a server query so the owner of the page still gets it.

**Delete page.** Two steps: a confirm dialog that states the 30-day window, then a second dialog where they type their osu! username. It soft-deletes the player with `deleted_by` set to their own osu! id and `deleted_self: true`. Their skins on the page, setup and links stay in the row in case it comes back.

- The Owner's Deleted page shows "Deleted by the player" for these, and the date it will be deleted for good.
- Only the Owner restores it. Logging in again never recreates it.
- The player is told 30 days. The real limit is 60: a daily cron hard-deletes self-deleted players 60 days after `deleted_at`, through the same code as the Deleted page's "delete for good". Players deleted by staff are never auto-purged.

## Owner switches

A "Sign-ups" card on the dashboard home, visible to the Owner only, with:

- **Automatic profiles** on/off. Off = no page is made on login; everything else works.
- **New logins** on/off. Off = the callback refuses to start a session for anyone who isn't staff (Moderator and up) and sends them back with a "logins are paused" toast. Existing sessions keep working.
- Pages made automatically in the last hour, out of 25.

Both switches live in a new single-row `siteSettings` table. The login check runs after osu! answers (the role isn't known before), so a paused login still makes the round trip to osu! but never gets a session.

When the hourly cap turns someone away, the Owner gets one inbox message per clock hour saying the cap was hit.

## Login protection

- `/auth/callback` gets a per-IP rate limit (in-memory, like the existing ones: 10 per minute). Over it, the request redirects to `/auth/login` without calling osu!.
- A missing, replayed or mismatched OAuth state or code keeps redirecting to `/auth/login`, with no error details (as today).
- The in-memory limiter only slows a single instance; the hourly cap and the switches are the real backstop because they live in Convex.

## Login events (for later analytics)

A new `loginEvents` table, one row per successful OAuth login: `osu_id`, `at`, `first` (no earlier event for this osu! id) and `outcome` (`existing_player`, `created`, `no_page_checks`, `no_page_capped`, `no_page_paused`, `self_deleted`, `blocked_paused`). The hourly cap counts `created` rows from the last hour through an index on `(outcome, at)`. No UI reads it yet besides that count. Route-hit metrics are not part of this.

## Inbox

`inbox.kind` gains `profile_created` (to the player) and `signup_cap_reached` (to the Owner); `skin_name` becomes optional since these have none. The bell renders both.

## Tests

- The page decision as a pure function in `convex/lib/autoProfile.ts`: each check passing and failing, the month count, the cap edge (24 vs 25), deleted and disabled rows.
- Convex tests for the mutation: creates once, never twice; respects both switches; writes the right login event; the Owner's cap message is sent once per hour.
- Self-delete: the second step needs the exact username; the purge cron removes only self-deleted rows older than 60 days.
- The list filter: an empty player is left out, one skin or one setup field brings them back, a disabled player is left out.
