# Animations setting

## Why

Reduced motion only followed the system's setting. People should be able to pick it on the site too, signed in or not.

## What it does

- Three choices: **System** (default), **Reduced** and **Full**. Full plays the animations even when the system asks for less.
- Everyone gets it in the footer of the public pages, as a small menu. Players also get it in Settings → Appearance.
- It applies right away, with no Save bar, and is remembered only in that browser (`localStorage`), because it depends on the device.
- Reduced does what the system setting always did: things fade or switch at once instead of moving.
- It covers the whole site, dashboard included.

## How

- A small script in `app.html` reads the choice and the system's setting before the first paint, and puts `data-reduced-motion` on `<html>` when motion should be reduced.
- `src/lib/motion-choice.svelte.ts` holds the choice afterwards, and follows changes to the system's setting and changes made in another tab.
- Nothing else asks the system. Tailwind's `motion-safe:` and `motion-reduce:` read the mark, styles use `html[data-reduced-motion]`, and scripts call `prefersReducedMotion()` from `@brskins/ui/motion`.
- Known limit: with the system on reduced and the site on Full, toasts still don't slide, because the toast library asks the system itself.
