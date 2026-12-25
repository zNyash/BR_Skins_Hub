# List entrance and image loading

Date: 2026-12-25

## Why

On the players list, cards appear at once and their covers arrive a moment later, one by one, so the page pops in pieces. The cards should come in as a group, in rows, already in each player's colors, which also gives the covers time to load. Covers already in the browser's cache should simply be there, and an avatar a player changed should show the new one instead of a month-old copy.

## What changes

### 1. Cards come in by rows

Lists: the players list (with Recently active as its first row), the skins grid (`/skins`) and a profile's Skins tab.

- Each card fades in and rises 8px. A row starts about 50ms after the row above it; rows are 3 cards wide on desktop, 2 on tablets, 1 on phones (the `common-grid` breakpoints).
- Only the first screenful is staggered, about 8 rows. Cards below that start with the last staggered row, so they are already in place when scrolled to.
- Reduced motion: a fade only, no rise.
- The animation is CSS, so it starts with the server-rendered page, before the app's code runs.

When it plays:

| How the page is reached                                          | Entrance                       |
| ---------------------------------------------------------------- | ------------------------------ |
| Full page load (typing the address, reload, a link from outside) | Yes                            |
| A link from another page of the site                             | Yes                            |
| Back or Forward                                                  | No                             |
| Typing in the search, clearing it, changing a filter             | No                             |
| Switching profile tabs (Setup to Skins)                          | No                             |
| A player's row morphing into their profile, or back              | No: the morph owns that motion |

Cards added to a list after its entrance (search results, a skin added in edit mode) appear without it.

### 2. Covers

- While a cover downloads, the card shows the player's hue tint (already shipped in `381619d`), and the cover fades in when it arrives.
- A cover the browser already has shows as part of the card's entrance, with no second fade. Today a cached cover waits for the app's code before fading in, which is the "still weird" moment; the change is to assume it's there and only hide it when the app finds it isn't loaded yet.
- No cache of our own: osu! covers are cached by the browser for 28 days, and a new cover has a new address, so an update replaces the old one by itself.

### 3. Avatars that update

- osu! avatars are served from `a.ppy.sh/<id>`, cached for 31 days, so a changed avatar can stay old for visitors for up to a month.
- Each login saves osu!'s own avatar address, which carries a version (`a.ppy.sh/<id>?<version>.png`), next to `cover_url` on the player (`avatar_url`, optional).
- Avatars use the saved address when there is one, else the plain one. A player's new avatar shows for everyone after their next login; players who haven't logged in since keep the plain address.

## Out of scope

- A service worker or any app-level image cache.
- Entrance animations anywhere else (dashboard lists, setup cards).

## Checks

- Players list, `/skins` and a profile's Skins tab: rows come in one after another on a full load and when arriving by a link; nothing plays on Back, search or tab switches; the row/profile morph still works both ways.
- Reduced motion: fade only.
- Reload with covers cached: covers appear with their cards, no tint flash. With covers blocked: the hue tint, then nothing breaks.
- After logging in, the player's `avatar_url` is saved and the avatar uses it.
