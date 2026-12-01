# Job Finder

Personal, local-first job discovery and matching application. It collects jobs from supported
sources, normalizes and deduplicates them, scores them against your candidate profile with a
deterministic rule-based engine, and tracks saved jobs and applications. All data stays in the
browser (IndexedDB); there is no account and no application backend. The only server code is
a stateless relay function for job APIs that browsers cannot call directly (see Job sources).

Product and technical specifications live in the Markdown documents at the repository root
(`PRD.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `MATCHING_RULES.md`, `COLLECTION_STRATEGY.md`, …).
Progress is tracked in `TASKS.md`.

## Requirements

- Node.js 26 or newer (`.nvmrc`) and npm.

## Setup

```sh
npm install
npx playwright install chromium   # browser used by component and end-to-end tests
npm run dev
```

## Scripts

| Command                 | Purpose                                                           |
| ----------------------- | ----------------------------------------------------------------- |
| `npm run dev`           | Start the development server                                      |
| `npm run build`         | Build the static production bundle into `build/`                  |
| `npm run preview`       | Serve the production build locally                                |
| `npm run check`         | Svelte and TypeScript checks                                      |
| `npm run lint`          | Prettier check and ESLint (includes FSD import boundaries)        |
| `npm run format`        | Format with Prettier                                              |
| `npm run test`          | Unit, integration and browser tests (Node project, then Chromium) |
| `npm run test:run`      | All Vitest projects in parallel, run once                         |
| `npm run test:e2e`      | End-to-end tests (Playwright, builds and previews the app)        |
| `npm run test:deployed` | Smoke tests against a deployed site (`DEPLOY_URL=…`)              |

## Project structure

The code follows Feature-Sliced Design, adapted to SvelteKit. Route files in `src/routes` are thin
entry points; everything else lives in the FSD layers under `src/lib`.

```text
src/
├── routes/        SvelteKit routing entry points (no business logic)
└── lib/
    ├── app/       Global styles, application shell and initialization
    ├── pages/     Route-level page composition
    ├── widgets/   Large self-contained UI sections
    ├── features/  User actions and business capabilities
    ├── entities/  Domain models, validation, repositories, entity UI
    └── shared/    Generic UI kit, infrastructure and utilities
netlify/functions/ Job feed relay (Netlify Function; also served by `vite dev`/`preview`)
tests/e2e/         Playwright end-to-end tests (mocked job feeds)
tests/deployed/    Smoke tests run against a deployed site
```

### Conventions

- A layer imports only from the layers below it, and only through a slice's public API
  (`index.ts`). The aliases make this the default path: `#shared/ui`, `#shared/lib/date`,
  `#entities/job`, `#features/save-job`, `#widgets/job-browser`, `#pages/dashboard`, `#app`.
  ESLint (`no-restricted-imports`) rejects upward and sibling-slice imports.
- Slices are kebab-case directories; segments are `ui`, `model`, `api`, `lib`, `config`.
- Svelte components are PascalCase (`JobCard.svelte`); TypeScript files are kebab-case.
- Unit and integration tests sit next to the code as `*.spec.ts` (Node); component tests are
  `*.svelte.spec.ts` and run in a real browser through Vitest browser mode.

### Design conventions

Design tokens are defined once in `src/lib/app/styles/app.css` (`@theme`) and used through
Tailwind utilities; components do not hardcode palette values.

| Token                                                                  | Use                                           |
| ---------------------------------------------------------------------- | --------------------------------------------- |
| `background`, `surface`, `subtle`                                      | Page background, cards and panels, quiet fill |
| `foreground`, `muted`                                                  | Primary and secondary text                    |
| `border`                                                               | Dividers and component outlines               |
| `primary`, `primary-hover`, `primary-foreground`, `primary-soft`       | Indigo accent, active navigation, soft badges |
| `success`, `warning`, `destructive`, `info` (each with a `-soft` fill) | Status colors, always paired with text        |
| `rounded-control` (8px), `rounded-card` (12px)                         | Controls and cards                            |
| `shadow-overlay`                                                       | Dialogs, menus and toasts only                |

- Typography is Inter (self-hosted). Controls are 36px high (`h-9`), small controls 32px.
- Spacing follows an 8px rhythm on Tailwind's 4px scale; breakpoints are Tailwind's defaults and
  the sidebar is fixed from `lg` (1024px) upwards, an off-canvas drawer below.
- Cards are border-based without shadows. The design scope is light theme only.
- Generic UI lives in `#shared/ui`; reuse it before creating a new component.

## Build

`npm run build` writes a static site to `build/` with `@sveltejs/adapter-static`. Every route is
served by the SPA fallback page `200.html` (`static/_redirects`). The build embeds a
Content-Security-Policy `<meta>` tag with hashes of SvelteKit's inline script (`csp` in
`vite.config.ts`); allowed network origins are the app itself and the supported job feeds.

## Deployment (Netlify + GitHub Actions)

`.github/workflows/ci.yml` runs on every push and pull request:

1. **verify** — `npm ci`, type check, lint and format check, unit and browser tests, production
   build and end-to-end tests. The tested `build/` folder is kept as an artifact; on failure the
   Playwright report is uploaded.
2. **deploy-preview** (pull requests) — uploads that artifact to a Netlify preview at
   `pr-<number>--<site>.netlify.app`, comments the URL on the pull request, then runs the
   deployed smoke tests against it.
3. **deploy-production** (pushes to `main`) — uploads the artifact to production in the GitHub
   `production` environment, then runs the smoke tests against the live site.

Netlify never builds: deploys use `netlify deploy --no-build`, so the exact files that passed
the checks are published. `netlify.toml` adds security headers (frame denial, `nosniff`,
referrer and permissions policies, HSTS) and cache headers (immutable hashed assets,
revalidated HTML).

### One-time setup

1. Create a Netlify site without connecting a Git repository (for example `netlify sites:create`
   or "Add new site → Deploy manually"), and copy its **Site ID** (Site configuration → General).
2. Create a Netlify personal access token (User settings → Applications → Personal access tokens).
3. In the GitHub repository, add the secrets `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`
   (Settings → Secrets and variables → Actions).
4. Optional: in Settings → Environments → `production`, require a reviewer before production
   deploys.

### Rollback

Netlify keeps every deploy. To roll back, open the site's **Deploys** list and choose
"Publish deploy" on an earlier production deploy, or revert the commit on `main` so the pipeline
deploys the previous code again.

## Job sources

| Source           | Method          | Status                                                                |
| ---------------- | --------------- | --------------------------------------------------------------------- |
| Remote OK        | Public JSON API | Supported (verified from the browser, CORS allowed)                   |
| We Work Remotely | Public RSS feed | Supported (verified from the browser, CORS allowed)                   |
| Jobicy           | Public JSON API | Supported; requested at most once an hour                             |
| Remotive         | Public JSON API | Supported; requested at most every 6 hours, small free feed           |
| Arbeitnow        | Public JSON API | Supported, off by default (mostly on-site jobs in Europe)             |
| Himalayas        | Public JSON API | Supported through the job feed relay (no CORS); cached 30 minutes     |
| Greenhouse       | Public JSON API | Supported for companies you add (board name from the job board URL)   |
| Lever            | Public JSON API | Supported for companies you add                                       |
| Ashby            | Public JSON API | Supported for companies you add; unlisted postings are skipped        |
| Working Nomads   | —               | Not integrated: undocumented endpoint, unclear terms (D25)            |
| LinkedIn         | —               | Not supported: no permitted automated method; manual search link only |
| Glints           | —               | Not supported: as above                                               |
| Indeed           | —               | Not supported: as above                                               |
| Wellfound        | —               | Not supported: as above                                               |

## Limitations

- **Collection runs only while the app is open.** No server collects for you; automatic collection is
  checked at startup, when the tab becomes visible, gains focus or comes back online, and every
  minute while visible (default interval 30 minutes).
- **Data lives in this browser only.** IndexedDB belongs to the browser profile and device;
  deploying or opening the site elsewhere does not move it, and clearing site data deletes it.
  Use Settings → Download full backup (.zip) to keep a copy and Import backup to restore it. The
  JSON export does not contain CV files.
- **Import merges, it never deletes.** Records newer on this device are kept, and a backup's
  profile or preferences never replace different ones already present (reset first for a full
  restore).
- **Matching is rule-based.** Listings name skills without saying which are required, so all
  mentioned skills count as required; salaries in different currencies are not compared.

Known open questions and decisions are tracked in `TASKS.md` (Decision Log and Known
Limitations).
