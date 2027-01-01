# Publish translation fixes to the repo

Roadmap card: "Publish translation fixes to the repo". Changes one decision of `2026-12-13-translation-design.md`: fixes no longer go live without a deploy.

## Why

Every request to the site asks Convex for the whole list of translation fixes, so the cost grows with traffic while the fixes barely change. The repo should be the source of truth for the site's text, with the dashboard as the place to edit it.

## Goals

- Visitors cause zero Convex reads for translation fixes.
- The Owner and Translators still edit on `/dashboard/translations`, and see their unpublished fixes on the whole site in their own browser.
- The Owner presses Publish once in a while, which opens a pull request with the fixes written into the dictionary files. Merging it puts them live.

## Non-goals

- Picking which fixes to publish: every waiting one goes.
- Merging or deploying from the dashboard.
- Keeping edits made by hand on the publish branch (see Publish).

## Anti-goals

- Unpublished text reaching a visitor.
- A published fix coming back over newer repo text.
- A pull request that fails `bun lint` or `bun run test` because of how the button wrote the files.
- Publishing the dev database's fixes to the real repo.

## Approaches

- **A. Pull request through GitHub's API (picked by Nyash).** You see the diff before it goes live. Costs one merge and a GitHub token.
- **B. Commit straight to `main`.** One click, but deploys the site and Convex with nobody checking.
- **C. Export to paste by hand.** No token, but manual every time.

A cache in front of the Convex query would also cut reads, but the database would still decide the site's text.

## Where a fix stands

One function decides this, used by the page, the preview and Publish. It compares the fix with the repo line for its language:

| Situation                                                                                                               | State                                 |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| The fix's text equals the repo line                                                                                     | **live**                              |
| It was sent in a pull request, and the repo's line for its language is now neither the fix nor the line it was based on | **live** (the repo moved on and wins) |
| The repo's English or Portuguese changed since the fix was made                                                         | **out of date**                       |
| Anything else                                                                                                           | **waiting**                           |

- New optional field on `translations`: `sent_text`, the text last put in a pull request. "Sent" means `sent_text === text`, so editing a line after publishing makes it waiting again.
- A pull request closed without merging needs no cleanup: the repo line still equals the base, so the fix is still waiting.
- Live rows stay in the table for their history (last 10 versions, restorable). The page shows the repo's text for them.

## Preview

- `hooks.server.ts` loads fixes only when the viewer has `translations.edit`, and only for pages, not `/api/` calls. Only **waiting** fixes are merged in, so the preview is what Publish would send.
- It's always on for them. A failed load falls back to the repo's text, as today.
- Everyone else gets a dictionary built once per language when the server starts, instead of one rebuilt on each request.
- Translated text must not enter a cache shared between users. Check this while building.

## Publish

Owner only: new permission `translations.publish`. `POST /api/translations/publish`:

1. Read `main` and the dictionary files that hold waiting fixes from GitHub.
2. Check each fix against the line in `main`, not the deployed copy, since `main` can be ahead. Already there: nothing to do. Changed since the fix: skipped and counted in the result.
3. Rewrite only the text of those lines, leaving keys, notes, comments and order alone.
4. Put one commit on top of `main` on the branch `translations/publish`, replacing what was there.
5. Open the pull request, or update the open one. If nothing is left to send, close the open one.
6. Save `sent_text` on the rows that went in.

- Pressing it again rebuilds the branch, so changes pushed to it by hand are lost. Edit the line on the dashboard instead. (My call.)
- The pull request lists each line with its old and new text, inside code blocks so a translator's text can't mention people or add links.
- If GitHub fails, the page shows an error and no fix is changed. If step 6 fails after the pull request opened, pressing Publish again is safe.
- The GitHub part sits behind a small interface, with plain `fetch` and no new package.

### Writing the files

Bun's formatter isn't available on Vercel, so the writer follows its rules for these files itself (quotes, and breaking after the key past 100 columns). Test: rewriting every existing line with its own text gives back byte-identical files.

### Token

`GITHUB_PUBLISH_TOKEN`: fine-grained, this repo only, Contents and Pull requests read/write. Set only in Vercel's Production environment, so dev and preview builds can't publish; there, Publish is disabled and says why.

## The page

```
Translations                          3 fixes not published
                                      [ Publish ]  Open pull request ↗
Search…                               ( ) Edit English
All · Not translated · Not published · Out of date · Unused
```

- The "Fixed" filter and badge become "Not published". Live lines look like any other line, with History if they have any.
- Translators see the count, without Publish or the pull request link.
- The link comes from GitHub, loaded after the page shows, for the Owner only.
- With an open pull request the button reads "Update pull request".
- "Reset to original" shows only on waiting and out-of-date fixes.
- Copy that says fixes are live right away changes, in both languages.

## Going live without losing today's fixes

1. Read the live fixes from production (read-only, with Nyash's OK) and write them into the dictionaries on this branch with the same writer. Out-of-date ones go to Nyash to decide.
2. Just before the merge, read again and add anything new.
3. The old public `overrides` query stays for this release, because Convex deploys before the new site is up. Remove it in the next change.

## Testing

- Unit: every row of the state table, the file writer (byte-identical round trip, quotes, long lines, line breaks), and pull request text.
- Convex: permissions, and `sent_text` when a line is edited during a publish.
- Route, with GitHub faked: first publish, update, nothing left, `main` ahead, GitHub failing.
- `handle`: a visitor makes no fixes query, an editor makes one.
- Speed: time in `handle` for a visitor, before and after.
- A real publish can only be tried in production once the token is set. It's the last step, with Nyash.
