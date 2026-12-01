# ARCHITECTURE.md

# Job Finder — Application Architecture

## 1. Overview

Job Finder is a personal job discovery and matching application built with SvelteKit and TypeScript.

The application follows **Feature-Sliced Design (FSD)** as its primary frontend architecture methodology.

The main architectural goals are:

- Maintain a modular and scalable codebase.
- Organize code around business domains rather than technical file types.
- Keep business logic independent from UI components.
- Enforce clear boundaries between application layers.
- Make features independently maintainable and testable.
- Support local-first data management.
- Make job source integrations extensible through adapters.
- Allow new features to be added without restructuring the entire application.

### Architecture decisions

| Concern           | Decision                                                            |
| ----------------- | ------------------------------------------------------------------- |
| Framework         | SvelteKit                                                           |
| Language          | TypeScript                                                          |
| Architecture      | Feature-Sliced Design                                               |
| Styling           | Tailwind CSS                                                        |
| Application model | Client-side, local-first                                            |
| Backend           | No application backend; one stateless job feed relay function (D22) |
| Persistence       | Browser storage                                                     |
| Job collection    | Source-specific adapters                                            |
| Matching          | Rule-based + AI-ready architecture                                  |
| Application scope | Personal / single user                                              |

Refer to `TECH_STACK.md` for technology-specific configuration and dependencies.

---

## 2. Architectural Principles

The application MUST follow these principles.

### 2.1 Feature-Sliced Design

Organize application code using the following hierarchy:

1. Layers — define architectural responsibility and dependency direction.
2. Slices — organize code by business domain.
3. Segments — organize code by technical responsibility.

Do not organize the entire application using a traditional structure such as:

```text
components/
services/
hooks/
utils/
types/
```

Instead, keep code close to the domain or feature that owns it.

### 2.2 Separation of Concerns

Each module should have one clearly defined responsibility.

Examples:

- Job entities own job-related data and basic job operations.
- Job collection features own the collection workflow.
- Job matching features own matching calculations.
- Job pages own page composition.
- Shared modules own reusable infrastructure and utilities.

UI components should not contain complex business logic.

### 2.3 Local-First Architecture

The application should work primarily with locally stored data.

The browser is responsible for:

- Persisting job listings.
- Managing user preferences.
- Managing candidate profiles.
- Managing saved jobs.
- Tracking job applications.
- Managing collection history.

Do not introduce a backend dependency for functionality that can be handled locally.

### 2.4 Extensibility

Features must be designed so that new job sources, matching criteria, and application capabilities can be added without modifying unrelated modules.

### 2.5 Type Safety

- Use TypeScript throughout the application.
- Avoid `any`.
- Define explicit interfaces and types.
- Validate external data before using it.
- Do not trust scraped or imported data structures.

---

## 3. Feature-Sliced Design Layers

The application uses six FSD layers.

```text
src/
├── app/
├── pages/
├── widgets/
├── features/
├── entities/
└── shared/
```

The dependency direction is:

```text
app
 │
 ▼
pages
 │
 ▼
widgets
 │
 ▼
features
 │
 ▼
entities
 │
 ▼
shared
```

This diagram represents the permitted dependency direction, not a requirement that every layer must import the layer immediately below it.

### 3.1 App Layer

**Responsibility:** Application initialization and global configuration.

Contains:

- Global styles.
- Root application configuration.
- Global providers.
- Application-wide initialization.
- Global error handling.
- Global layout configuration.

Example:

```text
app/
├── styles/
│   ├── globals.css
│   └── tailwind.css
│
├── providers/
│   └── index.ts
│
├── config/
│   └── app-config.ts
│
└── lib/
    └── initialization.ts
```

Rules:

- App can import from all lower layers.
- App must not contain business-specific feature implementations.
- Avoid placing reusable domain logic in App.

### 3.2 Pages Layer

**Responsibility:** Represent complete application pages.

Each slice represents a route-level page or a substantial page context.

Proposed slices:

```text
pages/
├── dashboard/
├── discover-jobs/
├── job-details/
├── saved-jobs/
├── applications/
├── candidate-profile/
├── job-preferences/
├── collection-history/
└── settings/
```

Each page may contain:

```text
dashboard/
├── ui/
│   └── dashboard-page.svelte
├── model/
│   └── dashboard-state.svelte.ts
└── index.ts
```

Rules:

- Pages compose widgets, features, and entities.
- Pages should not implement complex business logic.
- Pages should not directly access browser storage.
- Pages should not contain source-specific collection implementations.
- Each page exposes a public API through `index.ts`.

Not every page needs every segment.

### 3.3 Widgets Layer

**Responsibility:** Large, self-contained UI compositions that represent substantial parts of the interface.

Proposed slices:

```text
widgets/
├── app-sidebar/
├── app-header/
├── job-search-panel/
├── job-list/
├── job-detail-panel/
├── job-match-summary/
├── candidate-profile-summary/
├── collection-status/
└── application-overview/
```

Example:

```text
job-list/
├── ui/
│   ├── job-list.svelte
│   ├── job-list-item.svelte
│   └── job-list-skeleton.svelte
│
├── model/
│   └── job-list-state.svelte.ts
│
└── index.ts
```

Rules:

- Widgets can compose features and entities.
- Widgets must not import other widgets from the same layer.
- Widgets should not own unrelated business operations.
- Keep widget-specific state inside its own slice.

### 3.4 Features Layer

**Responsibility:** Implement user actions and business capabilities that deliver direct value.

Proposed slices:

```text
features/
├── collect-jobs/
├── search-jobs/
├── filter-jobs/
├── save-job/
├── update-job-status/
├── manage-candidate-profile/
├── manage-job-preferences/
├── import-cv/
├── calculate-job-match/
├── track-application/
├── export-jobs/
└── manage-job-sources/
```

Example:

```text
collect-jobs/
├── ui/
│   └── collect-jobs-button.svelte
│
├── model/
│   ├── collect-jobs.svelte.ts
│   └── collection.types.ts
│
├── lib/
│   ├── collection-orchestrator.ts
│   ├── source-registry.ts
│   └── adapters/
│       ├── remoteok.adapter.ts
│       ├── weworkremotely.adapter.ts
│       ├── jobicy.adapter.ts
│       ├── arbeitnow.adapter.ts
│       ├── remotive.adapter.ts
│       ├── himalayas.adapter.ts   (reads /api/feeds/himalayas)
│       ├── company-boards.ts      (one request per company, failures per company)
│       ├── greenhouse.adapter.ts
│       ├── lever.adapter.ts
│       ├── ashby.adapter.ts
│       ├── linkedin.adapter.ts
│       ├── indeed.adapter.ts
│       ├── glints.adapter.ts
│       └── wellfound.adapter.ts
│
└── index.ts
```

Rules:

- Features can import entities and shared modules.
- Features must not import other feature slices directly.
- Features must not depend on pages or widgets.
- Each feature must have a clearly defined responsibility.
- Business logic must be independent from UI components.
- Source integrations must respect each platform's access policies and technical restrictions.

When two features need common functionality, move genuinely reusable functionality into an appropriate lower layer or compose both features at the widget/page level.

### 3.5 Entities Layer

**Responsibility:** Represent the core business concepts and their associated data models.

Proposed slices:

```text
entities/
├── job/
├── candidate-profile/
├── resume/
├── skill/
├── job-source/
└── application/
```

Example:

```text
job/
├── ui/
│   ├── job-card.svelte
│   ├── job-badge.svelte
│   └── job-salary.svelte
│
├── model/
│   ├── job.types.ts
│   ├── job.schema.ts
│   └── job.utils.ts
│
└── index.ts
```

Rules:

- Entities own their domain models and basic domain operations.
- Entities must not import other entity slices directly.
- Entities must not depend on features, widgets, or pages.
- Entity UI components should remain focused on displaying their entity.
- Complex workflows belong in the Features layer.

### 3.6 Shared Layer

**Responsibility:** Provide reusable infrastructure and utilities that are not owned by a specific business feature.

Proposed structure:

```text
shared/
├── ui/
│   ├── button/
│   ├── input/
│   ├── dialog/
│   ├── dropdown/
│   ├── badge/
│   ├── tooltip/
│   ├── skeleton/
│   └── empty-state/
│
├── lib/
│   ├── storage/
│   ├── browser/
│   ├── date/
│   ├── validation/
│   ├── file/
│   └── errors/
│
├── api/
│   └── external/
│
├── config/
│   └── constants.ts
│
└── types/
    └── common.types.ts
```

Rules:

- Shared must not import from any other FSD layer.
- Only place genuinely reusable functionality here.
- Do not turn Shared into a dumping ground.
- Avoid creating abstractions without an actual reuse requirement.

---

## 4. SvelteKit Routing Integration

SvelteKit uses file-based routing through `src/routes`.

FSD uses the Pages layer to organize page implementations.

These responsibilities must remain separate.

### 4.1 Routing Structure

```text
src/
├── routes/
│   ├── +layout.svelte
│   ├── +layout.ts
│   ├── +page.svelte
│   │
│   ├── jobs/
│   │   ├── +page.svelte
│   │   └── [id]/
│   │       └── +page.svelte
│   │
│   ├── saved/
│   │   └── +page.svelte
│   │
│   ├── applications/
│   │   └── +page.svelte
│   │
│   ├── profile/
│   │   └── +page.svelte
│   │
│   ├── preferences/
│   │   └── +page.svelte
│   │
│   ├── collection/
│   │   └── +page.svelte
│   │
│   └── settings/
│       └── +page.svelte
│
├── app.html
├── app.d.ts
│
├── app/
├── pages/
├── widgets/
├── features/
├── entities/
└── shared/
```

### 4.2 Routing Responsibilities

Files inside `src/routes` act as thin routing entry points.

Example:

`src/routes/jobs/+page.svelte`

```svelte
<script lang="ts">
	import { DiscoverJobsPage } from '$pages/discover-jobs';
</script>

<DiscoverJobsPage />
```

`src/pages/discover-jobs/index.ts`

```ts
export { default as DiscoverJobsPage } from './ui/discover-jobs-page.svelte';
```

The route file should not contain:

- Business logic.
- Database operations.
- Job collection implementation.
- Matching calculations.
- Complex UI composition.

These responsibilities belong in their respective FSD modules.

### 4.3 Dynamic Routes

Example:

`src/routes/jobs/[id]/+page.svelte`

```svelte
<script lang="ts">
	import { JobDetailsPage } from '$pages/job-details';

	let { data } = $props();
</script>

<JobDetailsPage jobId={data.id} />
```

Route-specific data loading should be kept in SvelteKit route load files when appropriate, while business operations remain in their owning modules.

---

## 5. Import Rules and Public APIs

Import boundaries are a fundamental requirement of this architecture.

### 5.1 Layer Dependency Rules

| Layer    | Allowed dependencies                       |
| -------- | ------------------------------------------ |
| App      | Pages, Widgets, Features, Entities, Shared |
| Pages    | Widgets, Features, Entities, Shared        |
| Widgets  | Features, Entities, Shared                 |
| Features | Entities, Shared                           |
| Entities | Shared                                     |
| Shared   | Shared internal modules only               |

### 5.2 Same-Layer Restrictions

Slices within the same layer must not directly import each other.

For example:

```ts
// NOT ALLOWED
import { saveJob } from '$features/save-job';
```

Inside another feature slice.

Instead, compose the functionality at a higher layer or extract genuinely shared functionality into a lower layer.

### 5.3 Public API

Every FSD slice must expose its intended public interface through `index.ts`.

Example:

```text
features/save-job/
├── model/
│   └── save-job.svelte.ts
├── ui/
│   └── save-job-button.svelte
└── index.ts
```

```ts
// features/save-job/index.ts

export { default as SaveJobButton } from './ui/save-job-button.svelte';

export { saveJob, removeSavedJob } from './model/save-job.svelte';
```

External consumers must import from the slice public API:

```ts
import { SaveJobButton } from '$features/save-job';
```

Avoid importing internal implementation files directly:

```ts
// NOT ALLOWED
import { saveJob } from '$features/save-job/model/save-job.svelte';
```

Exceptions may be made for internal imports within the same slice.

### 5.4 Avoid Circular Dependencies

- Do not import from a higher layer.
- Do not create cross-slice dependencies at the same layer.
- Avoid re-export cycles.
- Keep dependencies explicit.
- Prefer composition over hidden dependencies.

---

## 6. Application Data Flow

The application follows a local-first data flow.

```text
                  USER INTERACTION
                         │
                         ▼
                   SVELTEKIT ROUTE
                         │
                         ▼
                    PAGE LAYER
                         │
                         ▼
                   WIDGET LAYER
                         │
                         ▼
                  FEATURE LAYER
                         │
             ┌───────────┴───────────┐
             ▼                       ▼
        ENTITY LAYER            SHARED LAYER
             │                       │
             ▼                       ▼
       Domain Models           Storage Services
             │                       │
             └───────────┬───────────┘
                         ▼
                  BROWSER STORAGE
                         │
                         ▼
                  PERSISTED DATA
```

### Data flow rules

1. UI components trigger actions.
2. Features execute business operations.
3. Entities provide domain models and domain-related operations.
4. Shared provides generic storage and infrastructure.
5. Persisted data is validated before being used.
6. UI receives updated state through the appropriate reactive model.

Do not let UI components directly manipulate IndexedDB or localStorage.

---

## 7. Job Collection Architecture

Job collection must use a modular adapter-based design.

Each source has an independent adapter.

```text
             COLLECT JOBS FEATURE
                       │
                       ▼
              COLLECTION ORCHESTRATOR
                       │
                       ▼
                 SOURCE REGISTRY
                       │
          ┌────────────┼────────────┐
          ▼            ▼            ▼
       Adapter A   Adapter B    Adapter C
          │            │            │
          ▼            ▼            ▼
      Raw Jobs     Raw Jobs     Raw Jobs
          │            │            │
          └────────────┼────────────┘
                       ▼
                 DATA NORMALIZER
                       │
                       ▼
                 DATA VALIDATOR
                       │
                       ▼
                 DEDUPLICATION
                       │
                       ▼
                JOB PERSISTENCE
                       │
                       ▼
                   INDEXEDDB
```

### 7.1 Adapter Contract

Every source adapter must follow a common interface.

Example:

```ts
export interface JobSourceAdapter {
	readonly sourceId: string;

	collect(options: JobCollectionOptions): Promise<JobCollectionResult>;
}
```

The exact types must be defined in the appropriate domain and feature modules.

### 7.2 Adapter Responsibilities

Each adapter is responsible for:

- Communicating with its supported source.
- Handling source-specific request formats.
- Parsing source-specific responses.
- Mapping source data into the normalized format.
- Handling source-specific errors.
- Respecting rate limits and access restrictions.

The collection orchestrator is responsible for:

- Selecting enabled sources.
- Running collection tasks.
- Coordinating adapter execution.
- Reporting collection progress.
- Handling partial failures.
- Sending collected records to normalization and persistence.

### 7.3 Important Restrictions

- Never assume that a platform provides a public API.
- Never invent API endpoints.
- Do not bypass authentication, CAPTCHAs, paywalls, or anti-bot protections.
- Respect platform terms, robots policies where applicable, and rate limits.
- Do not expose private credentials in client-side code.
- Handle unavailable sources gracefully.
- Do not let one failed adapter terminate the entire collection process.
- Automatic collection must account for browser lifecycle limitations.

If a source requires server-side credentials or infrastructure that cannot safely operate in a browser, document it as an integration limitation rather than implementing an unsafe workaround.

---

## 8. Job Matching Architecture

Matching logic belongs in the Features layer.

The matching engine should be independent of UI presentation.

```text
          CANDIDATE PROFILE
                  │
                  ▼
            MATCHING FEATURE
                  ▲
                  │
             JOB ENTITY
                  │
                  ▼
           MATCHING ENGINE
                  │
        ┌─────────┴──────────┐
        ▼                    ▼
   RULE-BASED             AI MATCHING
   MATCHING               (FUTURE)
        │                    │
        └─────────┬──────────┘
                  ▼
             MATCH RESULT
                  │
                  ▼
             JOB RANKING
                  │
                  ▼
              UI DISPLAY
```

Responsibilities:

- Extract relevant candidate attributes.
- Evaluate job requirements.
- Calculate matching scores.
- Generate match explanations.
- Rank matching opportunities.

The rule-based engine should be the primary implementation for MVP.

AI matching must be optional and must not be required for core application functionality.

Scoring rules and weights belong in `MATCHING_RULES.md`, not in UI components.

---

## 9. State Management

Use Svelte 5 runes for reactive application state.

State should be organized according to ownership.

### Local Component State

Use for:

- Dropdown visibility.
- Modal visibility.
- Temporary input values.
- UI-only interactions.

### Feature State

Use for:

- Job collection progress.
- Search and filter interactions.
- Save job actions.
- Matching execution state.

### Entity State

Use for:

- Job data access and domain-level operations.
- Candidate profile data.
- Application records.

### Application State

Use for genuinely global state such as:

- Application preferences.
- Global notifications.
- Application initialization status.

### State Management Rules

- Do not put every state in a global store.
- Keep state close to the module that owns it.
- Avoid duplicating persisted data in multiple stores.
- Use derived state when values can be calculated.
- Keep UI state separate from persistent domain data.
- Do not use Svelte context as a replacement for clear module ownership.

---

## 10. Storage Architecture

The application uses browser storage.

Proposed division:

| Data                 | Storage      |
| -------------------- | ------------ |
| User preferences     | localStorage |
| Application settings | localStorage |
| Job listings         | IndexedDB    |
| Candidate profile    | IndexedDB    |
| Resume files         | IndexedDB    |
| Saved jobs           | IndexedDB    |
| Application tracking | IndexedDB    |
| Collection history   | IndexedDB    |

IndexedDB is the primary persistence layer for structured and potentially large datasets.

Dexie may be used as the IndexedDB abstraction if approved in `TECH_STACK.md`.

Storage responsibilities must remain inside Shared infrastructure, while domain-specific repositories and operations remain inside their respective entity modules.

### Storage Rules

- Never access browser storage during server-side module initialization.
- Access browser-only APIs through client-safe boundaries.
- Handle storage failures.
- Validate stored data when reading it.
- Support schema versioning and migrations.
- Avoid storing large binary files in localStorage.
- Avoid direct storage access from UI components.

See `STORAGE.md` for detailed persistence rules.

---

## 11. Error Handling

Errors must be handled at the layer responsible for the operation.

| Error                  | Responsibility           |
| ---------------------- | ------------------------ |
| Source API failure     | Source adapter           |
| Collection failure     | Collection orchestrator  |
| Invalid external data  | Validation / normalizer  |
| Storage failure        | Storage infrastructure   |
| Matching failure       | Matching feature         |
| Page rendering failure | SvelteKit error handling |
| User input validation  | Owning feature           |

### Error Handling Rules

- Do not silently swallow errors.
- Use typed errors where useful.
- Provide actionable error messages.
- Log technical details appropriately.
- Avoid exposing sensitive implementation details to users.
- Handle partial collection failures independently.

---

## 12. Testing Architecture

Tests should be organized close to their implementation or in a dedicated test directory, depending on the test type.

Recommended testing levels:

### Unit Tests

Test:

- Domain models.
- Data normalization.
- Deduplication.
- Matching calculations.
- Validation.
- Utility functions.
- Adapter response parsing.

### Integration Tests

Test:

- Storage repositories.
- Collection orchestration.
- Source registry.
- Feature interactions.
- Data persistence.

### End-to-End Tests

Test:

- Application navigation.
- Job discovery.
- Search and filtering.
- Saving jobs.
- CV management.
- Matching results.
- Application tracking.

Business logic must be testable without rendering Svelte components.

Refer to `TESTING.md` for detailed test conventions.

---

## 13. Naming Conventions

| Item              | Convention       | Example                      |
| ----------------- | ---------------- | ---------------------------- |
| FSD layers        | lowercase        | `features/`                  |
| Slice names       | kebab-case       | `save-job/`                  |
| Segment names     | lowercase        | `model/`                     |
| Svelte components | kebab-case       | `job-card.svelte`            |
| TypeScript files  | kebab-case       | `job.types.ts`               |
| Interfaces        | PascalCase       | `JobSourceAdapter`           |
| Types             | PascalCase       | `JobStatus`                  |
| Functions         | camelCase        | `saveJob()`                  |
| Constants         | UPPER_SNAKE_CASE | `DEFAULT_PAGE_SIZE`          |
| Public API        | `index.ts`       | `features/save-job/index.ts` |

Use consistent naming throughout the codebase.

---

## 14. Architecture Enforcement

Claude Code must maintain FSD boundaries throughout development.

Before implementing a module:

1. Identify its business responsibility.
2. Determine the correct FSD layer.
3. Determine the owning slice.
4. Determine the necessary segments.
5. Check existing modules before creating new ones.
6. Expose intended public interfaces through `index.ts`.

Before completing a task:

- Check import direction.
- Check same-layer dependencies.
- Check for circular imports.
- Check for duplicated business logic.
- Check whether reusable functionality belongs in Shared.
- Run TypeScript checks.
- Run relevant tests.

Architecture violations must be corrected rather than documented as permanent exceptions.

An FSD architecture linter may be introduced when appropriate.

---

## 15. Development Guidelines for Claude Code

Claude Code MUST follow these rules:

1. Read `CLAUDE.md` and all relevant project documentation before implementing features.
2. Follow the approved technology stack in `TECH_STACK.md`.
3. Follow the FSD architecture defined in this document.
4. Do not create arbitrary top-level folders that violate the architecture.
5. Do not place business logic inside Svelte route files.
6. Do not put all reusable components into one generic components directory.
7. Do not create unnecessary abstractions.
8. Do not make cross-slice imports that violate FSD.
9. Do not bypass public APIs.
10. Do not introduce a backend without explicit approval.
11. Do not invent unsupported source integrations.
12. Do not change architectural decisions silently.
13. Update documentation when an approved architectural decision changes.
14. Run type checking and relevant tests after implementation.

If a requirement conflicts with this architecture, identify the conflict and request clarification before making a significant architectural change.

---

## 16. Architecture References

Official Feature-Sliced Design documentation:

- Overview: https://feature-sliced.design/docs/get-started/overview
- Layers: https://feature-sliced.design/docs/reference/layers
- Slices and Segments: https://feature-sliced.design/docs/reference/slices-segments
- Public API: https://feature-sliced.design/docs/reference/public-api

Official SvelteKit documentation:

- https://svelte.dev/docs/kit

---

## 17. Summary

Job Finder uses a layered, modular architecture based on Feature-Sliced Design.

The architecture separates:

- Application initialization.
- Route-level page composition.
- Large UI compositions.
- User-facing business capabilities.
- Core business entities.
- Reusable infrastructure.

SvelteKit handles routing, Svelte 5 handles reactive UI state, and browser storage provides local-first persistence.

Job collection and matching are isolated business capabilities that can evolve independently.

**The primary architectural objective is to keep the application modular, maintainable, testable, and extensible as Job Finder grows.**
