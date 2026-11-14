# Job Finder

Personal, local-first job discovery and matching application. It collects jobs from supported
sources, normalizes and deduplicates them, scores them against your candidate profile with a
deterministic rule-based engine, and tracks saved jobs and applications. All data stays in the
browser (IndexedDB); there is no backend and no account.

Product and technical specifications live in the Markdown documents at the repository root
(`PRD.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `MATCHING_RULES.md`, `COLLECTION_STRATEGY.md`, …).
Progress is tracked in `TASKS.md`.

## Requirements

- Node.js (active LTS or newer) and npm.

## Setup

```sh
npm install
npx playwright install chromium   # browser used by component and end-to-end tests
npm run dev
```

## Scripts

| Command            | Purpose                                                    |
| ------------------ | ---------------------------------------------------------- |
| `npm run dev`      | Start the development server                               |
| `npm run build`    | Build the static production bundle into `build/`           |
| `npm run preview`  | Serve the production build locally                         |
| `npm run check`    | Svelte and TypeScript checks                               |
| `npm run lint`     | Prettier check and ESLint (includes FSD import boundaries) |
| `npm run format`   | Format with Prettier                                       |
| `npm run test:run` | Unit, integration and component tests (Vitest), run once   |
| `npm run test`     | Same as `test:run`                                         |
| `npm run test:e2e` | End-to-end tests (Playwright, builds and previews the app) |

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
tests/e2e/         Playwright end-to-end tests
```

### Conventions

- A layer imports only from the layers below it, and only through a slice's public API
  (`index.ts`). The aliases make this the default path: `#shared/ui`, `#shared/lib/date`,
  `#entities/job`, `#features/save-job`, `#widgets/job-list`, `#pages/dashboard`, `#app`.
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
