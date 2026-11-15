# Profile edit toggle

Mockup (approved 2026-11-15): https://claude.ai/artifact/RKrn7Tsjx6taUzeGkpiNmG

## Why

The owner's profile was always cluttered with edit controls (pencils, "Add …" cards, empty tabs), so the owner never saw their page the way visitors do. Edit controls now only show after switching editing on.

## What

- An **Edit** toggle in the profile tab row, at the right, before the Settings tab. It is a toggle, not a tab: it never changes the open tab. Off: muted, "Edit". On: accent text on a soft accent background with a dot, "Editing", `aria-pressed`.
- Shown to whoever can edit the page: the owner and admins. Visitors never see it. Settings stays owner-only and visible whether editing is on or off.
- **Remembered**: one setting per browser, stored in a cookie (`profile_editing=1`) so the server renders the right view with no flash. It applies to every profile the viewer can edit. Default off.
- **Off = visitor view**: no bio pencil or "Add a short bio", no About Edit / "Add a description", no empty About tab, no setup card pencils, no empty setup cards (and no Setup tab when the setup is empty), no tab dragging, no "Log in again to update your banner" note.
- **On**: everything the page showed editors before.
- Switching off while an inline editor (bio, About) has unsaved text asks the usual "Discard your unsaved changes?" first; any open inline editor closes.

## Non-goals

No change to who may edit (still owner, plus admins for setup), to the dashboard, or to the "Show hidden skins" button.

## Approaches

1. **Toggle in the tab row (picked)**: next to the other owner-only control, close to what it changes.
2. Button in the profile header: visible on every tab, but far from the cards it affects.
3. Floating pill: always reachable, but collides with the unsaved-changes bar.

Remembered vs per-page: the user picked remembered. Cookie over localStorage (my call) so the server-rendered page is already right.
