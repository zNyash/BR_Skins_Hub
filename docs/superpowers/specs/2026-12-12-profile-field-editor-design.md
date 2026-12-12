# Profile field editor

Step 3 of the "Architecture refactor: deepen modules" roadmap feature. Short design.

## Intent

After the unsaved guard (PR #35), the profile's bio (`profile-sidebar`), description (`about-panel`)
and links (`links-card`) each hand-write the same draft: a `$state` copy of the saved value, a
re-sync `$effect`, and an editor registered with the guard. Each re-syncs a little differently, and
bio/description overwrite the draft whenever the saved text changes, even mid-edit. The dashboard
already has one tested helper for exactly this, `createDraft`. Make the profile use it, so there is
one way to keep a draft in the app.

## Goals

- Profile bio, description and links keep their drafts through `createDraft`.
- A reload during editing (osu! sync, an admin saving the same profile) keeps a field you changed and
  updates one you didn't. Today bio, description and links can be overwritten.
- The dashboard behaves exactly as today; `createDraft`'s existing tests keep passing.
- Dead or one-line save wrappers go away.

## Non-goals

- Keeping profile drafts alive across tab switches. A tab switch with edits stays blocked (the bar
  shakes). Tracked as its own roadmap idea, "Profile edits survive tab switches".
- Moving the Preferences switch (`preferences-card`) or a skin's main/hidden/mods (`skin-options`)
  onto the bar. They keep saving on click, as ruled in the unsaved-guard spec.
- Uploads in `createDraft` (step 5) and the Setup dialog (step 4).

## Anti-goals

- Any visible change beyond the reload behaviour above: the "too long" / "blank link" messages, the
  live color preview and the single "Profile saved" toast stay the same.

## Approaches

- **A. Share `createDraft` (chosen).** Move it from `src/routes/(admin)/dashboard/draft.svelte.ts` to
  `src/lib/unsaved/`, next to the guard. `savedMessage` and `reload` become optional: dashboard
  drafts keep passing them; profile drafts leave them out, because the profile's guard already reloads
  once and toasts "Profile saved" for the whole page. One draft helper for the app, and step 5 builds
  on the same module.
- **B. A profile-only `profileField()` helper.** Leaves the dashboard untouched, but the app keeps
  two helpers doing nearly the same job, and step 5 has to pick one.
- **C. Keep the repetition, fix each card's re-sync.** Smallest diff, but four copies is past the
  "2–3 repeats are fine" line, and the copies' differences are where the bugs are.

## Shape (for the builder)

- `createDraft` moves to `src/lib/unsaved/draft.svelte.ts` with its test. Without `reload`, `save()`
  only checks `problem` and calls `send`; it neither toasts nor reloads. The guard then reloads and
  calls each saved editor's `reset()`, which returns the draft to the freshly loaded base (what the
  server stored, trimmed). Check this ordering in a test: the `$effect.pre` must have moved `base` to
  the new data before the guard's `reset()`.
- Bio, description and links: `createDraft({ loaded, isChanged, problem, send })`, registered with
  `registerEditor`. Bio and description stay non-dirty unless `editable` (the owner with Edit on).
  Links compare by content, as today.
- The colors card stays hand-written: its draft is the site-wide hue preview, not a local copy.
- Tab order and skin order in `profile-tabs` stay as they are: they hold pending orders, not a copy of
  one saved field, and #7 reworks that file.
- Remove `saveProfile` (unused). Inline `save-skin.ts` and `save-setup.ts` into their one caller each
  only if the test mocks stay simple; otherwise leave them. `errorMessage` stays shared.
- The `DraftOptions` type and `Report` move with `createDraft`; dashboard imports update.

## Left to the builder

- Whether `editable` gating goes in `isChanged` or wraps `isDirty` at registration.
- Bio's 200 limit may move to `$lib/limits` next to `DESCRIPTION_MAX`.
- Tests: profile cards get behaviour tests at the guard (edit, reload with other data, save, reload
  takes stored value) only where the existing `profile-tabs` / guard tests don't already cover it.
