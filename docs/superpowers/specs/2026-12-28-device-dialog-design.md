# Device dialog on the Setup tab

## Why

Every device card on the Setup tab had a "…" with only "View on dashboard" (staff) and "Report". People open it expecting to edit the card, which it can't do. Report is rare, so it doesn't need a button on every card. The "…" also took room from the title and the "Main input" badge.

## What changes

- Device cards on the Setup tab lose their "…". The "…" on the profile banner and the skin page stay, because they hold more (Edit theme, phone Edit and Settings).
- On a card linked to a catalog device, the **name** and the **thumbnail** are both buttons that open one dialog for that device. The thumbnail no longer shows a big photo on hover.
- A device typed by hand (not in the catalog) keeps a plain name and a plain thumbnail: nothing to open or report.
- Everyone can open it, signed in or not, and on any page including your own (you can report a device from your own setup).
- While editing, the card editor shows instead of the card, so nothing changes there.

## The dialog

```
┌───────────────────────────────────────┐
│ Logitech G PRO Wireless League of …  ✕│  title, wraps here (it's the full name)
│ Mouse                                 │
│ ┌───────────────────────────────────┐ │
│ │           big photo               │ │  the shown color's photo, or the default one
│ └───────────────────────────────────┘ │
│ Colors  (Black) (White) (Pink)        │  mice and keyboards with 2+ colors; picking one shows its photo
│ Added 12 Nov 2026 · Updated 3 days ago│  "Updated" only when it's set and later than added
│ [⚑ Report]          [View on dashboard]│  Report: quiet button. Dashboard: staff with content.edit
└───────────────────────────────────────┘
```

- The color the player uses is selected first. The chips only swap the photo; they don't change the player's setup.
- Report: signed-out visitors get a "Sign in to report" link to the osu! login in its place. Signed in, it closes this dialog and opens the existing report dialog.
- Dates: "Added" from the device's `_creationTime`, "Updated" from `updated_at`, with the existing date helpers (`formatDay`, `timeAgo`).
- No "used by N players" for now: that belongs to a future devices page.
- "Who edited it" waits for the roadmap card "Log who handled each staff action".

## Title behaviour

- At rest the name looks the same as today. On hover: underline and pointer.
- A name that's cut off still fades out. Hovering shows the full name (same popover as `FadeText`), and clicking opens the dialog.
- It's a real `<button>`: Tab, Enter and Space work. Closing the dialog returns focus to it. Its accessible name is the device name plus "details".

## Data

`players.byOsuId`'s `devices` map gains `added_at` (`_creationTime`) and `updated_at`. No schema change.

## Out of scope

- A devices page.
- Who added or edited a device (roadmap card above).
- Changing the other "…" menus.

## Performance

No new query: the two dates ride along on data the page already loads. The dialog is mounted only while open.
