# Roles, reports and soft delete

Roadmap: "Add new roles to env with custom permissions on the website". Settled in two question
rounds on 2026-12-13.

## Why

Today one `ADMIN_OSU_IDS` list can do everything. The site needs levels of trust: the Owner can do
anything, Admins run the content, Moderators only work the request queue and flag problems. Nothing
an Admin does should destroy data for good.

## Roles

| Role      | Where it comes from                       | Who                                 |
| --------- | ----------------------------------------- | ----------------------------------- |
| Owner     | `OWNER_OSU_ID` env (SvelteKit and Convex) | one person; can never be locked out |
| Admin     | `roles` table, set by the Owner           | trusted helpers                     |
| Moderator | `roles` table, set by the Owner           | request queue and reports           |

A higher role includes every permission of the lower ones. `ADMIN_OSU_IDS` goes away.

### Permissions

One list, `convex/lib/roles.ts`, read by both SvelteKit (routes and pages) and Convex (functions),
so the two checks can't drift.

| Permission                                                                                                               | Moderator | Admin | Owner |
| ------------------------------------------------------------------------------------------------------------------------ | --------- | ----- | ----- |
| `requests.handle`: link a setup to a device, create a device from a request, ignore a model or a player's cards          | yes       | yes   | yes   |
| `reports.file`: report a player or skin                                                                                  | yes       | yes   | yes   |
| `dashboard.home`: dashboard Home (requests, reports)                                                                     | yes       | yes   | yes   |
| `reports.review`: resolve or dismiss reports                                                                             |           | yes   | yes   |
| `content.edit`: add, edit and sync players, skins and devices; edit any player's profile, setup and skin flags; OTD sync |           | yes   | yes   |
| `content.delete`: delete players, skins and devices (always a soft delete)                                               |           | yes   | yes   |
| `roadmap.view`                                                                                                           |           | yes   | yes   |
| `deleted.manage`: see deleted items, restore them, delete them for good                                                  |           |       | yes   |
| `badges.give`                                                                                                            |           |       | yes   |
| `roadmap.edit`                                                                                                           |           |       | yes   |
| `theme.use`: the theme generator                                                                                         |           |       | yes   |
| `team.manage`: give and take Admin and Moderator                                                                         |           |       | yes   |

## Soft delete

- Players, skins and devices get `deleted_at` and `deleted_by`. Deleting (by an Admin or the Owner)
  only sets them.
- A deleted item disappears for everyone except the Owner, Admins included, as if really deleted:
  public pages 404, lists and searches skip it, relations skip it (a deleted skin leaves the
  players' skin lists, a deleted player leaves "Used by"), embed images 404.
- A setup linked to a deleted device keeps its typed model text and shows unlinked.
- A deleted player can't see their own profile; logging in again doesn't re-create or restore it.
- The Owner has a **Deleted** dashboard page: every deleted player, skin and device with who deleted
  it and when, **Restore** (everything comes back as it was: profile, setup, skin links, badges)
  and **Delete for good** (today's hard delete, which also trashes the .osk on Drive and the images
  on UploadThing). Files stay untouched until then.

## Reports

- Table `reports`: target (`player` or `skin` + id), reason (`wrong_info`, `inappropriate`,
  `broken_download`, `duplicate`, `other`), optional note, reporter, created time, status (`open`,
  `resolved`, `dismissed`), optional resolution note, who handled it and when.
- Filed from a "…" menu at the top right of a profile's banner and a skin page's preview. The
  button shows on hover (always on touch) and only for staff. Moderators see only Report there.
- Dashboard Home gets a **Reports** queue for Admins and the Owner: open reports with a link to
  the target, Resolve (with an optional note) and Dismiss.
- Moderators see the reports they filed on dashboard Home, with their status.

## Dashboard

- A role sees only the sections it can use. A direct link to one it can't use shows "You don't have
  access", not a 404.
- Moderators see only Home.
- **Team** page (Owner): list of Admins and Moderators, add by osu! name or id with a role, change
  or remove. The Owner isn't listed.
- **Deleted** page (Owner), as above.

## Badges

- The staff badge comes from the role: Owner, Admin or Moderator, same neutral style, shield icon.
- Only the Owner gives badges (`badges.give`).

## Checks

Every write is checked twice, as today: the SvelteKit route (`requirePermission(event, "…")`) and
the Convex function (`staffMutation("…", …)`), both from the same permission list. SvelteKit looks
up the signed-in person's role once per request; Convex looks it up itself and never trusts a role
sent to it.

## Out of scope

- Skin requests from players: see `docs/superpowers/specs/2026-12-16-skin-requests-design.md`.
- Reports on devices.
- Audit log of who changed what (beyond `deleted_by` and report handlers).
- Discord role sync (with the Discord bot).
