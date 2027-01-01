# Staff activity log

Roadmap card: "Log who handled each staff action" (Backlog).

## Why

Nyash can't tell which admin handled what. Skin requests are deleted when they're handled, setup links and ignores save no name, and skin, device and player edits only save a date. Every staff action should keep who did it and when, and show it where it matters.

## Goals

- Every staff action on requests, reports, setup links, skins, devices and players is kept, with who and when.
- One place answers "what did this person do?".
- Staff see who added and last edited a device in the device dialog.

## Non-goals

- No old and new values, and no undo from the log.
- Not logged: roadmap, translations (they keep their own history), the Sign-ups switches, osu! syncs, the OpenTabletDriver sync itself, and anything players do to their own page (staff included, on their own page).
- Nothing new for players: their inbox messages don't say who handled their request or report.

## Approaches

1. **One log table, written by each action (picked).** `staffActivity` gets a row in the same transaction as the action, so an action never goes through without its line. Keeps the full history, including declined requests. Cost: every new staff action has to remember to log, which a test covers (see Data).
2. **`handled_by` / `updated_by` fields on each row.** Smallest change, but it keeps only the last person, has nowhere to put a declined request (the row is gone), and the public lists return whole skin and device rows, so staff ids would reach visitors.
3. **Automatic logging inside `staffMutation`.** Nothing to forget, but it only knows "someone called skins.upsert", not the skin's name or what changed. It also misses setup and skin-flag edits, which go through `serverMutation`.

## What gets logged

| Area     | Actions                                                                     | Extra saved                          |
| -------- | --------------------------------------------------------------------------- | ------------------------------------ |
| Requests | approved, declined                                                          | the requester, the decline reason    |
| Reports  | resolved, dismissed                                                         | the note                             |
| Setups   | linked, ignored, un-ignored (setups or a whole model)                       | the device or model, how many setups |
| Skins    | added, edited, deleted, restored, deleted for good                          | changed fields (edits)               |
| Devices  | added, edited, deleted, restored, deleted for good                          | changed fields (edits)               |
| Players  | added, edited, deleted, restored, deleted for good; theme edited or removed | changed fields (edits)               |
| Team     | role given, changed or removed                                              | the role                             |

Rules:

- One action is one line. Linking 5 setups is one line with a count, with no list of the players.
- Approving a request is one line ("approved"), not also "added the skin". The new skin still counts as added by that person.
- A save that changes nothing logs nothing and leaves the "updated" date alone (today skins, devices and players bump it).
- Changed fields are names people see ("images", "tags", "setup", "skins"), not values.
- Each line keeps the item's name at that time, so it still reads after a rename or a delete.
- Nothing expires. The log starts empty: older names were never saved.
- When a player's page is deleted for good, by the Owner or by the 60-day purge, their name is removed from every line about them, which then says "a deleted player". Otherwise their name would outlive the page they deleted.

## The Activity page

`/dashboard/activity`, in the Manage group, for Admins and up (new permission `activity.view`).

```
Activity
[Everyone ▾] [Everything ▾]

Ana    declined the request "Skin X" from Bruno        2h ago
       "Broken download link"
Carla  linked 5 setups to Wacom CTL-472                5h ago
Ana    edited the skin "Y": name, images               1d ago
                     [Load more]
```

- Newest first, 50 at a time. Hovering a time shows the full date.
- Filter by person and by area. Both live in the URL, so a filtered view can be shared and survives a reload.
- The person filter lists everyone who has a line, so someone taken off the team can still be looked up.
- An item's name links to its dashboard editor, or is plain text when it's gone.
- A report about a staff member's own page never shows to them, same as on Reports.
- Empty: "Nothing here yet", or "Nothing matches these filters" with a button to clear them.
- On phones the time goes under the text, and the filters share one row.

This sketch sets the content. The final layout goes through the UI skills, and Nyash sees a mockup before it's styled.

## The device dialog

Staff (Moderators and up) see names beside the dates: `Added 12 Nov 2026 by Ana · Updated 3 days ago by Carla`.

- Visitors and players see only the dates. The names come from a separate staff-only query, so they're never in a visitor's page data or in the shared cache.
- A tablet from the sync says `by OpenTabletDriver sync` after the added date.
- No line in the log (older devices): the date alone.

## The skin and device editors

A small muted line: "Last edited by Ana, 2h ago". It loads after the editor opens, in space kept for it, so switching between items stays instant and nothing jumps. With no known editor, it stays empty.

## Data

- New table `staffActivity`: actor osu! id, area, action, target id, target name, the player concerned (requests and player lines), changed fields, count, note, role. The time is `_creationTime`.
- Indexes for: everything by time, by person, by area, by person and area, by target (last edit of an item), and by player (removing the name).
- The actor always comes from the session, never from the request body. Adding a player goes through `syncFromOsu`, shared with logins, so staff adds need their own way to pass the actor.
- Reads are paginated on the server with Convex's pagination. This is the first paginated list on the site.
- A test lists every staff mutation and fails when one neither logs nor is on a short "not logged" list, so a new action can't be forgotten silently.

## Performance

- One small insert per staff action.
- Visitors: no extra query and no extra bytes on any page.
- Staff on a player page: one indexed query, only when the setup has catalog devices.
- The Activity page reads 50 rows, whatever the log's size. Measured before and after: player page load signed out and as staff.

## Left to the builder

Table and module shape, how actions are typed, and the exact copy (English and Portuguese, both needed).
