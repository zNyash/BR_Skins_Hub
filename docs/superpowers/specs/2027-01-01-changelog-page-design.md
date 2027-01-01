# Changelog page

## Why

The site changes a lot and nobody outside the repo can see it. A public page tells players what they can do now, and shows the site is alive. It launches already filled, going back to May 2, 2026.

## Goals

- A player skims it and knows what's new, in English or Portuguese.
- A feature's pull request brings its own changelog text, in both languages, like docs.
- Curious people can open a small "Under the hood" part.

**Not in this version:** filters, search, comments, RSS, a dashboard editor, inbox messages, Markdown.

**It failed if** it reads like a commit list, or promises something the site doesn't do.

## What people see

`/changelog`, in one narrow column like the Privacy page, the same on phones:

```
Changelog
What's new on BR Skins Hub.

December 20, 2026                         #
Make your page yours
[ picture, big features only ]
- Build your own color theme, and everyone who visits sees it
- Settings open in a window, with one Save
> Under the hood

December 17, 2026                         #
...
```

- Newest first, every update in full, all on one page.
- The date follows the visitor's language ("20 de dezembro de 2026").
- `#` copies the update's link, `/changelog#2026-12-20`. Opening that link lands on the update, with its date clear of the navbar.
- "Under the hood" starts closed, works with the keyboard, and isn't shown when an update has nothing for it.
- A line can end with a link to the thing it talks about.
- The public footer gets a Changelog link. It has a small dot while there's an update this browser hasn't opened. Opening `/changelog` clears it. Screen readers hear that there's something new.
- Someone with nothing saved yet sees the dot. If the browser blocks storage, the dot is never shown.
- The dot doesn't move anything when it appears.

**Known limit:** every update's link shows the same preview on Discord, because the part after `#` never reaches the server. A page per update would fix that, and can come later.

## Rules for the entries

- One update per day at most, so the date is its id and its link. A second feature on the same day joins that day's update.
- A pull request either starts a new update or adds lines to the newest one, when they belong together. Only a new update lights the dot.
- Lines say what you can do now, in one or two short sentences. Small fixes get one short line or nothing.
- Dashboard work only goes under the hood, and only when it's interesting.
- Security fixes are never detailed.
- Text is in Nyash's voice, in both languages. Every claim is checked against the code.
- An old entry doesn't describe something replaced since as if it were still there. Pictures show the site as it is today.

## Approaches

- **A. One typed data file per update (picked).** Forgetting a translation or a date fails the type check, every update is drawn the same way, and it needs no package. Writing text inside code quotes is less nice.
- **B. Markdown files, one per language.** Nicer to write, but needs a renderer, and the two languages can drift apart.
- **C. A hand-written page per language, like Privacy.** Quick to start, but the layout is copied every time and the dot needs its date kept elsewhere.

Nyash wants a Markdown renderer later. When it exists, all entries are converted in one go. So the page asks one module for the list of updates, and nothing else knows how they're stored.

## How

**Data.** One file per update, named by its date (`2026-12-20.ts`), holding:

- `title`, in `en` and `pt`
- `lines`: text in both languages, with an optional link (address, plus a label in both languages)
- `under_the_hood`: optional, the same kind of lines
- `image`: optional file, width, height, and alt text in both languages

**Module.** It lists the updates newest first and gives the newest date. Dates are read as plain calendar days, so no time zone shifts them.

**Dot.** The root layout's server load, which already runs, sends only the newest date. The browser compares it with the last one it saved under `brskins:changelog-seen`.

**Speed.** The entries' text loads only on `/changelog`. Every other page gets one date. Pictures are WebP with their size set, and the ones off screen load late. No database calls. Measure the home page's JavaScript before and after, and report it in the PR.

**Reuse.** `PageMeta` with `staticMeta`, the dictionary for the page's own words (title, subtitle, "Under the hood", footer link, "new"), the tokens and type classes from `@brskins/ui`, and `useCopyLink`, which moves from the skin page to `$lib` because two pages use it now.

**PR template.** Gets a hidden hint to add a changelog entry when players would notice the change.

**Tests.**

- Every file name is a real date, and no text is empty in either language.
- Every picture an entry names exists.
- Updates come newest first.
- The dot shows with nothing saved or an older date, and not with the newest date or blocked storage.

## The first entries

Dates are the day the last part reached `main`. Titles are written with the text.

| Date       | What's in it                                                                                        | Source                       |
| ---------- | --------------------------------------------------------------------------------------------------- | ---------------------------- |
| 2026-05-02 | The new site: players list, skins, search and osu! login                                            | May commits                  |
| 2026-11-06 | Edit your own profile: bio, links, color, ordering and hiding skins                                 | #2, #3                       |
| 2026-11-13 | The Setup tab, OpenTabletDriver import, real devices with photos                                    | #4, #5, #13, #14             |
| 2026-11-15 | Search filters you can share as a link                                                              | #16                          |
| 2026-12-06 | Redrawn skin cards and profiles, full-screen screenshots, Main skin and mods                        | #20 to #26, #29              |
| 2026-12-13 | Portuguese, osu! keybinds, setup editing in place, link previews                                    | #33, #38 to #40, #42         |
| 2026-12-17 | Add or request skins, inbox, device colors, a page on first login for Brazilian players who qualify | #47, #48, #50, #51, #53, #57 |
| 2026-12-20 | Your own color theme, the theme editor, the Settings window                                         | #59 to #61                   |
| 2026-12-22 | osu! rose look, Figtree, better search, reports                                                     | #62, #65 to #67              |
| 2026-12-23 | osu! BBCode in your description, with an editor and live preview                                    | #68, #69                     |
| 2026-12-25 | New skin page and players list                                                                      | commits of that day          |
| 2026-12-28 | The tablet drawn to scale, the device dialog                                                        | #70, #71                     |
| 2027-01-01 | Drag your tablet area, Settings on any page, your sessions, the Animations setting                  | #73, #77 to #80, #82         |

Pictures: the theme editor (Dec 20), the description editor (Dec 23), the skin page (Dec 25) and the tablet drawing (Dec 28).

Under the hood can draw from the .osk optimizer (#11, #46), the lighter translation load (#55), the cache (#74), window resizing (#73) and the August to October dashboard work.

Nyash reads all the text, in both languages, before the pull request opens.

## Left to the builder

File locations, component split, exact spacing within the tokens, and the dot's exact look.
