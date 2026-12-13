# Keybinds plan

1. Validators: `keybind` + `keyboardCard.keybinds` (Convex), `setupPatch.keyboard.keybinds` (valibot).
2. `src/lib/setup/keybinds.ts`: label from a key event, mouse button names, short card label. Tests.
3. Card draft: `osuKeys` slots beside the card, converted in `keyboardBody`; counted in `cardChanged`.
   Tests.
4. `keybind-input.svelte` in the card editor for the keyboard.
5. "osu! keys" tile in `setup-panel.svelte`.
6. Check in the browser, `bun run test`, `bun lint`, `bun check`. Delete the mockup route.
