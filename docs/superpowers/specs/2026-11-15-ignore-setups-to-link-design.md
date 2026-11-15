# Ignore groups in "Setups to link"

Dashboard home, card **Setups to link** (see `2026-11-13-setup-device-links-design.md`). Some
typed models are junk ("CHINESE 老鼠") or not worth a catalog device yet. The admin can hide them.

## Behavior

- Each group row gets a **⋯** menu (dropdown) next to Create device / Choose…, with:
  - **Ignore**: hides the group's current cards. A card comes back once its player saves that card
    again (any save of it through the Setup tab).
  - **Ignore forever**: hides the model text itself, for every player, now and later: any unlinked
    card whose `(type, normalized model)` matches stays out of the list.
- Card header gets an **"N ignored"** toggle (only when N > 0). On, ignored groups show below the
  active ones, dimmed, with a caption ("Ignored" / "Ignored forever") and an **Unignore** button.
  Unignore undoes whichever kind it is.
- Moderating or removing those names from players' setups is for the future requests page.

## Data

- Per-card ignore: optional `ignored: true` on the keyboard/tablet/mouse/monitor card. Only set by
  the admin mutation; `linkPatch` strips it from every saved card, so a player save clears it.
  Linking a card also clears it.
- Forever ignore: table `ignoredModels { type, key, label, ignored_at }`, index `by_type_key`.
  `key` is `normalizeModel(model)`, the same key groups use.
- Mutations (admin): `setupLinks.ignoreCards`, `unignoreCards`, `ignoreModel`, `unignoreModel`.
  Query (server): `setupLinks.ignoredModels`, loaded by the dashboard layout.
- API: `POST/DELETE /api/setup-links/ignore` (cards) and `POST/DELETE /api/setup-links/ignore-model`.

## Grouping

`linkGroups(players, devices, ignoredModels)` returns `{ active, ignored }`. Per `(type, key)`:
a forever-ignored key puts all its cards into one ignored group (`forever: true`); otherwise
ignored cards form an ignored group and the rest an active group, so a re-saved card shows up again
on its own.
