# Dashboard filter chips and simple delete confirm

## Why

Two annoyances on the dashboard:

- Deleting a player, skin or device makes you type its name. That's slow for something you do often, and deletes are soft anyway (the Owner can restore from Deleted).
- The list filters above Players, Skins and Devices are underline tabs that pick one at a time, and they write `is:` tokens that only the dashboard knows. They should be chips you can combine, written in the same `has:` / date grammar as the rest of the search.

## Goals

- The delete dialog asks a plain yes/no.
- Players, Skins and Devices lists get multi-select filter chips. Each chip writes one search token into `?q=`.
- `is:` leaves the search language.
- Devices get Has image and No images chips next to the type chips.
- `!` is the negation written by chips, suggestions and help.

## Non-goals

- No new filters on the public pages beyond what the shared grammar gives them for free (relative dates).
- No aliases for old `is:` queries.

## Approaches

1. **Chips write query tokens (picked).** Each chip toggles its own token in the search box, like today's tabs do with `setChip`. The query stays the single source of truth, so URLs, back/forward and typed searches all agree with the chips.
2. Chip state kept apart from the query (its own URL param). Rejected: two filter languages that can disagree, and you can't type what a chip does.

## Design

### Delete dialog (`dashboard/dialogs/delete-dialog.svelte`)

- No input. Delete is active right away; keeps its spinner while working and the toast-on-error behaviour.
- Text per kind: "Delete **{name}**? The owner can restore it from Deleted." (en and pt). The `confirm_name` key goes away.

### Chips

- Rounded pills on the layer background with the count inside; a selected chip uses the accent tint. No "All" chip: nothing selected means no filter.
- Counts are over the whole list, whatever the search says (as today).
- Multi-select: each chip toggles its token on/off. Tokens are added at the end of the query; removing one leaves the rest of the query as typed.
- A group can be exclusive (one at a time): picking a chip in it replaces the group's other token.
- A chip shows selected when its exact token is in the query (case-insensitive, same negation).

Per list:

| List    | Chips                                                | Tokens                                                                                    |
| ------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Players | No skins · Not synced · No setup · Has setup         | `!has:skins` · `synced:before(30d)` · `!has:setup` · `has:setup` (No/Has setup exclusive) |
| Skins   | No players · No images                               | `!has:players` · `!has:images`                                                            |
| Devices | Tablets · Mice · Keyboards … │ Has image · No images | `type:<t>` (exclusive) │ `has:image` · `!has:image` (exclusive)                           |

Devices shows one row with a divider between the type group and the image group (mockup variant B).

### Search language

- Remove the `is:` fields from `DASHBOARD_PLAYER_LIST` and `DASHBOARD_SKIN_LIST`; `PLAYER_FILTERS` / `SKIN_FILTERS` become chip definitions (label, token, test for the count).
- Dashboard players: `has:` gains `skins` (uses the skin-count context). New date field `synced` (`synced_at`); a never-synced player counts as before any date, so `synced:before(30d)` matches them.
- Dashboard skins: `has:` gains `images` (`preview_images`).
- Devices: `has:` with `image` (`image_url`), on `DEVICE_LIST`.
- Dates: `before()` / `after()` (and `key:value`) accept a relative amount, `Nd` or `Nw`, counted back from now, on every date field.
- `-` stays accepted when typed; help text and suggestions show only `!key:value`.

### Elsewhere

- Dashboard home "Needs attention" links use the new tokens (`?q=!has:skins`, …).
- en and pt dictionary updates for chip labels, field help and the delete text.

## Left to the builder

- How the generic chip component models groups (exclusive vs free).
- Test coverage: parse (relative dates, new `has:` things, `synced`), chip toggle helpers, delete dialog behaviour.
