# Keybinds on the Setup keyboard card

Roadmap: Setup & devices → "Keybinds on the Setup keyboard card".

## What

Players can show which keys they play osu! with on their Keyboard card, e.g. `Z X`, `M1 M2`, or a
free name like "Pen tap".

## Decisions

- **Modes:** osu! standard only, two keys. The data is keyed by mode (`keybinds.osu`) so taiko and
  mania sets can be added later without a migration.
- **Input:** each of the two slots records. Click the slot, then press a key or click a mouse button
  inside it. A toggle next to the slot switches it to a text box for things a press can't capture
  (pen tap, side button); the toggle switches back to an idle slot, never straight into recording.
  - While recording, every mouse event is swallowed (press and the release after it), so Back/Forward
    don't navigate and right-click doesn't open the menu.
  - Esc or a press outside the slot cancels. Tab cancels and moves focus as usual.
  - Mouse buttons are named like osu!: left `Mouse 1`, right `Mouse 2`, middle `Mouse 3`, back/forward
    `Mouse 4`/`Mouse 5`.
- **Card display (direction A):** an "osu! keys" tile first in the keyboard card's tile row, with a
  small keycap per key. Mouse keys read `M1`/`M2` with a mouse icon, typed keys get a pen icon and
  truncate past 8rem; the full name is the tooltip. The tile never shrinks below its keys. Hidden
  when there are no keys.

## Data

`keyboard.keybinds?: { osu?: { kind: "key" | "mouse" | "text"; label: string }[] }`, at most 2 keys,
labels of 1 to 20 characters. An empty set is not stored.

## Out of scope

Taiko/mania keys, a third (smoke) key.
