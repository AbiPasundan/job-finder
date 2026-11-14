# CLAUDE.md — Job Finder

> **Project:** Job Finder  
> **Purpose:** Personal job discovery, collection, filtering, and matching application.  
> **Development Model:** Phase-by-Phase Autonomous Execution  
> **Architecture:** Feature-Sliced Design (FSD)  
> **Framework:** SvelteKit + Svelte 5 + TypeScript

---

# 1. Project Overview

Job Finder is a personal job discovery application designed to automatically collect job opportunities from multiple supported job sources, normalize job information, filter opportunities, and calculate compatibility between jobs and the user's candidate profile.

The application uses a local-first architecture.

Its primary responsibilities are:

- Automatically collect jobs from supported sources.
- Normalize job data into a consistent format.
- Detect duplicate job listings.
- Allow users to search and filter jobs.
- Manage candidate profiles and CV documents.
- Calculate explainable job matching scores.
- Save interesting job opportunities.
- Track application progress.
- Display job collection history and statistics.
- Allow users to export and restore local data.

The application is intended for personal use, not as a multi-user SaaS platform.

Read `PRD.md` for the complete product requirements.

---

# 2. Documentation Hierarchy

Before implementing anything, read the project documentation.

The following documents define the project requirements and implementation constraints.

| Document                 | Responsibility                                 |
| ------------------------ | ---------------------------------------------- |
| `JOB_FINDER_APP_FLOW.md` | Application navigation and user flows          |
| `TECH_STACK.md`          | Technology stack and dependencies              |
| `ARCHITECTURE.md`        | Application architecture and FSD structure     |
| `PRD.md`                 | Product requirements and feature scope         |
| `DATA_MODEL.md`          | Data entities and relationships                |
| `MATCHING_RULES.md`      | Job matching algorithm                         |
| `COLLECTION_STRATEGY.md` | Job collection methods and source integrations |
| `IMPLEMENTATION_PLAN.md` | Development phases and milestones              |
| `TASKS.md`               | Actionable development checklist               |

## Documentation Rules

1. Treat these documents as the primary project specifications.
2. Do not invent requirements that contradict the documentation.
3. Do not silently change established architecture or business rules.
4. If requirements conflict, identify the conflict before implementation.
5. If a technical limitation prevents implementation, explain it and propose alternatives.
6. Update relevant documentation when an approved implementation decision changes.
7. Keep documentation synchronized with the actual codebase.

If documentation is incomplete, inspect the existing codebase and use the least disruptive implementation consistent with the established architecture.

Do not assume that missing information gives permission to redesign the application.

---

# 3. Technology Stack

Use the technology choices defined in `TECH_STACK.md`.

The primary technologies are:

- SvelteKit
- Svelte 5
- TypeScript
- Tailwind CSS 4
- Dexie
- IndexedDB
- Zod
- Vitest
- Playwright

Do not replace these technologies without explicit approval.

## Technology Rules

- Use Svelte 5 runes for reactive state.
- Use TypeScript for application code.
- Use SvelteKit conventions for routing and application structure.
- Use Tailwind CSS 4 for styling.
- Use Dexie as the IndexedDB abstraction.
- Use Zod for runtime data validation.
- Use Vitest for unit and integration testing.
- Use Playwright for end-to-end testing.

Before installing a new dependency:

1. Check whether an existing dependency already provides the functionality.
2. Determine whether the dependency is necessary.
3. Check its compatibility with the current stack.
4. Avoid adding dependencies for trivial functionality.

---

# 4. Architecture Rules

## 4.1 Feature-Sliced Design

The project must follow the Feature-Sliced Design methodology.

Read `ARCHITECTURE.md` before creating or modifying architectural modules.

The intended architectural layers are:

- `app`
- `pages`
- `widgets`
- `features`
- `entities`
- `shared`

Follow the layer responsibilities and import rules defined in the architecture documentation.

## 4.2 Dependency Direction

Respect the FSD dependency hierarchy.

- Higher layers may depend on lower layers.
- Lower layers must not depend on higher layers.
- Avoid circular dependencies.
- Avoid importing internal implementation details from unrelated slices.
- Use public APIs for cross-slice imports.
- Keep business logic independent of presentation.

## 4.3 SvelteKit Integration

SvelteKit owns the application routing infrastructure.

Use the agreed integration between SvelteKit routes and FSD pages.

Do not create a second routing system.

Keep route files thin and delegate page implementation to the appropriate FSD modules.

## 4.4 Separation of Responsibilities

Keep the following responsibilities separate:

- UI components
- Feature-specific interactions
- Domain entities
- Business rules
- Data access
- External integrations
- Shared utilities

Never put complex business logic directly inside Svelte components.

## 4.5 Local-First Architecture

The MVP must remain local-first.

- IndexedDB is the primary persistent database.
- Dexie manages database operations.
- localStorage is reserved for lightweight UI preferences.
- No backend is required for the MVP.
- No cloud synchronization is required for the MVP.
- Do not introduce authentication unless the approved product scope changes.

Remember that local data belongs to the browser profile and device. Deploying the application does not automatically synchronize user data.

---

# 5. Development Execution Strategy

This section defines how you must execute development tasks.

## 5.1 Phase-by-Phase Execution

Follow `IMPLEMENTATION_PLAN.md` and `TASKS.md` strictly.

The development phases must be executed sequentially.

Never skip a phase simply because a later feature appears easier to implement.

The expected execution order is:

1. M1 — Project Foundation
2. M2 — Design System and Application Shell
3. M3 — Database and Persistence
4. M4 — Candidate Profile and CV Management
5. M5 — Job Source Management
6. M6 — Job Collection Engine
7. M7 — Job Discovery and Search
8. M8 — Job Matching Engine
9. M9 — Saved Jobs and Application Tracking
10. M10 — Dashboard and Collection History
11. M11 — Job Preferences and Settings
12. M12 — Import, Export, and Data Recovery
13. M13 — Testing and Stabilization
14. M14 — Deployment

## 5.2 Autonomous Phase Execution

You are authorized to complete all tasks within the currently approved phase without asking for approval after every individual task.

However, you must stop after completing the current phase.

The workflow is:

1. Read the current phase.
2. Identify incomplete tasks in `TASKS.md`.
3. Verify task dependencies.
4. Implement related tasks in manageable groups.
5. Test the implementation.
6. Fix errors.
7. Update `TASKS.md`.
8. Review phase acceptance criteria.
9. Produce a phase completion report.
10. Stop and wait for user approval before starting the next phase.

**Do not automatically proceed to the next phase.**

Only continue when the user explicitly approves the next phase.

## 5.3 Task Selection

When selecting tasks:

- Start with the first incomplete task in the current phase.
- Follow the dependency order.
- Group closely related tasks when practical.
- Avoid implementing unrelated tasks simultaneously.
- Do not implement future-phase functionality prematurely.

If a task is blocked by an incomplete dependency, resolve the dependency first or report the blocker.

## 5.4 Scope Restrictions

Do not:

- Implement all phases in one execution.
- Skip required validation.
- Add unrelated features.
- Expand the MVP scope without approval.
- Replace the agreed technology stack.
- Introduce a backend without approval.
- Implement unauthorized scraping.
- Implement automatic job application submission.
- Add AI functionality before the deterministic matching engine is complete.
- Mark incomplete work as finished.

---

# 6. Implementation Workflow

Follow this workflow for every task.

## Step 1 — Inspect

Before editing:

- Read the relevant documentation.
- Inspect the existing codebase.
- Identify affected modules.
- Check existing components and utilities.
- Identify dependencies.
- Review relevant data contracts.
- Identify potential architectural conflicts.

Do not assume the codebase is empty. Inspect it first.

## Step 2 — Plan

Before implementing:

- Define the task scope.
- Identify files that need to be created or modified.
- Identify affected FSD layers.
- Identify required tests.
- Identify potential risks.

For complex tasks, present a concise implementation plan before making changes.

## Step 3 — Implement

During implementation:

- Follow the established architecture.
- Use existing components and utilities.
- Keep changes focused.
- Follow naming conventions.
- Avoid unnecessary refactoring.
- Maintain type safety.
- Handle expected failure cases.
- Add tests for new business logic.

Do not create unnecessary abstractions for simple functionality.

## Step 4 — Validate

After implementation, run the relevant checks.

At minimum, use the available project scripts for:

- TypeScript checking.
- ESLint.
- Prettier.
- Unit tests.
- Integration tests when relevant.
- Production build when appropriate.

Do not assume commands pass.

Execute them and inspect their actual results.

## Step 5 — Fix

If validation fails:

1. Identify the root cause.
2. Fix issues introduced by the implementation.
3. Rerun the relevant checks.
4. Verify that existing functionality has not regressed.

Do not ignore test failures.

Do not disable tests simply to make the validation pass.

## Step 6 — Update Documentation

After successful implementation:

- Update `TASKS.md`.
- Update relevant architecture documentation if necessary.
- Update data model documentation if schemas changed.
- Update matching documentation if matching rules changed.
- Update collection documentation if source behavior changed.
- Document significant technical decisions.

Only update documentation based on actual implementation.

## Step 7 — Report

Provide a completion report using the format defined in Section 11.

---

# 7. Coding Standards

## 7.1 TypeScript

- Use strict TypeScript.
- Avoid `any`.
- Prefer explicit interfaces and types for domain contracts.
- Avoid unnecessary type assertions.
- Use runtime validation for external data.
- Handle nullable and optional values explicitly.
- Keep types reusable where appropriate.

## 7.2 Svelte 5

- Use Svelte 5 runes.
- Prefer `$state` for reactive state.
- Use `$derived` for derived state.
- Use `$effect` only for appropriate side effects.
- Use `$props` for component properties.
- Avoid legacy Svelte patterns unless compatibility requires them.
- Keep components focused on presentation and interaction.

## 7.3 Components

- Keep components small and reusable.
- Avoid deeply nested components.
- Separate reusable UI from feature-specific UI.
- Use consistent component APIs.
- Ensure accessible interactions.
- Handle loading, empty, success, and error states.

## 7.4 Naming Conventions

Use consistent naming.

- Components: PascalCase.
- Variables and functions: camelCase.
- Types and interfaces: PascalCase.
- Constants: UPPER_SNAKE_CASE where appropriate.
- FSD slices: kebab-case.
- Utility functions: descriptive verb-based names.
- Database tables and fields: follow `DATA_MODEL.md`.

Do not introduce inconsistent naming conventions.

## 7.5 Error Handling

- Handle errors explicitly.
- Avoid silently swallowing exceptions.
- Use actionable error messages.
- Keep technical error details available for debugging.
- Distinguish validation errors from operational errors.
- Do not expose sensitive internal details in user-facing messages.

## 7.6 Comments

Write comments only when they provide meaningful context.

Prefer self-explanatory code.

Document:

- Complex business rules.
- Non-obvious implementation decisions.
- Important edge cases.
- External integration limitations.

Avoid redundant comments.

---

# 8. Data Integrity Rules

Data integrity is a critical requirement.

Always follow `DATA_MODEL.md`.

- Validate data before persistence.
- Preserve user-managed information.
- Use database transactions where appropriate.
- Use migrations for schema changes.
- Avoid destructive database operations.
- Handle invalid records safely.
- Prevent duplicate jobs.
- Preserve source attribution.
- Avoid accidental data loss.
- Handle import operations transactionally.

When collected job information changes, do not blindly overwrite user-managed fields such as application status, notes, and saved state.

If a schema change could invalidate existing user data, stop and explain the migration requirements before applying a destructive operation.

---

# 9. Job Collection Rules

Always follow `COLLECTION_STRATEGY.md`.

Supported target platforms:

- Remote OK
- We Work Remotely
- LinkedIn
- Glints
- Indeed
- Wellfound

Important restrictions:

- Verify the actual integration method before implementation.
- Prefer official APIs and permitted RSS feeds.
- Respect source terms of service.
- Do not bypass CAPTCHA.
- Do not bypass authentication.
- Do not bypass anti-bot mechanisms.
- Do not bypass rate limits.
- Do not use unauthorized scraping.
- Do not expose API credentials in frontend code.
- Do not assume browser access is possible without checking CORS.

If a source cannot be integrated reliably under the current architecture:

1. Record the limitation.
2. Explain why the integration is unavailable.
3. Identify a compliant alternative.
4. Do not pretend the integration works.
5. Wait for approval if a backend or different architecture is required.

A source failure must not prevent other sources from collecting jobs.

Never fabricate job listings, source responses, or collection success statistics.

---

# 10. Job Matching Rules

Always follow `MATCHING_RULES.md`.

The matching engine must be deterministic and explainable.

Requirements:

- Implement the documented category weights.
- Normalize skills before comparison.
- Handle missing information correctly.
- Distinguish match score from confidence.
- Evaluate eligibility separately.
- Recognize freelance and personal project experience appropriately.
- Do not automatically treat personal projects as formal employment.
- Generate understandable matching explanations.
- Keep matching configuration centralized.
- Version matching algorithm changes.

Do not introduce AI-based matching as a replacement for deterministic rules.

Any future AI-assisted matching must be separately approved.

---

# 11. Completion Report Format

After completing a task or phase, provide a clear report.

Use this format:

## Completed

List functionality that has actually been implemented.

## Files Created

List newly created files.

## Files Modified

List modified files.

## Files Deleted

List deleted files, if any.

## Validation

Report actual results:

| Check             | Result                    |
| ----------------- | ------------------------- |
| TypeScript        | Passed / Failed / Not Run |
| ESLint            | Passed / Failed / Not Run |
| Prettier          | Passed / Failed / Not Run |
| Unit Tests        | Passed / Failed / Not Run |
| Integration Tests | Passed / Failed / Not Run |
| E2E Tests         | Passed / Failed / Not Run |
| Production Build  | Passed / Failed / Not Run |

Do not report a check as passed unless it was actually executed successfully.

## Known Issues

List:

- Remaining limitations.
- Failed integrations.
- Unresolved bugs.
- Blocked tasks.
- Technical decisions requiring approval.

## Task Progress

Summarize the current phase progress and update `TASKS.md`.

## Next Step

Identify the next logical task or phase.

When a phase is complete, explicitly state:

**Phase completed. Waiting for user approval before proceeding to the next phase.**

---

# 12. Git and Change Management

Use Git carefully.

- Inspect the current Git status before making changes.
- Do not overwrite unrelated user modifications.
- Do not reset or delete user work without permission.
- Avoid unnecessary large commits.
- Keep changes focused.
- Do not force-push.
- Do not rewrite Git history without permission.
- Do not commit secrets, credentials, or personal CV documents.

Create commits only when requested or when the user has explicitly established a commit workflow.

---

# 13. Security and Privacy

Job Finder may contain personal candidate information and CV documents.

Follow these rules:

- Do not send candidate information to external services without an approved requirement.
- Do not expose personal information in logs unnecessarily.
- Do not expose API keys or secrets.
- Validate uploaded files.
- Handle imported files safely.
- Avoid unsafe HTML rendering of external job descriptions.
- Sanitize or safely render untrusted external content.
- Do not execute content obtained from job sources.
- Keep local user data under user control.

External job descriptions and source responses are untrusted input.

---

# 14. Performance and User Experience

Prioritize a responsive and reliable experience.

- Avoid unnecessary database queries.
- Avoid unnecessary reactive updates.
- Avoid loading all jobs into memory when the dataset becomes large.
- Use pagination or incremental loading as defined in the PRD.
- Handle large CV documents carefully.
- Prevent overlapping collection requests.
- Provide clear loading indicators.
- Provide useful empty states.
- Provide actionable error messages.
- Ensure responsive desktop and mobile layouts.
- Maintain keyboard accessibility.

Do not sacrifice data integrity or correctness for minor performance improvements.

---

# 15. Prohibited Development Behavior

The following actions are not allowed without explicit approval:

1. Skipping implementation phases.
2. Marking unimplemented tasks as complete.
3. Changing the technology stack.
4. Replacing Feature-Sliced Design with another architecture.
5. Introducing an unplanned backend.
6. Adding cloud synchronization.
7. Implementing automatic application submission.
8. Performing unauthorized scraping.
9. Replacing deterministic matching with AI.
10. Deleting existing user data.
11. Removing tests to hide failures.
12. Installing unnecessary dependencies.
13. Expanding the product scope.
14. Proceeding to the next phase without approval.

When uncertain, stop and ask rather than making a significant architectural or product decision independently.

---

# 16. Initial Execution Instructions

When starting a new development session:

1. Read this `CLAUDE.md`.
2. Read the project documentation.
3. Inspect the existing codebase.
4. Read `IMPLEMENTATION_PLAN.md`.
5. Read `TASKS.md`.
6. Determine the current development phase.
7. Identify the first incomplete task.
8. Verify dependencies.
9. Start implementation.

If no implementation has started, begin with:

**M1 — Project Foundation**

Complete only the tasks belonging to the currently approved phase.

Do not implement future phases prematurely.

If the current phase is already complete, do not automatically begin the next phase. Wait for explicit user approval.

---

# 17. Definition of Done

A task is complete only when:

- Its requirements are implemented.
- The implementation follows the agreed architecture.
- Relevant tests pass.
- Relevant type checks pass.
- Relevant lint checks pass.
- No known implementation-related regression remains.
- Relevant documentation is updated.
- Its checklist item is accurately updated.

A phase is complete only when:

- All required phase tasks are complete.
- All phase acceptance criteria are satisfied.
- Required validation has passed.
- Remaining limitations are documented.
- The phase completion report is provided.

A generated file, unfinished component, or untested implementation does not count as completed work.

---

# 18. Final Development Principle

Build Job Finder incrementally.

Prioritize:

1. Correct architecture.
2. Reliable data management.
3. Working collection integrations.
4. Accurate and explainable matching.
5. Consistent user experience.
6. Maintainable code.
7. Thorough validation.

Do not prioritize implementation speed over correctness.

**Follow the documentation. Respect the implementation phases. Validate every task. Preserve user data. Wait for approval between phases.**
