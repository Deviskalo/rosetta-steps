# Moving the admin dashboard to React

The dashboard was written as plain scripts (`public/assets/js/`) driving markup
that Next.js now renders. It is being moved to React one section at a time, with
both layers sharing the same localStorage records until the last one is ported.
This is the recipe for one section, the invariant to keep, and the checklist for
deleting the legacy layer when there are no sections left.

## Where the migration stands

| Section | Route | State | Behaviour lives in |
| --- | --- | --- | --- |
| Students | `/admin/students` | React | `components/admin/StudentsSection.jsx`, `students` in `lib/admin/store.js` |
| Applications | `/admin/applications` | React | `components/admin/ApplicationsSection.jsx`, `applications` |
| Messages | `/admin/messages` | React | `components/admin/MessagesSection.jsx`, `messages` |
| Donations | `/admin/donations` | React | `components/admin/DonationsSection.jsx`, `donations` |
| Scholarships | `/admin/scholarships` | plain script | `scholarshipsPage()` |
| Analytics | `/admin/analytics` | plain script | `analyticsPage()` |
| Pages | `/admin/pages` | plain script | `pagesPage()` |
| Gallery | `/admin/gallery` | plain script | `galleryPage()` |
| Settings | `/admin/settings` | plain script | `settingsPage()` |
| Profile | `/admin/profile` | plain script | `profilePage()` |
| News & stories | `/admin/news` | plain script | `admin-news.js` |
| Dashboard | `/admin` | static JSX | `app/admin/(dashboard)/page.jsx` plus `admin.js` chrome |

`admin.js` (the shell: sidebar, search, bell, session, badges) and
`admin-store.js` (`RosettaAdmin` with the seeds, migrations and modal helpers)
load on every dashboard route, ported or not, so a ported section can still use
`toast()` and still shares the store's records. Only `admin-sections.js` is
skipped on ported routes.

## Porting one section

Work through these in order; each step has a failure mode if skipped.

1. **Read the legacy function.** In `admin-sections.js`, find the section's
   function (`scholarshipsPage()` next) and the markup it drives in
   `app/admin/(dashboard)/<section>/page.jsx`. Note every element id it
   queries, every class it adds, every `A.*` helper it calls, every event it
   binds, and the order it sorts or filters records in. The port reproduces
   behaviour, including the odd bits — fixing a bug is a separate, deliberate
   change (see "Quirks kept on purpose").
2. **Add the seed to `lib/admin/store.js`.** Copy the legacy seed function
   (`A.seeds.<name>()` in `admin-store.js`) so it produces identical records:
   same ids, same field names, same order, same defaults. Export it and add
   `export const <name> = createCollection("<key>", seed<Name>)`. The key is the
   legacy one, `rosetta-admin-<name>`, because both layers read it.
3. **Build the component** at `components/admin/<Name>Section.jsx` with
   `"use client"` at the top. Subscribe with
   `useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)`
   — never read `localStorage` in render. Use `lib/admin/format.js` for
   formatting and `bits.jsx` (`Avatar`, `PersonCell`, `StatusPill`,
   `useModalLock`) for shared markup. Write through the collection
   (`prepend`, `update`, `replace`) so the other layer sees the change.
4. **Keep the DOM contract** described in `AGENTS.md`: the section's own ids
   and classes, `#adminSearch` for the shell search box, `#toast` via
   `toast()`, and the sidebar count ids (`#studentCountBadge`,
   `#applicationCountBadge`, `#messageDot`) when the section changes them.
   Match the legacy markup closely enough that the existing CSS needs no
   change.
5. **Point the route at the component.**
   `app/admin/(dashboard)/<section>/page.jsx` becomes a small server component
   that imports the CSS file and renders `<NameSection />`, keeping
   `metadata.robots` off.
6. **Add the route to `REACT_SECTIONS`** in `components/admin/AdminBoot.jsx`,
   otherwise `admin-sections.js` loads as well and both layers drive the same
   DOM.
7. **Delete the legacy code**: the section's function from
   `admin-sections.js`, its unused helpers if they were only for it, and its
   entry in the file's `pages` map. Run `node --check
   public/assets/js/admin-sections.js`; a leftover reference is a load-time
   `ReferenceError` that only shows up on a legacy page.
8. **Verify** with the checklist below and commit.

## The server snapshot and the static export

`getServerSnapshot()` returns the seeds (cached, so the reference is stable),
not an empty list. That is what makes the published pages useful: GitHub Pages
serves `admin/messages.html` with no JavaScript having run, and it already
contains the 12 seeded conversations, the real counts and the right sidebar
numbers. During hydration React renders the seed snapshot, then swaps in the
saved records once `localStorage` is readable; a browser that has used the
dashboard therefore never shows an empty table, and one that has not seeds
itself as it always did.

Two rules follow for every new section:

- **Seed data must be deterministic.** No `Date.now()`, no `Math.random()`, no
  `uid()` at render time. `uid()` is fine inside an event handler.
- **Nothing browser-only may run during render.** `window`, `localStorage`,
  `document` and `URL.createObjectURL` belong in effects or handlers, or the
  export fails.

`dateLabel()`/`timeLabel()` are safe because the seed timestamps have no zone:
the wall-clock parts are the same in every timezone, so the build machine and
the browser render the same string. A record dated "today" would differ between
the build and a later visit, which is cosmetic only.

## Verifying a port

Static checks first:

```bash
node --check public/assets/js/admin-sections.js   # if you touched it
npm run check:seeds                               # settings/profile migrations
npm run build                                     # flat pages, no build errors
node scripts/postbuild.js --check                 # validates the existing out/
npm run checks                                    # links, sitemap, canonicals
```

`npm run build` prints the page count and `ok no page is a folder index`.
`out/admin/<section>.html` must exist, contain the section's markup with the
seeded records in it, and reference no `admin-sections.js`.

Then the behaviour, in a browser at `/admin/<section>` (sign in first). The
desktop preview panel does not attach to this machine's browser, so the
practical route is headless Chrome over the DevTools protocol:

```bash
chrome.exe --headless=new --disable-gpu --disable-extensions \
  --remote-debugging-port=9222 --user-data-dir="<temp dir>" about:blank
```

Drive the page with `Runtime.evaluate` (`returnByValue: true`) and check, at
minimum: the records render; the filters/chips change the list; the dialog or
thread opens, saves and closes; a write survives a reload; the sidebar count and
any unread dot update; no console error appears; and `admin-sections.js` is
never requested on the ported route. React commits after a programmatic
`.click()` returns, so click, wait ~700 ms, then read the DOM. Controls React
owns need the native value setter plus a dispatched `input` event, not a plain
assignment.

Record what you actually checked (for example "42/42 checks, no console
errors") in the final message; say what you did not check.

## Finishing the migration: deleting the legacy layer

The finish line is that `AdminBoot` no longer loads `admin-store.js`,
`admin.js` or `admin-sections.js`, `RosettaAdmin` is gone, and there is one
store, one set of formatting helpers and one React shell. That is only possible
when every route above is React, so the work is:

1. Port the remaining sections, then `admin-news.js`, and remove `admin.js`
   behaviour section by section as its markup moves (search wiring, sidebar
   counts, the bell popover, collapse/drawer state, sign-out). Each one has
   legacy callers until the last port, which is why the shell moves last.
2. Move `SEED_VERSION` and `MIGRATIONS` from `admin-store.js` into
   `lib/admin/store.js`. They are what correct records already saved in a
   visitor's browser, so deleting the file without moving them silently
   strands every existing dashboard at an old seed. Keep `scripts/check-seeds.js`
   passing — it loads the real store, so retarget it at the new module.
3. Fold the duplicated seeds and formatting helpers into `lib/admin/`, delete
   `public/assets/js/admin-sections.js`, `admin-store.js` and `admin.js`, and
   simplify `AdminBoot` to load `staff.js` only (sign-in still uses it).
4. Remove the `data-admin-page` attribute, `REACT_SECTIONS` and the inline
   guard's duplicated `body` bookkeeping from `layout.jsx`, or keep one of them
   and delete the other.
5. Update `README.md` ("What's in here", the dashboard-shell paragraph) and this
   file; drop the "two layers" notes from `AGENTS.md`.
6. Rebuild, re-run every check, and click through each section once.

## Quirks kept on purpose

The ports reproduced legacy behaviour rather than improving it. These are known
and deliberate, and each is a decision to make, not a bug to fix while porting:

- Students: the CSV export and paging follow the legacy column order; leave them
  alone unless asked.
- Applications: the dialog's note field is not stored on the record (the legacy
  page read `item.notes`, which no application has), and a decision does not
  close the dialog. The four mini-stats are static numbers.
- Messages: newest-first sort compares the `received` string (so `msg-003`
  sorts first), unread and starred filters hide archived records, "Mark all
  read" clears archived records too, and archive/delete clear the open thread.
- Donations: "This month" and the goal bar follow today's month, so the exported
  page shows whatever month the build ran in, and a gift is prepended even if
  the browser then refuses to save it. The old page carried the log-donation
  dialog twice; the port has it once.
- Everywhere: a failed `localStorage` write is not surfaced consistently; some
  handlers show a toast, some ignore the boolean `replace()` returns.
