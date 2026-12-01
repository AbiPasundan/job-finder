# DEVELOPMENT_GUIDELINES.md

# Job Finder — Development Guidelines

## 1. Purpose

This document defines the mandatory development standards, coding conventions, architectural rules, and implementation practices for the Job Finder application.

It serves as the primary development reference for Claude Code and any developer contributing to the project.

The objectives are to:

- Maintain consistent code quality.
- Enforce Feature-Sliced Design architecture.
- Ensure maintainable and scalable code.
- Prevent unnecessary complexity and overengineering.
- Maintain type safety.
- Separate UI, business logic, and data access.
- Ensure reliable application behavior.
- Make the application easy to test and extend.

Claude Code MUST follow these guidelines when creating, modifying, refactoring, or reviewing code.

---

## 2. Technology Stack

Use the technologies defined in `TECH_STACK.md`.

Current project decisions:

| Technology            | Responsibility                                                  |
| --------------------- | --------------------------------------------------------------- |
| SvelteKit             | Application framework and routing                               |
| Svelte 5              | UI framework                                                    |
| TypeScript            | Type safety                                                     |
| Tailwind CSS          | Styling                                                         |
| Feature-Sliced Design | Application architecture                                        |
| LocalStorage          | Client-side persistence, according to the approved architecture |

Do not introduce additional frameworks, libraries, or infrastructure without a clear requirement.

If a dependency is necessary, explain its purpose and evaluate whether existing tools can solve the problem first.

Never replace an approved technology without explicit approval.

---

## 3. General Development Principles

### 3.1 Keep It Simple

Prefer straightforward solutions over unnecessarily complex abstractions.

- Do not overengineer simple functionality.
- Avoid premature optimization.
- Avoid unnecessary design patterns.
- Do not create abstractions without a real use case.
- Prefer readable code over clever code.

### 3.2 Single Responsibility

Every module, function, and component should have a clearly defined responsibility.

Avoid combining unrelated operations in one module.

### 3.3 Separation of Concerns

Maintain clear boundaries between:

- UI presentation.
- Business logic.
- Data models.
- Persistence.
- External data collection.
- Application state.

Do not place complex business logic inside Svelte components.

### 3.4 Reusability

Reuse existing implementations when appropriate.

However:

- Do not create generic abstractions prematurely.
- Do not extract every small UI element into a separate component.
- Do not sacrifice clarity for artificial reusability.

### 3.5 Explicit Behavior

Code should be predictable and easy to understand.

Avoid hidden side effects, implicit dependencies, and unnecessary global state.

---

## 4. Feature-Sliced Design Rules

The application MUST follow the adapted Feature-Sliced Design architecture defined in `COMPONENTS.md` and `ARCHITECTURE.md`.

### 4.1 Layer Structure

The project uses these FSD layers:

1. App
2. Pages
3. Widgets
4. Features
5. Entities
6. Shared

### 4.2 Dependency Direction

Allowed dependency direction:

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

Rules:

- Higher layers may import lower layers.
- Lower layers must not import higher layers.
- Shared must remain independent of business-specific layers.
- Avoid circular dependencies.
- Widgets must not depend on other widgets.
- Features must not depend on widgets or pages.
- Entities must not depend on features, widgets, or pages.

### 4.3 Slice Organization

Each slice should contain only the segments it actually needs.

Available segment conventions:

| Segment | Responsibility                           |
| ------- | ---------------------------------------- |
| ui      | UI components                            |
| model   | State, business models, and domain logic |
| api     | Data access and external communication   |
| lib     | Internal helper functions                |
| config  | Slice-specific configuration             |

Do not create empty directories or unnecessary segments.

### 4.4 Public API

Each slice must expose its external interface through `index.ts`.

Example:

```typescript
// entities/job/index.ts

export { default as JobCard } from './ui/JobCard.svelte';
export type { Job } from './model/types';
```

Cross-slice imports must use the public API.

Avoid importing internal files directly from another slice.

Internal imports within the same slice may use relative paths.

### 4.5 SvelteKit Integration

SvelteKit routing remains under `src/routes/`.

Route files should act as framework entry points and delegate page composition to the corresponding FSD page slices.

Example:

```svelte
<!-- src/routes/discover-jobs/+page.svelte -->

<script lang="ts">
	import { DiscoverJobsPage } from '$lib/pages/discover-jobs';
</script>

<DiscoverJobsPage />
```

Do not duplicate page implementation inside route files.

Follow SvelteKit conventions for layouts, loading, error handling, and route-specific behavior.

---

## 5. TypeScript Guidelines

TypeScript must be used consistently throughout the application.

### 5.1 Strict Type Safety

- Keep TypeScript strict mode enabled.
- Avoid `any`.
- Prefer `unknown` when the data type is not known.
- Use explicit types for public interfaces.
- Define reusable domain types in their appropriate entity slices.
- Avoid unnecessary type assertions.

### 5.2 Type Definitions

Use interfaces for object contracts when appropriate.

Example:

```typescript
export interface Job {
	id: string;
	title: string;
	company: string;
	location?: string;
	salary?: SalaryRange;
	employmentType?: EmploymentType;
	source: JobSource;
	description?: string;
	externalUrl: string;
	createdAt: string;
}

export interface SalaryRange {
	min?: number;
	max?: number;
	currency?: string;
}

export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship' | 'freelance';

export type JobSource =
	| 'linkedin'
	| 'glints'
	| 'indeed'
	| 'remoteok'
	| 'weworkremotely'
	| 'wellfound'
	| 'jobicy'
	| 'arbeitnow'
	| 'remotive'
	| 'himalayas'
	| 'greenhouse'
	| 'lever'
	| 'ashby';
```

The example above is illustrative. The actual canonical data contract must follow `DATA_MODEL.md`.

### 5.3 Avoid Duplicate Types

- Define canonical domain types once.
- Import types from their owning entity.
- Do not recreate equivalent types in multiple features.
- Keep API response types separate from normalized domain types when necessary.

### 5.4 Null and Undefined

Handle optional data explicitly.

Do not assume external job listings contain every field.

Use optional properties and appropriate null checks.

---

## 6. Svelte 5 Guidelines

Use Svelte 5 conventions.

### 6.1 Props

Use `$props()`.

```svelte
<script lang="ts">
	interface Props {
		title: string;
		description?: string;
	}

	let { title, description }: Props = $props();
</script>
```

### 6.2 Reactive State

Use `$state()` for local reactive state.

```svelte
<script lang="ts">
	let isOpen = $state(false);
</script>
```

### 6.3 Derived State

Use `$derived()` or `$derived.by()` for calculated reactive values.

```svelte
<script lang="ts">
	let jobs = $state<Job[]>([]);

	let jobCount = $derived(jobs.length);
</script>
```

Do not duplicate derived values in separate state variables without justification.

### 6.4 Effects

Use `$effect()` only for synchronization with external systems or imperative side effects.

Do not use effects as the default mechanism for derived state or ordinary application logic.

### 6.5 Events

Use Svelte 5 event attributes such as:

- `onclick`
- `onchange`
- `onsubmit`
- `oninput`

Prefer typed callback props when components need to communicate with their parent.

Avoid legacy event dispatcher patterns for new components unless compatibility requires them.

### 6.6 Component Composition

Prefer composition over large components with many conditional branches.

Keep components focused and readable.

---

## 7. Tailwind CSS Guidelines

Use Tailwind CSS for styling.

### 7.1 Styling Rules

- Follow `DESIGN.md`.
- Reuse existing design tokens.
- Maintain consistent spacing and typography.
- Avoid arbitrary values when existing tokens are available.
- Avoid excessive custom CSS.
- Avoid inline styles unless dynamically necessary.

### 7.2 Design Tokens

Use semantic tokens for:

- Colors.
- Backgrounds.
- Borders.
- Typography.
- Spacing.
- Radius.
- Shadows.

Do not repeatedly hardcode visual values throughout the application.

### 7.3 Responsive Design

Use responsive utilities consistently.

The application must support:

- Desktop.
- Tablet.
- Mobile.

Desktop is the primary reference, but smaller screens must remain functional.

### 7.4 Conditional Classes

Keep conditional styling readable.

Extract complex class composition when it improves maintainability.

Do not introduce a class utility dependency unless necessary and approved.

---

## 8. Naming Conventions

Use consistent naming throughout the project.

| Element           | Convention       | Example             |
| ----------------- | ---------------- | ------------------- |
| Svelte components | PascalCase       | JobCard.svelte      |
| TypeScript files  | kebab-case       | job-matcher.ts      |
| Functions         | camelCase        | calculateMatchScore |
| Variables         | camelCase        | selectedJob         |
| Types             | PascalCase       | Job                 |
| Interfaces        | PascalCase       | JobFilter           |
| Constants         | UPPER_SNAKE_CASE | MAX_FILE_SIZE       |
| FSD slices        | kebab-case       | search-jobs         |
| FSD segments      | lowercase        | model               |

Use descriptive names.

Avoid unclear abbreviations.

Prefer:

- `calculateMatchScore`
- `normalizeJobData`
- `validateCVFile`

Avoid:

- `calc`
- `processData`
- `handleStuff`

---

## 9. Business Logic Guidelines

Business logic must be separated from UI components.

### 9.1 Business Logic Placement

Place business logic according to ownership:

- Entity-specific logic → `entities`.
- User actions and workflows → `features`.
- Page-specific composition and coordination → `pages`.
- Shared generic utilities → `shared`.

### 9.2 Pure Functions

Prefer pure functions for calculations and transformations.

Example:

```typescript
export function normalizeJobTitle(title: string): string {
	return title.trim().toLowerCase();
}
```

Pure functions are easier to test and maintain.

### 9.3 Job Matching

Job matching must follow `MATCHING_RULES.md`.

Requirements:

- Use deterministic calculations.
- Keep scoring logic independent from UI.
- Handle missing job data.
- Handle missing CV information.
- Keep scoring weights centralized.
- Provide understandable matching results.

Do not introduce AI-based matching unless the product requirements change.

### 9.4 Job Collection

Job collection must follow `COLLECTION_STRATEGY.md`.

Requirements:

- Normalize data from different sources.
- Detect duplicate listings.
- Validate collected data.
- Handle unavailable sources.
- Respect external websites' terms and access restrictions.
- Do not bypass authentication, CAPTCHA, or anti-bot protections.
- Prefer official APIs, feeds, or permitted data access methods.

Do not place scraping or collection logic inside UI components.

---

## 10. Data Management and Persistence

Follow `DATA_MODEL.md` and `ARCHITECTURE.md`.

### 10.1 Data Ownership

Keep data structures consistent across the application.

Avoid maintaining multiple conflicting versions of the same entity.

### 10.2 LocalStorage

Use LocalStorage only according to the approved persistence architecture.

Requirements:

- Centralize persistence operations.
- Handle unavailable browser storage.
- Handle malformed stored data.
- Validate data when reading persisted records.
- Handle storage quota errors.
- Version persisted data when schema migration becomes necessary.

Do not access browser-only APIs during server-side rendering.

Use browser checks or SvelteKit's appropriate browser environment utilities.

### 10.3 File Storage

Do not store large uploaded file contents directly in LocalStorage unless explicitly approved.

Evaluate the appropriate browser storage mechanism according to the architecture and CV persistence requirements.

### 10.4 Data Validation

Validate external data and user-provided files at application boundaries.

Do not assume external information is valid simply because it has been typed in TypeScript.

---

## 11. Error Handling

Errors must be handled explicitly and consistently.

### 11.1 Error Categories

Consider:

- Validation errors.
- File parsing errors.
- Storage errors.
- External source errors.
- Network errors.
- Missing data.
- Unexpected application errors.

### 11.2 Error Handling Rules

- Avoid silently swallowing errors.
- Provide useful error messages.
- Preserve application stability.
- Log technical details appropriately.
- Do not expose sensitive implementation details to users.
- Provide recovery actions when possible.

### 11.3 User Feedback

Provide clear feedback for:

- Successful operations.
- Failed operations.
- Loading operations.
- Empty results.
- Invalid input.

Follow `ERROR_HANDLING.md` for detailed behavior.

---

## 12. Performance Guidelines

Prioritize practical performance improvements.

### 12.1 Rendering

- Avoid unnecessary reactive updates.
- Avoid expensive calculations inside frequently rendered components.
- Use derived state appropriately.
- Keep component responsibilities focused.

### 12.2 Large Collections

For large job collections:

- Use pagination or incremental loading.
- Avoid rendering unnecessarily large lists.
- Consider list virtualization only when justified by actual performance measurements.

### 12.3 Data Processing

- Avoid repeatedly parsing the same CV.
- Cache expensive computations when appropriate.
- Normalize collected job data once at the data boundary.
- Avoid unnecessary data duplication.

### 12.4 Bundle Size

- Avoid unnecessary dependencies.
- Use dynamic imports for genuinely heavy modules when appropriate.
- Keep client-side code focused.

Do not optimize prematurely without evidence.

---

## 13. Accessibility Guidelines

Follow accessibility best practices and target WCAG 2.2 AA where applicable.

Requirements:

- Use semantic HTML.
- Ensure keyboard navigation.
- Provide visible focus states.
- Associate form labels with inputs.
- Use accessible dialog behavior.
- Provide alternative text for meaningful images.
- Ensure sufficient contrast.
- Do not communicate information through color alone.
- Respect reduced-motion preferences.

Accessibility must be considered during implementation, not added only at the end.

---

## 14. Testing Guidelines

Follow `TESTING.md`.

Testing should cover:

### Unit Tests

- Utility functions.
- Job normalization.
- Job matching calculations.
- Data validation.
- Filtering and sorting.
- Persistence logic.

### Component Tests

- Component rendering.
- User interactions.
- Props behavior.
- Loading states.
- Empty states.
- Error states.

### Integration Tests

- CV upload and parsing workflow.
- Job collection and normalization.
- Job matching workflow.
- Saving and removing jobs.
- Application tracking.
- Data persistence.

### General Rules

- Test observable behavior.
- Avoid testing implementation details unnecessarily.
- Include edge cases.
- Ensure critical business logic has reliable test coverage.

---

## 15. Security and Privacy

Although Job Finder is designed primarily as a client-side application, security and privacy must still be considered.

Requirements:

- Never hardcode secrets or API keys.
- Never commit `.env` files containing secrets.
- Validate uploaded files.
- Sanitize untrusted content before rendering HTML.
- Avoid unsafe HTML injection.
- Do not execute untrusted job descriptions as HTML.
- Do not expose sensitive user CV information unnecessarily.
- Do not collect personal data beyond product requirements.

External job descriptions and collected content must be treated as untrusted input.

---

## 16. Git and Version Control

Use Git throughout development.

### 16.1 Commit Conventions

Use conventional commit prefixes.

Examples:

```text
feat: add job search functionality
feat: implement CV upload
fix: correct job matching calculation
refactor: extract job normalization logic
test: add job matcher unit tests
docs: update architecture guidelines
style: improve job card spacing
chore: configure development tooling
```

### 16.2 Commit Practices

- Commit logically grouped changes.
- Avoid mixing unrelated features.
- Do not commit broken intermediate work as completed milestones.
- Review changes before committing.
- Never overwrite existing user work without authorization.

### 16.3 Branching

Use branches for independent features when appropriate.

Do not create unnecessary branch complexity for a small personal project.

---

## 17. Dependency Management

Before installing a dependency:

1. Check whether the project already has an equivalent dependency.
2. Check whether native browser or framework functionality is sufficient.
3. Evaluate maintenance and compatibility.
4. Consider bundle size.
5. Explain why the dependency is needed.

Do not install packages simply because they are popular.

Do not change major dependency versions without justification.

---

## 18. Documentation Requirements

Keep project documentation synchronized with implementation.

Relevant documents:

- `PRD.md`
- `ARCHITECTURE.md`
- `TECH_STACK.md`
- `DATA_MODEL.md`
- `COLLECTION_STRATEGY.md`
- `MATCHING_RULES.md`
- `JOB_FINDER_APP_FLOW.md`
- `DESIGN.md`
- `COMPONENTS.md`
- `IMPLEMENTATION_PLAN.md`
- `TASK.md`
- `TESTING.md`
- `ERROR_HANDLING.md`
- `DEVELOPMENT_GUIDELINES.md`

When a significant architectural or technical decision changes:

1. Identify affected documents.
2. Explain the reason for the change.
3. Update the relevant documentation.
4. Ensure the implementation follows the updated decision.

Do not silently change established architecture.

---

## 19. Claude Code Development Workflow

Claude Code must follow this workflow for every implementation task.

### Step 1 — Understand

Before writing code:

- Read `CLAUDE.md`.
- Read the relevant project documentation.
- Understand the task requirements.
- Inspect existing code.
- Identify affected FSD slices.
- Identify existing reusable implementations.

Do not assume the codebase structure without inspecting it.

### Step 2 — Plan

Before making significant changes:

- Identify required files.
- Identify architectural dependencies.
- Define the implementation approach.
- Identify potential edge cases.
- Determine required tests.

For small changes, a brief plan is sufficient.

For complex changes, present a structured implementation plan before proceeding.

### Step 3 — Implement

- Follow FSD architecture.
- Follow TypeScript and Svelte 5 conventions.
- Follow `DESIGN.md`.
- Reuse existing components.
- Keep changes focused.
- Avoid unrelated modifications.

### Step 4 — Validate

After implementation:

- Run TypeScript checks.
- Run linting.
- Run relevant tests.
- Run the production build when appropriate.
- Inspect affected functionality.
- Fix issues introduced by the changes.

Do not claim a task is complete when validation has failed.

### Step 5 — Report

After completing a task, provide:

- Summary of implemented functionality.
- Important files created or modified.
- Architectural decisions.
- Tests and checks performed.
- Known limitations.
- Remaining tasks.

### Step 6 — Update Task Tracking

Update `TASK.md` according to the actual implementation status.

Do not mark incomplete functionality as complete.

---

## 20. Anti-Patterns to Avoid

Claude Code must avoid the following:

### Architecture

- Putting all components in one global `components/` folder.
- Ignoring FSD layer dependencies.
- Importing internal files across slices.
- Creating circular dependencies.
- Putting business logic in shared UI components.

### Code Quality

- Using `any` unnecessarily.
- Writing excessively large components.
- Duplicating logic.
- Creating unnecessary abstractions.
- Using unexplained magic values.
- Adding unnecessary dependencies.
- Ignoring error handling.

### Svelte

- Using legacy Svelte patterns for new code without justification.
- Using `$effect` for ordinary derived state.
- Accessing browser-only APIs during SSR.
- Putting unrelated logic inside component scripts.

### Product Scope

- Implementing features that are not defined in the PRD.
- Changing approved UI/UX independently.
- Introducing AI matching without approval.
- Introducing unnecessary backend infrastructure.
- Assuming external job sources provide unrestricted access.

---

## 21. Definition of Done

A task is considered complete only when applicable requirements are satisfied.

### Code

- [ ] Implementation follows the approved architecture.
- [ ] Components are placed in the correct FSD layer.
- [ ] TypeScript types are correct.
- [ ] No unnecessary duplicated logic exists.
- [ ] Error handling is implemented.

### UI

- [ ] UI follows `DESIGN.md`.
- [ ] Responsive behavior is considered.
- [ ] Interactive states are implemented.
- [ ] Accessibility is considered.

### Validation

- [ ] TypeScript checks pass.
- [ ] Linting passes.
- [ ] Relevant tests pass.
- [ ] Production build passes when applicable.

### Documentation

- [ ] Relevant documentation is updated.
- [ ] `TASK.md` reflects actual progress.

Only mark the task complete after the applicable checks have passed.

---

## 22. Final Development Rules

These guidelines are mandatory for Claude Code.

When implementing Job Finder:

1. Follow existing project decisions before proposing new ones.
2. Prioritize maintainability over unnecessary complexity.
3. Follow Feature-Sliced Design consistently.
4. Keep UI, business logic, and data access separated.
5. Use Svelte 5 and TypeScript conventions.
6. Follow the approved Stitch/Figma design.
7. Validate code before reporting completion.
8. Update documentation when decisions change.
9. Implement incrementally according to `IMPLEMENTATION_PLAN.md` and `TASK.md`.
10. Ask for clarification when an important requirement is ambiguous.

**The goal is not to write the most code. The goal is to build the simplest maintainable implementation that satisfies the product requirements.**
