# COMPONENTS.md

# Job Finder — Component Architecture (Feature-Sliced Design)

## 1. Purpose

This document defines the component architecture and organization rules for the Job Finder application.

The application must follow an adapted Feature-Sliced Design (FSD) architecture.

The primary goal is to organize components and application modules based on their business responsibilities, domain boundaries, and reuse scope.

This document establishes:

- Component ownership and responsibilities.
- FSD layer organization.
- Slice and segment conventions.
- Component placement rules.
- Cross-layer import restrictions.
- Component composition guidelines.
- Implementation conventions for Claude Code.

**IMPORTANT:** Claude Code must follow this document when creating, moving, modifying, or importing components.

Do not organize the entire application around a single global `components/` directory.

---

## 2. Architecture Principles

The component architecture must follow these principles:

### 2.1 Feature-Sliced Design

Organize application code using the following FSD layers:

1. `app`
2. `pages`
3. `widgets`
4. `features`
5. `entities`
6. `shared`

Each layer has a specific responsibility.

### 2.2 Separation of Concerns

Separate:

- UI presentation.
- Business logic.
- Domain models.
- Application workflows.
- Data access.
- Shared utilities.

Components should not directly implement unrelated business operations.

### 2.3 High Cohesion

Related components, types, models, and logic should be grouped within the same slice whenever possible.

### 2.4 Controlled Reusability

Do not move components into `shared` simply because they are reused.

A component belongs to the layer that owns its responsibility.

### 2.5 Explicit Dependencies

Modules must depend only on permitted lower-level FSD layers.

Avoid circular dependencies and hidden cross-feature coupling.

---

## 3. FSD Layer Responsibilities

### 3.1 App Layer

Location: `src/lib/app/`

Responsibility:

- Application initialization.
- Global configuration.
- Global providers.
- Global styles.
- Application-level setup.
- Root application composition.

Examples:

- Global CSS.
- Theme configuration.
- Application initialization.
- Global state initialization.
- Application-wide error handling.

Rules:

- Do not put ordinary reusable UI components here.
- Do not put domain-specific business logic here.
- Keep application initialization separate from feature implementation.

### 3.2 Pages Layer

Location: `src/lib/pages/`

Responsibility:

- Compose widgets and features into complete page-level interfaces.
- Provide page-specific layouts.
- Connect page-level data and state.
- Coordinate page-specific interactions.

Examples:

- DashboardPage.
- DiscoverJobsPage.
- RecommendationsPage.
- MyCVPage.
- SavedJobsPage.
- ApplicationsPage.

Rules:

- Pages should primarily compose lower-level slices.
- Avoid implementing complex business logic directly inside page components.
- Avoid duplicating widgets between pages.
- Keep route-specific composition inside the appropriate page slice.

### 3.3 Widgets Layer

Location: `src/lib/widgets/`

Responsibility:

- Build substantial, self-contained UI sections.
- Combine entities, features, and shared UI components.
- Represent meaningful application interface blocks.

Examples:

- AppSidebar.
- AppHeader.
- DashboardOverview.
- JobList.
- JobDetailPanel.
- RecommendationList.
- ApplicationOverview.

Rules:

- Widgets may compose multiple lower-level slices.
- Widgets must not import from `pages`.
- Widgets must not directly depend on other widgets.
- Keep widgets focused on a single meaningful interface responsibility.

### 3.4 Features Layer

Location: `src/lib/features/`

Responsibility:

- Implement user interactions and business actions.
- Coordinate user input with application logic.
- Encapsulate workflows that deliver a specific user capability.

Examples:

- SearchJobs.
- FilterJobs.
- SaveJob.
- RemoveSavedJob.
- UploadCV.
- UpdateCV.
- ApplyToJob.
- TrackApplication.
- UpdateApplicationStatus.

Rules:

- A feature should represent a meaningful user action or capability.
- Features may use entities and shared modules.
- Features must not import widgets or pages.
- Do not create a feature for every button or simple UI element.
- Avoid combining unrelated actions into one feature.

### 3.5 Entities Layer

Location: `src/lib/entities/`

Responsibility:

- Represent core business entities.
- Define domain models and types.
- Provide entity-related UI.
- Contain reusable domain-specific logic.

Core entities:

- Job.
- CV.
- Application.
- UserProfile.
- Company.

Examples:

- JobCard.
- JobMetadata.
- JobMatchScore.
- CVSummary.
- ApplicationStatusBadge.
- CompanyLogo.

Rules:

- Entities represent business concepts, not user workflows.
- Entity components must not own application-level actions.
- Entity models must be independent of page-specific UI.
- Keep entity-specific types, model logic, and UI together.

### 3.6 Shared Layer

Location: `src/lib/shared/`

Responsibility:

- Provide reusable infrastructure and generic functionality.
- Contain components and utilities that are not specific to any business domain.

Segments:

- `ui/` — Generic UI components.
- `lib/` — Utility functions and helpers.
- `api/` — Generic HTTP and external communication infrastructure.
- `config/` — Shared configuration.
- `types/` — Generic TypeScript types.
- `assets/` — Shared static assets.

Examples:

- Button.
- Input.
- Dialog.
- Select.
- Badge.
- Card.
- Tooltip.
- Skeleton.
- EmptyState.
- Date formatting utility.
- File validation utility.

Rules:

- Shared modules must not import business-specific entities, features, widgets, or pages.
- Avoid putting components here solely to make imports easier.
- Keep shared modules independent of application business rules.

---

## 4. Project Directory Structure

Use the following structure as the architectural reference.

SvelteKit's `src/routes/` remains the routing entry point. FSD layers are organized under `src/lib/`.

```text
src/
├── app/
│   └── ...
│
├── routes/
│   ├── +layout.svelte
│   ├── +page.svelte
│   ├── discover-jobs/
│   │   └── +page.svelte
│   ├── recommendations/
│   │   └── +page.svelte
│   ├── my-cv/
│   │   └── +page.svelte
│   ├── saved-jobs/
│   │   └── +page.svelte
│   └── applications/
│       └── +page.svelte
│
└── lib/
    ├── app/
    │   ├── styles/
    │   ├── providers/
    │   ├── config/
    │   └── index.ts
    │
    ├── pages/
    │   ├── dashboard/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   └── index.ts
    │   │
    │   ├── discover-jobs/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   └── index.ts
    │   │
    │   ├── recommendations/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   └── index.ts
    │   │
    │   ├── my-cv/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   └── index.ts
    │   │
    │   ├── saved-jobs/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   └── index.ts
    │   │
    │   └── applications/
    │       ├── ui/
    │       ├── model/
    │       └── index.ts
    │
    ├── widgets/
    │   ├── app-sidebar/
    │   │   ├── ui/
    │   │   └── index.ts
    │   │
    │   ├── app-header/
    │   │   ├── ui/
    │   │   └── index.ts
    │   │
    │   ├── job-list/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   └── index.ts
    │   │
    │   ├── job-detail-panel/
    │   │   ├── ui/
    │   │   └── index.ts
    │   │
    │   └── dashboard-overview/
    │       ├── ui/
    │       ├── model/
    │       └── index.ts
    │
    ├── features/
    │   ├── search-jobs/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   ├── lib/
    │   │   └── index.ts
    │   │
    │   ├── filter-jobs/
    │   ├── save-job/
    │   ├── remove-saved-job/
    │   ├── upload-cv/
    │   ├── update-cv/
    │   ├── apply-to-job/
    │   ├── track-application/
    │   └── update-application-status/
    │
    ├── entities/
    │   ├── job/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   ├── lib/
    │   │   └── index.ts
    │   │
    │   ├── cv/
    │   │   ├── ui/
    │   │   ├── model/
    │   │   ├── lib/
    │   │   └── index.ts
    │   │
    │   ├── application/
    │   ├── user-profile/
    │   └── company/
    │
    └── shared/
        ├── ui/
        ├── lib/
        ├── api/
        ├── config/
        ├── types/
        └── assets/
```

This is a reference structure, not a requirement to create every directory immediately.

Create slices and segments when they are needed by actual implementation tasks.

---

## 5. Segment Conventions

FSD slices are divided into segments based on technical responsibility.

Use the following conventions:

| Segment   | Responsibility                            |
| --------- | ----------------------------------------- |
| `ui/`     | Svelte components and UI composition      |
| `model/`  | State, stores, business models, and types |
| `api/`    | Data fetching and external communication  |
| `lib/`    | Internal helper functions and utilities   |
| `config/` | Slice-specific configuration              |

Not every slice needs every segment.

Create only the segments required by the slice.

### Example: Job Entity

```text
entities/job/
├── ui/
│   ├── JobCard.svelte
│   ├── JobMetadata.svelte
│   └── JobMatchScore.svelte
│
├── model/
│   ├── types.ts
│   └── constants.ts
│
├── lib/
│   └── format-job-salary.ts
│
└── index.ts
```

### Example: Save Job Feature

```text
features/save-job/
├── ui/
│   └── SaveJobButton.svelte
│
├── model/
│   └── save-job.ts
│
└── index.ts
```

### Example: Job List Widget

```text
widgets/job-list/
├── ui/
│   └── JobList.svelte
│
├── model/
│   └── job-list-state.ts
│
└── index.ts
```

---

## 6. Component Ownership and Placement Rules

Component placement must be determined by responsibility, not appearance alone.

### Example 1: JobCard

Component: `JobCard.svelte`

Location:

`entities/job/ui/JobCard.svelte`

Reason:

It represents and displays the Job business entity.

### Example 2: SaveJobButton

Component: `SaveJobButton.svelte`

Location:

`features/save-job/ui/SaveJobButton.svelte`

Reason:

Saving a job is a user action with business behavior.

### Example 3: JobList

Component: `JobList.svelte`

Location:

`widgets/job-list/ui/JobList.svelte`

Reason:

It composes multiple job entities into a substantial application interface section.

### Example 4: JobSearchBar

Component: `JobSearchBar.svelte`

Location:

`features/search-jobs/ui/JobSearchBar.svelte`

Reason:

It provides the job search interaction.

### Example 5: DiscoverJobsPage

Component: `DiscoverJobsPage.svelte`

Location:

`pages/discover-jobs/ui/DiscoverJobsPage.svelte`

Reason:

It composes the complete Discover Jobs page.

### Example 6: Button

Component: `Button.svelte`

Location:

`shared/ui/button/Button.svelte`

Reason:

It is a generic UI primitive without domain-specific behavior.

### General Rule

Ask the following questions before creating a component:

1. Is it a generic UI primitive? Use `shared`.
2. Does it represent a business entity? Use `entities`.
3. Does it implement a specific user action? Use `features`.
4. Does it compose a substantial UI section? Use `widgets`.
5. Does it compose an entire page? Use `pages`.
6. Does it initialize or configure the application? Use `app`.

Choose the layer based on its actual responsibility.

---

## 7. FSD Dependency Rules

The architecture must follow this dependency direction:

```text
app
 ↓
pages
 ↓
widgets
 ↓
features
 ↓
entities
 ↓
shared
```

A layer may import from layers below it, but must not import from layers above it.

### Allowed Dependencies

| Source Layer | Allowed Dependencies                       |
| ------------ | ------------------------------------------ |
| app          | pages, widgets, features, entities, shared |
| pages        | widgets, features, entities, shared        |
| widgets      | features, entities, shared                 |
| features     | entities, shared                           |
| entities     | shared                                     |
| shared       | No FSD business layers                     |

### Forbidden Dependencies

- Shared importing entities.
- Shared importing features.
- Entities importing features.
- Entities importing widgets.
- Features importing widgets.
- Features importing pages.
- Widgets importing pages.
- Widgets importing other widgets.
- Pages importing other pages.

Avoid circular dependencies.

**Important:** This project uses an adapted FSD architecture. SvelteKit route files are framework entry points and should only import the corresponding page through its public API.

---

## 8. Public API and Imports

Each slice must expose its external interface through an `index.ts` file.

Other slices must import from the public API instead of reaching into internal implementation files.

Example:

```typescript
// entities/job/index.ts

export { default as JobCard } from './ui/JobCard.svelte';
export { default as JobMetadata } from './ui/JobMetadata.svelte';

export type { Job, JobStatus } from './model/types';
```

Usage:

```typescript
import { JobCard, JobMetadata } from '$lib/entities/job';
```

Avoid:

```typescript
import JobCard from '$lib/entities/job/ui/JobCard.svelte';
```

Internal modules within the same slice may use relative imports.

Do not export internal implementation details that other slices do not need.

---

## 9. Svelte 5 Component Conventions

The application uses Svelte 5 and TypeScript.

### 9.1 Props

Use `$props()` for component properties.

Example:

```svelte
<script lang="ts">
	interface Props {
		title: string;
		company: string;
		location?: string;
	}

	let { title, company, location }: Props = $props();
</script>
```

### 9.2 Events

Prefer callback props and Svelte 5 conventions.

Example:

```svelte
<script lang="ts">
	interface Props {
		onSave?: () => void;
	}

	let { onSave }: Props = $props();
</script>

<button onclick={onSave}> Save Job </button>
```

### 9.3 Local State

Use Svelte 5 runes when local reactive state is required.

Example:

```svelte
<script lang="ts">
	let isOpen = $state(false);
</script>
```

### 9.4 Derived State

Use `$derived()` for values calculated from reactive state.

Do not duplicate derived values in separate state variables without a clear reason.

### 9.5 Component Responsibilities

Svelte components should focus on UI rendering and local interaction.

Move reusable business logic into appropriate model or lib segments.

---

## 10. Component Inventory

The following is the planned component inventory.

It does not mean all components must be implemented immediately.

### Shared UI

- Button
- Input
- Textarea
- Select
- Checkbox
- RadioGroup
- Badge
- Card
- Dialog
- DropdownMenu
- Tabs
- Tooltip
- Skeleton
- Spinner
- EmptyState
- ErrorState
- Avatar
- Separator
- Progress

### Entities

Job:

- JobCard
- JobMetadata
- JobMatchScore
- JobSourceBadge

CV:

- CVFileCard
- CVProfileSummary
- CVSkills
- CVExperience
- CVEducation
- CVProjects

Application:

- ApplicationStatusBadge
- ApplicationDate

Company:

- CompanyLogo
- CompanyInformation

### Features

- JobSearchBar
- JobFilters
- SaveJobButton
- RemoveSavedJobButton
- ApplyButton
- CVUploader
- UpdateCVButton
- ApplicationStatusSelect
- TrackApplicationAction

### Widgets

- AppSidebar
- AppHeader
- JobList
- JobDetailPanel
- DashboardOverview
- RecommendationList
- SavedJobList
- ApplicationList
- ApplicationOverview
- CVOverview

### Pages

- DashboardPage
- DiscoverJobsPage
- RecommendationsPage
- MyCVPage
- SavedJobsPage
- ApplicationsPage

The inventory may be adjusted when implementation reveals better component boundaries.

---

## 11. State and Business Logic Ownership

State must be placed according to its scope.

### Local Component State

Use local state for:

- Dropdown visibility.
- Modal visibility.
- Temporary input values.
- Selected tabs.
- Component-specific interaction states.

### Feature State

Use feature model state for:

- Job search interactions.
- Job filtering.
- Saving jobs.
- CV upload workflows.
- Application status updates.

### Entity State

Use entity model logic for:

- Job representation.
- CV data structures.
- Application data structures.
- Entity validation and transformation.

### Widget State

Use widget model state for UI coordination across components within the widget.

### Application State

Use app-level state only for genuinely global concerns.

### Persistence

Persistent data must follow the persistence strategy defined in `ARCHITECTURE.md` and `DATA_MODEL.md`.

Do not treat Svelte component state as a replacement for persistent application storage.

---

## 12. Testing Requirements

Component and feature tests should follow the architecture.

Examples:

- Shared UI: interaction and accessibility tests.
- Entities: rendering and data presentation tests.
- Features: user action and business behavior tests.
- Widgets: composition and interaction tests.
- Pages: page integration tests.

Avoid testing implementation details when observable behavior can be tested instead.

Follow `TESTING.md` for the complete testing strategy.

---

## 13. Implementation Workflow for Claude Code

Before implementing a component:

1. Read this document.
2. Read `ARCHITECTURE.md`.
3. Read `DESIGN.md`.
4. Read `DATA_MODEL.md` when working with domain data.
5. Identify the component's responsibility.
6. Determine the correct FSD layer and slice.
7. Check whether an existing component can be reused.
8. Define the component API.
9. Implement the component.
10. Validate imports, styling, and behavior.
11. Add or update tests when appropriate.

Before creating a new slice:

- Confirm that the slice represents a meaningful responsibility.
- Confirm that an existing slice cannot reasonably own the functionality.
- Define its public API.
- Check FSD dependency restrictions.
- Avoid unnecessary abstractions.

Do not create all planned slices and segments in advance.

Implement them incrementally based on actual application requirements.

---

## 14. Rules for Claude Code

The following rules are mandatory:

1. Follow Feature-Sliced Design architecture.
2. Respect FSD layer dependency restrictions.
3. Organize code by business responsibility, not only UI type.
4. Keep shared components generic.
5. Keep entity components focused on domain representation.
6. Keep feature components focused on user actions.
7. Keep widgets focused on substantial UI composition.
8. Keep pages focused on page-level composition.
9. Use public APIs for cross-slice imports.
10. Use Svelte 5 conventions and TypeScript.
11. Do not create unnecessary components or slices.
12. Do not introduce cross-layer dependencies.
13. Do not duplicate existing business logic.
14. Follow `DESIGN.md` for visual implementation.
15. Follow `ARCHITECTURE.md` for application-level architecture.
16. Update documentation when architectural decisions change.

If a requested implementation conflicts with these rules, identify the conflict and propose a solution before introducing architectural violations.

---

## 15. Final Architecture Principles

The objective is to build a maintainable application with clear module boundaries.

Prioritize:

- Clear ownership.
- Low coupling.
- High cohesion.
- Explicit public APIs.
- Predictable dependencies.
- Reusable components where justified.
- Minimal abstraction.
- Incremental implementation.

Do not optimize for the number of components or folders.

Optimize for maintainability, readability, and clear business responsibilities.
