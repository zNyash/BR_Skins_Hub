# Several download sources per skin, and Kurumiw's skins import

Roadmap card: "Several download sources per skin" (Ideas, under the .osk pipeline group).

## Why

A skin today has one download link. The same skin is often on more than one host (our Drive, the
skinner's own Drive, MediaFire), and a host can go away. The first real case is Kurumiw: their
profile links a list of 34 skins (https://github.com/Kurumiww/w/blob/main/skins.md), with
downloads on Google Drive, MediaFire and Discord and screenshots on osu.ppy.sh/ss, imgur, catbox
and Discord. We want all of them on the site, kept on our Drive, with Kurumiw's own link kept as a
second source.

Two parts, in this order:

1. **Download sources**: a skin holds an ordered list of download links.
2. **Kurumiw import**: a one-off script that adds their skins using that list.

## Goals

- A skin with one source looks and works exactly like today: one Download button, size shown for
  Drive files.
- A skin with several sources gets a split button: the main part downloads the first source, a
  small arrow opens a menu with every source.
- Staff add, remove and reorder sources in the dashboard skin editor.
- All of Kurumiw's live skins end up on the site and on their profile, in the list's order.

## Non-goals

- Filtering skins by source host. The data will allow it later; no UI now.
- Typed labels for sources.
- Several links in player skin requests.
- A dashboard importer. The import is a script run once.
- Choosing Kurumiw's main skin or hiding old ones. The user sorts that out with Kurumiw later.

## Anti-goals

- A dropdown or extra click when a skin has a single source.
- A skin page whose Download button leads to a dead file (the dead Discord skins are left out).
- Deleting someone else's file: only files on our Drive are ever trashed.

## Approaches (storage)

- **A. Keep `download_url` as the main link, add an optional list of extra links.** No migration,
  requests and approvals untouched. But main and extras live in two places, reordering moves links
  between them, and every reader has to check both.
- **B. Replace `download_url` with one ordered list `sources`.** One list for the editor, the
  button, size lookup and Drive cleanup; reordering just changes order. Touches more code now, and
  needs a migration.

**Picked: B**, because filtering by source and adding links over time both stay simple with one
list. The extra work is paid once.

## Part 1: download sources

### Data

`skins.sources: { url: string; size?: number }[]`, at least one entry. (Named `sources`, not `downloads`: `downloadsOf` / `withDownloads` already mean the download counts.) The first entry is the
main download. `size` is the .osk size in bytes, only for Drive files, looked up the first time the
page is opened (like `download_size` today) and cleared when that entry's url changes.

`download_url` and `download_size` go away. Migration, done in steps so the site stays up:

1. Schema accepts both: `sources` optional, `download_url` optional.
2. Code reads `sources` and falls back to `[{ url: download_url, size: download_size }]` when
   it's missing; writes only `sources`.
3. `migrations:skinSources '{"dry": true}'`, then for real: fills `sources` on every skin,
   deleted ones included, and unsets the old fields. `updated_at` untouched.
4. Schema makes `sources` required and drops the old fields; the fallback goes.

Every url goes through `directDriveLink` on write, as `download_url` does today.

### Source names

Shown in the menu, derived from the url's host, never stored:
`drive.google.com` / `drive.usercontent.google.com` → "Google Drive", `mediafire.com` →
"MediaFire", `cdn.discordapp.com` → "Discord", anything else → the bare domain without `www.`.
One shared helper with a test. The strings go through i18n where they are words.

### Skin page

- One source: the button as today (icon, "Download", "· 11.1 MB" for Drive).
- Several: split button. Left part = first source, same label and size as today. Right part = a
  chevron that opens a menu listing every source in order: source name, and the size for Drive
  entries. The first is marked as the main one. Choosing one downloads it.
- Each source keeps today's rule: Drive links download in place, others open in a new tab.
- The image viewer uses the same snippet, so it gets the same button.
- Any download, from either part, counts once on the skin (`incrementDownloads`).
- Two Drive sources with no size yet: the page looks up each missing size, in parallel, and saves
  them with one call that only writes entries whose url still matches.

### Dashboard skin editor and creator dialog

The single link field becomes a list of link rows: add a row, remove a row (not the last one),
reorder by drag (existing sortable helper). Each row validates as an http(s) url. Dropping an .osk
uploads it to Drive on save and puts that link **first**; it no longer replaces the link field.
The editor's "remove" on a link that is on our Drive trashes that file on save, like a changed link
does today.

### Other places that read the link

- **Skin requests**: keep one link field. Approval creates a skin with `sources` of one entry
  (the .osk uploaded to Drive, or the request's link).
- **Deleting for good** (`deleted.purge`): trashes every Drive file in `sources` that no other
  skin still links (`downloadLinks` returns every url of every skin).
- **API schemas** (`/api/skins`, `/api/skins/[id]`): take `sources: { url }[]`, 1 to 10 entries;
  size is never sent by the client.
- **Search / lists / SEO**: anything reading `download_url` moves to `sources[0].url`.

## Part 2: Kurumiw import

A Bun script, run locally against prod by Claude, after Part 1 is live. Dry run first, real run
after the user's yes.

### Input

The markdown file, fetched fresh. Each entry is `# [name](download link)` followed by
`![](screenshot)`. Names stay exactly as written ("❁", "aaaaaa").

### Left out

The skins whose only download is a dead Discord link: vaxei nova, tekkito, Boop. 31 skins remain.
The one dead Discord screenshot (for "w") is skipped; that skin is imported with no image.

### Per skin

1. Download the .osk: Drive files through the direct download link; MediaFire by reading the
   page's download button link. Fail that skin (and report it) if the file isn't a zip.
2. Upload it to our Drive through the same code the dashboard uses; that link is source 1.
   Kurumiw's original link is source 2.
3. Copy the screenshot to UploadThing (`UTApi.uploadFilesFromUrl`); store that url.
4. Author: "Kurumiw", plus the original skinner when the name makes it clear (e.g. "vaxei nomod" →
   "Kurumiw, Vaxei"). The dry run lists every author guess for the user to correct before the real
   run.
5. Create the skin through one internal Convex mutation for the import that uses `insertSkin`, and
   add it to Kurumiw's profile with `position` in the list's order (list order is newest first),
   not main, not hidden.

### Safety

- Checked on prod (2026-12-17): Kurumiw has a page (osu id 11415687) with no skins on it, and
  none of the 31 names are on the site yet (the one match, Boop, is left out). So every entry is
  created new and positions start at 0. If a name match shows up by run time, the script stops on
  that entry and reports it rather than guessing.
- Dry run prints: name, author, both sources, screenshot host. It downloads each .osk and checks
  it is a zip, so a broken MediaFire or Drive link shows up before the real run (builder's call:
  slower, but the yes is given on a list that is known to work). It uploads nothing.
- The script is idempotent: a rerun skips skins already created by it (matched by name + source 2
  url), so a failure halfway can be resumed.

## Left to the builder

- Exact split-button styling, within the Design System tokens (build the menu on the existing
  popover / dropdown primitives, shadcn first).
- How the script authenticates to Drive / UploadThing / Convex (reuse `src/lib/server/drive.ts` and
  the env vars in `example.env`).
- Where the import's internal mutation lives; it is deleted after the run along with the script,
  or kept under `scripts/` if small.

## After shipping

- Move the roadmap card to Shipped with a plain note.
- Tell the user which import entries failed, if any.
