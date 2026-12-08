# Working notes for agents

`README.md` is the human guide: URLs, contact details, demo accounts, how the
static export is hosted. This file is the short list of things that bite if you
change the code without knowing them.

## What the project is

A Next.js App Router app (no `src/`) exported with `output: "export"` into flat
HTML files (`about.html`, `admin/news.html`) and published on GitHub Pages under
`/rosetta-steps`. The public site is React. The admin dashboard is half React,
half the original plain scripts in `public/assets/js/`, and all of its records
live in the browser's `localStorage`. Nothing is stored server-side; see
"Please note" in `README.md` before implying otherwise.

## Commands

```bash
npm ci                 # install exactly what package-lock.json pins
npm run dev            # http://localhost:3000
npm run build          # next build + scripts/postbuild.js (plain build is not enough)
npm run checks         # seed migrations, then links/sitemap/canonicals in out/
```

`npm run build` must be followed by `node scripts/postbuild.js --check` when you
are validating an existing `out/` rather than building it (that is what the
deploy workflow runs). A build is only good if it prints no folder-index
problem: every page is `<route>.html`, never `<route>/index.html`.

On a low-memory machine (this one has ~3.7 GB), run the build and dev server
with webpack and a capped heap or they are killed mid-compile:

```bash
NODE_OPTIONS=--max-old-space-size=1536 node node_modules/next/dist/bin/next dev --webpack
```

Cold route compiles here take 30–115 s; `npm ci` has taken 25 minutes. Prefer
background jobs with a log over a 30-second command that times out. There is no
`lsof`/`pkill` on this box: find a port with `netstat -ano | grep :3010` and stop
it with `taskkill //F //T //PID <pid>`; `curl` needs `--noproxy '*'`.

## Hard rules

- **No trailing slashes.** `trailingSlash: false`, links and canonicals are
  slash-free, and `scripts/postbuild.js` fails the build on a folder index.
  `scripts/check-links.js` fails on a link, sitemap entry or canonical that
  ends in a slash, points outside the base path or names a missing file.
- **Old `.html` addresses keep working.** `/admin/students.html` and
  `/admin/students` are the same document. Anything that parses the current
  path must handle both (see `adminPath()` in `components/admin/sections.js`).
- **Admin pages stay `noindex`.** Every admin route exports
  `robots: { index: false, follow: false }`; keep it when adding one.
- **The base path goes through `lib/asset.js`** (or `next/link`) for anything
  written in plain JS or raw `src`/`href` strings. The site is mounted at
  `/rosetta-steps` in production and at `/` locally, so hard-coded `/assets/…`
  breaks Pages.
- **Contact details are duplicated** in the public pages and in the Settings
  seed. Change them together (the table in `README.md` lists the values).
- **localStorage keys are a contract:** `rosetta-admin-<name>`, plus
  `rosetta-admin-seed-version`, `rosetta-admin-session` and
  `rosetta-admin-sidebar`. Both the React store and the plain scripts read the
  same keys, so renaming one orphans a visitor's records.

## Two admin layers, one dashboard

| Path | Layer | What it owns |
| --- | --- | --- |
| `app/admin/(dashboard)/layout.jsx` | React | Shell markup, the pre-paint sign-in guard, `body` classes and `data-admin-page` |
| `components/admin/AdminSidebar.jsx`, `AdminTopbar.jsx` | React | Sidebar, topbar, search field, notification popover markup |
| `components/admin/AdminBoot.jsx` | React | Loads `staff.js` → `admin-store.js` → `admin.js` → the route script, once hydrated; `REACT_SECTIONS` decides whether `admin-sections.js` loads |
| `components/admin/*Section.jsx` | React | Ported sections (students, applications, messages), their dialogs and their interactions |
| `lib/admin/store.js` | React | Seeded collections over the legacy keys (`students`, `applications`, `messages`) |
| `lib/admin/format.js` | React | `number`, `money`, `dateLabel`, `timeLabel`, `initials`, `avatarTone`, `statusLabel`, `uid`, `csv`, `toast` |
| `public/assets/js/admin-store.js` | Plain script | The `RosettaAdmin` global: seeds, `SEED_VERSION` + `MIGRATIONS`, `store()`, modal helpers, formatting copies |
| `public/assets/js/admin.js` | Plain script | Shell behaviour: sidebar collapse/drawer, search, bell, session, badges, sign-out |
| `public/assets/js/admin-sections.js` | Plain script | Sections not yet ported (`donations`, `scholarships`, `analytics`, `pages`, `gallery`, `settings`, `profile`) |
| `public/assets/js/admin-news.js` | Plain script | The story desk (`/admin/news`) |

A route is driven by exactly one of the two layers. If a section has a React
component, its route is listed in `REACT_SECTIONS` and its function is gone from
`admin-sections.js`; loading both would have two scripts writing the same DOM.
`docs/admin-migration.md` is the step-by-step recipe and the list of what is
left.

The seeds in `lib/admin/store.js` mirror the ones in `admin-store.js` record for
record, and `lib/admin/format.js` mirrors the formatting helpers. While both
layers exist, **change both copies in the same commit** and run
`npm run check:seeds`. There is no automated check that the two copies of the
students/applications/messages seeds still agree — compare their output with a
throwaway script when you touch them, or delete the legacy copy first (see the
finish checklist in the playbook).

Ported sections keep the shell's DOM contract, because the shell is still partly
plain script: `#adminSearch` for the search box, `#studentCountBadge`,
`#applicationCountBadge`, `#messageDot` for sidebar counts, `#toast` for
messages, and the CSS class names the stylesheets were written against (the
`bits.jsx` helpers exist for this). Do not rename them without moving the shell
to React in the same change.

## Editing rules of thumb

- Never edit `out/`, `.next/` or `node_modules/` by hand; they are build output.
- Keep `public/assets/css/` class names unless you are restyling both layers.
- `artifacts/` holds screenshots committed on purpose (before/after evidence);
  keep new temporary files out of the repo and out of the project folder.
- Files are stored with LF in the working tree even though Git may warn "LF will
  be replaced by CRLF"; that warning is normal on Windows. Check a change with
  `git diff --numstat` (a whole-file rewrite means something normalised line
  endings).
- Admin links stay plain `<a>`: each admin page is its own document, and a full
  load is what re-runs its scripts. `next/link` would not boot a legacy page.

## Commit style

A sentence-shaped subject ending in a period, describing the change:

```
Port the messages section to React.
```

No attribution footer unless the user asks for the repository's usual one.
