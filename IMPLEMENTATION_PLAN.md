# Job Finder — Implementation Plan

## 1. Purpose

This document defines the implementation roadmap for the Job Finder application.

It translates the product requirements, architecture, data model, matching rules, and collection strategy into an actionable development sequence.

The implementation must be incremental. Each phase must be completed, tested, and validated before moving to the next phase.

The primary goal is to deliver a functional, reliable, personal Job Finder application with automatic job collection from supported sources and rule-based job matching.

---

## 2. Reference Documentation

Before implementing any feature, read and follow these documents:

| Document                 | Responsibility                                      |
| ------------------------ | --------------------------------------------------- |
| `JOB_FINDER_APP_FLOW.md` | User flows and application navigation               |
| `TECH_STACK.md`          | Technology choices and dependencies                 |
| `ARCHITECTURE.md`        | Application architecture and folder structure       |
| `PRD.md`                 | Product requirements and feature scope              |
| `DATA_MODEL.md`          | Data entities, relationships, and persistence       |
| `MATCHING_RULES.md`      | Job matching algorithm and scoring rules            |
| `COLLECTION_STRATEGY.md` | Job collection architecture and source integrations |

### Documentation Priority

If two documents appear to contradict each other:

1. Do not silently choose one implementation.
2. Identify the conflicting requirements.
3. Determine whether the conflict affects architecture, data integrity, or product behavior.
4. Report the conflict and propose a consistent solution.
5. Update the relevant documentation only after the decision is established.

Do not create duplicate or contradictory interfaces, models, or business rules.

---

## 3. Implementation Principles

Claude Code must follow these principles throughout development.

### 3.1 Incremental Development

- Implement one phase at a time.
- Do not skip foundational phases.
- Do not implement multiple unrelated features in one task.
- Verify the current phase before starting the next.
- Keep the application runnable throughout development.

### 3.2 Architecture Compliance

- Follow the architecture defined in `ARCHITECTURE.md`.
- Keep components, features, entities, and shared utilities separated.
- Avoid unnecessary dependencies between modules.
- Keep business logic outside UI components.
- Use repository abstractions for database access.
- Use source adapters for job collection.

### 3.3 Type Safety

- Use TypeScript consistently.
- Avoid `any` unless absolutely necessary and documented.
- Validate external data at runtime using Zod.
- Do not assume external API responses are valid.
- Keep shared interfaces consistent across modules.

### 3.4 Data Integrity

- IndexedDB through Dexie is the primary persistent data store.
- Use localStorage only for lightweight UI preferences.
- Implement database migrations when the schema changes.
- Prevent duplicate jobs.
- Handle missing and incomplete job information safely.
- Never overwrite user-managed information with incomplete collected data.

### 3.5 External Integration Safety

- Use only permitted and technically viable collection methods.
- Do not bypass CAPTCHA, authentication, rate limits, or anti-bot protections.
- Do not expose API credentials or secrets in client-side code.
- Do not assume that a public endpoint is accessible from the browser; verify CORS behavior.
- A failed source must not prevent other sources from working.
- Never report a collection as successful when it has failed.

### 3.6 Quality Requirements

Before completing a task:

- Run TypeScript checks.
- Run linting.
- Run relevant unit tests.
- Run relevant integration tests.
- Fix errors introduced by the implementation.
- Verify the affected UI manually or through browser tests when appropriate.

---

# 4. Implementation Phases

## Phase 0 — Project Initialization

### Objective

Initialize the SvelteKit project and establish the development environment.

### Tasks

- Create the SvelteKit project.
- Configure Svelte 5 and TypeScript.
- Configure Tailwind CSS 4.
- Configure ESLint.
- Configure Prettier.
- Configure path aliases.
- Establish the project folder structure from `ARCHITECTURE.md`.
- Configure environment variable handling.
- Configure Vitest.
- Configure Playwright.
- Add initial application layout.
- Add basic error handling and not-found handling.
- Create development scripts.

### Expected Structure

The initial project should follow the agreed architecture.

Do not create all feature modules immediately. Create folders when their corresponding implementation phase begins.

### Acceptance Criteria

- [ ] Project installs successfully.
- [ ] Development server starts successfully.
- [ ] Production build succeeds.
- [ ] TypeScript checking succeeds.
- [ ] ESLint and Prettier work.
- [ ] Vitest runs successfully.
- [ ] Playwright can launch the application.
- [ ] Initial route renders without errors.

---

## Phase 1 — Design System and Application Shell

### Objective

Build the visual foundation and navigation structure of the application.

### Tasks

- Establish design tokens.
- Configure typography.
- Define color palette.
- Define spacing and sizing conventions.
- Build reusable UI components.
- Implement application sidebar.
- Implement application header.
- Implement main content layout.
- Implement responsive navigation.
- Implement theme support if included in the UI specification.
- Create reusable loading, empty, and error states.

### Core Components

Examples:

- Button
- Input
- Select
- Checkbox
- Badge
- Card
- Dialog
- Dropdown
- Tabs
- Tooltip
- Skeleton
- Toast
- EmptyState
- LoadingState

Use accessible components and consistent interaction patterns.

### Main Navigation

Prepare navigation for:

- Dashboard
- Discover Jobs
- Saved Jobs
- Applications
- Candidate Profile
- Job Preferences
- Collection History
- Settings

### Acceptance Criteria

- [ ] Application shell renders correctly.
- [ ] Sidebar navigation works.
- [ ] Responsive layout works on desktop, tablet, and mobile.
- [ ] Reusable UI components are implemented.
- [ ] Components have consistent visual behavior.
- [ ] Keyboard navigation and basic accessibility work.
- [ ] Loading, empty, and error states are available.

---

## Phase 2 — Database and Persistence Layer

### Objective

Implement the local database and data access foundation.

### Tasks

- Install and configure Dexie.
- Define database schema.
- Implement database initialization.
- Implement schema versioning.
- Implement database migrations.
- Create repositories for each entity.
- Implement CRUD operations.
- Implement database error handling.
- Add data validation using Zod.
- Add database tests.

### Entities

Follow `DATA_MODEL.md`.

Expected entities include:

- Job
- JobSourceRecord
- CandidateProfile
- Resume
- JobPreference
- JobSource
- MatchResult
- Application
- CollectionRun
- CollectionError

### Repository Responsibilities

Repositories should provide clear operations such as:

- Create
- Get by ID
- Get all
- Update
- Delete
- Search
- Filter
- Bulk insert
- Bulk update

Avoid accessing Dexie tables directly from UI components.

### Important Rules

- Keep database operations inside the data layer.
- Validate data before persistence.
- Handle database transaction failures.
- Preserve user-managed fields when updating collected job data.
- Use migrations instead of destructive schema changes.
- Handle invalid or outdated imported data safely.

### Acceptance Criteria

- [ ] Database initializes successfully.
- [ ] All required entities are represented.
- [ ] CRUD operations work.
- [ ] Database migrations work.
- [ ] Data survives page reloads.
- [ ] Repository tests pass.
- [ ] Invalid data is rejected safely.
- [ ] Existing user data is preserved during updates.

---

## Phase 3 — Candidate Profile and CV Management

### Objective

Allow users to create their candidate profile and manage CV documents.

### Tasks

- Build candidate profile page.
- Implement profile repository integration.
- Implement profile editing.
- Implement skill management.
- Implement work experience management.
- Implement education management.
- Implement language proficiency management.
- Implement location and country preferences.
- Implement CV upload.
- Support PDF and DOCX files.
- Implement CV metadata storage.
- Implement CV preview where supported.
- Implement CV deletion.
- Implement basic CV text extraction.
- Allow users to review and edit extracted information.

### Important Rules

- CV parsing must not silently overwrite profile information.
- Extracted data must be treated as suggestions.
- Users must be able to correct extracted information.
- Preserve the original uploaded document.
- Handle unsupported and corrupted files.
- Validate file types and file sizes.

### Acceptance Criteria

- [ ] User can create and edit a candidate profile.
- [ ] User can add and remove skills.
- [ ] User can manage experience and education.
- [ ] User can upload supported CV files.
- [ ] CV metadata is persisted.
- [ ] Extracted text can be reviewed.
- [ ] Users can edit extracted information.
- [ ] CV data survives page reloads.

---

## Phase 4 — Job Source Management

### Objective

Implement source configuration and the adapter foundation before collecting jobs.

### Tasks

- Define the source adapter interface.
- Implement source registry.
- Implement source configuration management.
- Implement source status management.
- Implement source enable/disable functionality.
- Implement source-specific configuration.
- Implement source health information.
- Implement adapter error handling.
- Create adapter tests using controlled fixtures.

### Target Sources

1. Remote OK
2. We Work Remotely
3. LinkedIn
4. Glints
5. Indeed
6. Wellfound

### Source Integration Status

Use the capabilities and restrictions documented in `COLLECTION_STRATEGY.md`.

Initial expectations:

| Source           | Initial Integration                         |
| ---------------- | ------------------------------------------- |
| Remote OK        | Public JSON API and/or RSS                  |
| We Work Remotely | Public RSS                                  |
| LinkedIn         | External discovery or permitted integration |
| Glints           | External discovery or permitted integration |
| Indeed           | External discovery or permitted integration |
| Wellfound        | External discovery or permitted integration |

Do not create fake integrations for unsupported sources.

An unsupported source must be clearly marked as unavailable or requiring an authorized integration method.

### Acceptance Criteria

- [ ] Adapter interface is defined.
- [ ] Source registry works.
- [ ] Sources can be enabled and disabled.
- [ ] Source status is persisted.
- [ ] Adapter errors are isolated.
- [ ] Each adapter can be tested independently.
- [ ] Unsupported sources are represented honestly.

---

## Phase 5 — Job Collection Engine

### Objective

Implement automatic job collection from supported sources.

### Tasks

- Implement collection manager.
- Implement Remote OK adapter.
- Implement We Work Remotely adapter.
- Implement RSS parsing.
- Implement JSON response parsing.
- Implement source-specific field mapping.
- Implement normalized job representation.
- Implement job validation.
- Implement deduplication.
- Implement source record persistence.
- Implement collection run history.
- Implement collection error tracking.
- Implement retry strategy where appropriate.
- Implement collection status reporting.
- Implement manual collection trigger.
- Implement automatic collection scheduling while the app is active.

### Collection Pipeline

The collection pipeline should follow this sequence:

1. Select enabled sources.
2. Start a collection run.
3. Request data from each source independently.
4. Parse the response.
5. Normalize source-specific data.
6. Validate the normalized data.
7. Identify duplicates.
8. Persist new jobs and source records.
9. Update eligible existing job information.
10. Record collection errors.
11. Finish the collection run.
12. Refresh affected UI data.

### Scheduling

- Automatic collection only runs while the application is active.
- Use a configurable collection interval.
- Prevent overlapping collection runs.
- Avoid unnecessary repeated requests.
- Handle browser tab visibility and network connectivity.
- Do not promise background collection after the browser is closed.

### CORS and Network Restrictions

- Verify browser access for every integration.
- Do not use public CORS proxies as a permanent solution.
- If direct browser access is blocked, mark the source unavailable in the current architecture.
- Document when a future backend or authorized worker is required.

### Acceptance Criteria

- [ ] Remote OK collection works when its endpoint is accessible.
- [ ] We Work Remotely RSS collection works when accessible.
- [ ] Jobs are normalized consistently.
- [ ] Duplicate jobs are detected.
- [ ] Collection history is persisted.
- [ ] Collection errors are recorded.
- [ ] One source failure does not block other sources.
- [ ] Manual collection works.
- [ ] Automatic collection works while the application is active.
- [ ] Collection stops or pauses appropriately when necessary.
- [ ] UI reflects actual collection results.

---

## Phase 6 — Job Discovery and Search

### Objective

Build the job discovery experience using collected job data.

### Tasks

- Build Discover Jobs page.
- Implement job listing.
- Implement job cards.
- Implement job detail view.
- Implement keyword search.
- Implement filtering.
- Implement sorting.
- Implement pagination or incremental loading as specified by the UI and PRD.
- Implement source filters.
- Implement location filters.
- Implement work mode filters.
- Implement employment type filters.
- Implement salary filters.
- Implement date filters.
- Implement empty states.
- Implement search state persistence if required.

### Job Information

Display relevant information such as:

- Job title
- Company
- Location
- Work mode
- Employment type
- Salary
- Source
- Published date
- Job description
- Required skills
- Application URL

Unknown values should be displayed as unavailable rather than invented.

### Acceptance Criteria

- [ ] Job listing displays persisted jobs.
- [ ] Search works.
- [ ] Filters work together.
- [ ] Sorting works.
- [ ] Job details display correctly.
- [ ] External application links work.
- [ ] Empty and loading states work.
- [ ] Search and filter results remain consistent.

---

## Phase 7 — Job Matching Engine

### Objective

Implement the deterministic job matching algorithm.

### Tasks

- Implement skill normalization.
- Implement skill alias handling.
- Implement required skill scoring.
- Implement preferred skill scoring.
- Implement experience scoring.
- Implement location scoring.
- Implement country eligibility assessment.
- Implement work mode assessment.
- Implement employment type scoring.
- Implement salary scoring.
- Implement unknown-data handling.
- Implement weight normalization.
- Implement confidence calculation.
- Implement eligibility classification.
- Implement recommendation classification.
- Implement match result persistence.
- Implement matching explanations.
- Implement recalculation triggers.
- Add matching tests.

### Matching Rules

Follow `MATCHING_RULES.md`.

The initial category weights are:

| Category        | Weight |
| --------------- | -----: |
| Skills          |    35% |
| Experience      |    20% |
| Location        |    20% |
| Employment Type |    15% |
| Salary          |    10% |

These weights must be configurable through a centralized matching configuration rather than scattered throughout the codebase.

### Important Rules

- Rule-based matching is the primary matching mechanism.
- Unknown information must not be treated as a successful match.
- Unknown categories must be excluded and weights renormalized.
- Matching score and confidence must remain separate.
- Eligibility must be evaluated separately from score.
- Do not classify an applicant as eligible without sufficient evidence.
- Personal projects and freelance experience should be recognized without automatically treating them as formal employment.
- Store the matching algorithm version with each result.

### Optional AI Matching

AI-assisted semantic analysis is not required for the initial MVP.

If implemented later:

- It must supplement deterministic matching.
- It must not silently replace rule-based scores.
- AI-generated conclusions must be distinguishable from verified data.
- Never expose private API credentials in frontend code.

### Acceptance Criteria

- [ ] Matching engine works independently of UI.
- [ ] Category scores are calculated correctly.
- [ ] Unknown values are handled correctly.
- [ ] Weights are normalized correctly.
- [ ] Confidence is calculated correctly.
- [ ] Eligibility is represented separately.
- [ ] Matching explanations are available.
- [ ] Matching results are persisted.
- [ ] Unit tests cover important matching scenarios.

---

## Phase 8 — Saved Jobs and Application Tracking

### Objective

Allow users to manage interesting jobs and track their application progress.

### Tasks

- Implement save and unsave job functionality.
- Build Saved Jobs page.
- Implement job status updates.
- Build Applications page.
- Implement application records.
- Implement application notes.
- Implement application date tracking.
- Implement status filters.
- Implement status history if included in the data model.
- Implement application overview widgets.
- Add repository and UI tests.

### Job Statuses

Use the statuses defined in the product and data model documentation:

- NEW
- SAVED
- INTERESTED
- APPLIED
- INTERVIEW
- REJECTED
- NOT_INTERESTED

### Important Rules

- Do not automatically submit job applications.
- Users apply through the original external job application URL.
- The user manually updates application status.
- Preserve notes and user-managed application information.

### Acceptance Criteria

- [ ] Jobs can be saved and unsaved.
- [ ] Saved Jobs page works.
- [ ] Application status can be updated.
- [ ] Application notes can be managed.
- [ ] Application records persist.
- [ ] Status filters work.
- [ ] External application links work.

---

## Phase 9 — Dashboard and Collection History

### Objective

Provide an overview of the user's job search activity.

### Tasks

- Build Dashboard page.
- Display job statistics.
- Display saved job statistics.
- Display application statistics.
- Display recent jobs.
- Display recommended matches.
- Display recent application activity.
- Display source health.
- Build Collection History page.
- Display collection runs.
- Display collection duration and results.
- Display collection errors.
- Add navigation to relevant records.

### Acceptance Criteria

- [ ] Dashboard displays accurate database statistics.
- [ ] Recommended matches are displayed.
- [ ] Recent activity is displayed.
- [ ] Collection history is available.
- [ ] Source health reflects actual adapter status.
- [ ] Empty states are handled correctly.

---

## Phase 10 — Job Preferences and Settings

### Objective

Allow users to configure their job search behavior.

### Tasks

- Build Job Preferences page.
- Implement preferred roles.
- Implement preferred locations.
- Implement preferred countries.
- Implement preferred work modes.
- Implement preferred employment types.
- Implement salary preferences.
- Implement excluded keywords.
- Implement excluded companies if required.
- Build Settings page.
- Implement collection interval settings.
- Implement source configuration.
- Implement UI preferences.
- Implement data management settings.

### Acceptance Criteria

- [ ] Job preferences can be created and edited.
- [ ] Preferences persist.
- [ ] Matching uses current preferences.
- [ ] Collection settings work.
- [ ] Source settings work.
- [ ] UI preferences persist.

---

## Phase 11 — Import, Export, and Data Recovery

### Objective

Provide data portability and protection for local user data.

### Tasks

- Implement JSON export.
- Implement JSON import.
- Define export format version.
- Validate imported data using Zod.
- Implement duplicate handling during import.
- Implement import preview.
- Implement import confirmation.
- Implement transaction-safe import.
- Implement error reporting.
- Implement backup and recovery guidance.

### Important Rules

- Never silently overwrite existing user data.
- Validate imported data before writing it.
- Provide a preview of import changes.
- Handle incompatible export versions.
- Ensure failed imports do not leave partially corrupted data.
- Account for binary CV files separately.

JSON export alone is not sufficient to back up binary CV documents stored in IndexedDB.

If complete backup is required, implement a ZIP-based backup containing:

- JSON database export.
- Uploaded CV files.
- Backup metadata.
- Export format version.

### Acceptance Criteria

- [ ] JSON export works.
- [ ] JSON import works.
- [ ] Invalid imports are rejected safely.
- [ ] Duplicate handling works.
- [ ] Existing data is protected.
- [ ] Import operations are transaction-safe.
- [ ] Binary CV backup limitations are clearly communicated.
- [ ] Complete backup and restore work if ZIP support is implemented.

---

## Phase 12 — Testing, Optimization, and Stabilization

### Objective

Ensure the complete application is reliable, maintainable, and ready for deployment.

### Tasks

- Review all application modules.
- Run TypeScript checks.
- Run linting.
- Run unit tests.
- Run integration tests.
- Run end-to-end tests.
- Test database persistence.
- Test collection behavior.
- Test matching behavior.
- Test import/export.
- Test responsive layouts.
- Test accessibility.
- Test error handling.
- Review performance.
- Fix critical and high-priority bugs.
- Remove unused code and dependencies.
- Verify production build.

### Required Test Areas

| Area                | Test Type          |
| ------------------- | ------------------ |
| UI components       | Unit               |
| Repositories        | Unit / Integration |
| Database migrations | Integration        |
| Job normalization   | Unit               |
| Deduplication       | Unit               |
| Source adapters     | Unit / Integration |
| Collection manager  | Integration        |
| Matching engine     | Unit               |
| Import/export       | Integration        |
| Navigation          | E2E                |
| Main user workflows | E2E                |

### Acceptance Criteria

- [ ] TypeScript checks pass.
- [ ] Linting passes.
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] Critical E2E workflows pass.
- [ ] Production build succeeds.
- [ ] No critical runtime errors remain.
- [ ] No known data-loss issues remain.
- [ ] Responsive layouts work.
- [ ] Main application workflows work end to end.

---

## Phase 13 — Deployment

### Objective

Deploy the application to a production environment.

### Target Platform

Netlify, deployed by a GitHub Actions CI/CD pipeline after all checks pass, with preview deploys for pull requests (`TASKS.md` M14, Decision Log D17).

### Tasks

- Configure the appropriate SvelteKit adapter.
- Configure production build.
- Configure environment variables.
- Configure deployment settings.
- Deploy the application.
- Verify production routes.
- Verify static assets.
- Verify IndexedDB behavior in production.
- Verify supported source integrations.
- Verify production error handling.
- Document deployment and update procedures.

### Important Considerations

The application is local-first.

Each browser profile and device maintains its own IndexedDB database. Deploying the application does not automatically synchronize user data between devices.

Do not introduce cloud synchronization or a backend unless explicitly approved as a separate feature.

### Acceptance Criteria

- [ ] Production build succeeds.
- [ ] Deployment succeeds.
- [ ] Application loads in production.
- [ ] Main routes work.
- [ ] IndexedDB works in production.
- [ ] Supported collection integrations work.
- [ ] No secrets are exposed.
- [ ] Deployment instructions are documented.

---

## Phase 14 — Additional Public Job Sources

### Objective

Collect jobs from Jobicy, Arbeitnow and Remotive through their public JSON APIs, inside the browser-only architecture (`TASKS.md` M15, Decision Log D18–D21).

### Tasks

- Register the three sources (slugs, catalog entries, adapters, CSP `connect-src`).
- Add a per-source minimum interval between requests and enforce it for manual and automatic runs.
- Implement the Jobicy, Arbeitnow and Remotive adapters with recorded fixtures and tests.
- Mark jobs past their expiry date as expired and leave them out of recommendations.
- Update collection, data model and architecture documentation.

### Important Considerations

- Each source's terms apply: attribution and link-back for Jobicy and Remotive, at most one automated pass per hour for Jobicy, about 4 requests a day for Remotive, non-commercial use for Arbeitnow's free API.
- New sources are seeded for existing users by `ensureDefaults`; no database migration and no change to existing source settings.
- Himalayas and Working Nomads are not included: their APIs block browser requests (no CORS header). Supporting them would need a backend, which is not approved.

### Acceptance Criteria

- [x] The three sources collect real jobs in Chromium, locally and on the Netlify deploy.
- [x] Per-source minimum intervals are respected; a skipped source is not reported as failed.
- [x] A failing new source does not stop the other sources.
- [x] Attribution and link-back requirements are met.
- [x] Expired jobs are marked and not recommended.
- [x] All checks pass and documentation matches the implementation.

---

## Phase 15 — Server-Relayed Job Sources

### Objective

Collect jobs from Himalayas through a stateless Netlify Function, because their APIs block browser requests (`TASKS.md` M16, Decision Log D22–D25).

### Tasks

- Add a same-origin relay function with a fixed source allowlist and one-hour CDN caching.
- Serve the same handler from Vite in development and preview.
- Deploy the function with the existing GitHub Actions pipeline.
- Implement the Himalayas adapter. Working Nomads was rejected (D25).
- Hide expired jobs from Discover by default.

### Important Considerations

- This is the first server component. It must stay stateless, store nothing, hold no secrets and receive no user data; the app remains local-first.
- The relay must not become an open proxy: upstream URLs are hard-coded.
- Himalayas allows a page size of 20 and asks for caching, attribution, unchanged apply links and removal of expired jobs.
- Working Nomads has no documented API or API terms and was rejected (D25).

### Acceptance Criteria

- [x] Backend component approved (D22).
- [x] Himalayas jobs are collected on Netlify through the relay and cached for 30 minutes.
- [x] Unknown sources are rejected; no user data reaches the function.
- [x] Local development, preview and E2E work without the Netlify CLI.
- [x] All checks pass and documentation matches the implementation.

---

## Phase 16 — Company Job Boards

### Objective

Collect jobs from the Greenhouse, Lever and Ashby career boards of companies the user chooses, from the browser, without keys or backend (`TASKS.md` M17, D27–D31).

### Tasks

- Register the three sources and an optional company list in source settings (no migration).
- Add, verify and remove companies on the Sources page.
- Collect company by company, sequentially; one failing company gives a partial result.
- Implement the three adapters with recorded fixtures and tests.
- Update collection, data model and architecture documentation.

### Important Considerations

- None of the three providers publishes API terms or rate limits; use at most 25 companies per source and one pass per hour, and link to the provider-hosted job page.
- Lever's README lists cross-origin requests as unsupported although `curl` shows `Access-Control-Allow-Origin: *`; Chromium decides. If blocked, Lever is dropped, not relayed (D31).
- Adzuna (M19) needs a secret in the relay and changes D22; it is a separate proposal.

### Acceptance Criteria

- [x] D27–D31 approved.
- [x] Companies can be added by board name and are validated before saving.
- [ ] Jobs from each available provider are collected in Chromium, locally and on Netlify. _(local preview done 2026-12-01; Netlify deploy preview pending)_
- [x] A failing company or source never stops the others.
- [x] All checks pass and documentation matches the implementation.

---

## Phase 17 — Role-Aware Matching

### Objective

Recommend only jobs whose title matches the user's target roles, stop soft skills from counting as a shared skill, and add a target-role filter to Discover (`TASKS.md` M18, D33–D34).

### Acceptance Criteria

- [x] With target roles set, non-matching titles are excluded from recommendations with an explanation; scores are unchanged.
- [x] Soft skills alone never make a job recommended.
- [x] Discover can be limited to titles matching the target roles.
- [x] Discover shows only fitting jobs by default (switch to show all); recommendations default to excellent matches (85); target roles fall back to the CV headline.
- [x] Matching version bumped; all checks pass and documentation matches the implementation.

---

# 5. MVP Definition

The first usable MVP should prioritize the following capabilities.

## Must Have

- SvelteKit application setup.
- Responsive application shell.
- Local database using Dexie and IndexedDB.
- Candidate profile management.
- CV upload and basic text extraction.
- Job source adapter architecture.
- Remote OK collection, subject to endpoint and browser compatibility.
- We Work Remotely RSS collection, subject to browser compatibility.
- Job normalization and deduplication.
- Job discovery and filtering.
- Rule-based job matching.
- Matching explanations.
- Saved jobs.
- Application tracking.
- Collection history.
- JSON import/export.
- Basic error handling and testing.

## Deferred Features

The following features should not block the initial MVP:

- Automatic application submission.
- Unauthorized scraping of restricted platforms.
- AI-powered matching.
- AI-generated CV customization.
- Cover letter generation.
- Browser extensions.
- Cloud synchronization.
- Multi-user authentication.
- Dedicated backend.
- Mobile native application.
- Continuous background collection after the browser is closed.

These features require separate planning and explicit scope approval.

---

# 6. Suggested Development Order

The phases above define the complete roadmap. For practical implementation, use these milestones.

| Milestone                  | Included Phases | Expected Result                                          |
| -------------------------- | --------------- | -------------------------------------------------------- |
| M1 — Foundation            | 0–2             | Runnable application with database and design foundation |
| M2 — Candidate Management  | 3               | Candidate profile and CV management                      |
| M3 — Collection Foundation | 4–5             | Working supported job source integrations                |
| M4 — Job Discovery         | 6               | Searchable and filterable job database                   |
| M5 — Matching              | 7               | Functional matching engine                               |
| M6 — Job Management        | 8–10            | Saved jobs, applications, dashboard, preferences         |
| M7 — Data Protection       | 11              | Import/export and recovery                               |
| M8 — Release               | 12–13           | Tested and deployed MVP                                  |

Do not start a milestone before its foundational dependencies are available.

---

# 7. Claude Code Execution Protocol

Claude Code must follow this workflow when implementing the project.

## Before Starting a Task

1. Read this implementation plan.
2. Read the relevant reference documentation.
3. Inspect the existing codebase.
4. Identify existing modules and reusable components.
5. Identify dependencies and affected modules.
6. Check whether the requested work conflicts with existing architecture or data contracts.
7. Define a small implementation scope.

## During Implementation

1. Implement only the requested task.
2. Follow existing naming conventions.
3. Reuse existing utilities and components.
4. Keep business logic separate from presentation.
5. Validate external data.
6. Add or update tests.
7. Avoid unnecessary refactoring.
8. Do not introduce new dependencies without a clear reason.
9. Keep the application runnable.

## After Implementation

1. Run relevant tests.
2. Run TypeScript checks.
3. Run linting.
4. Fix errors caused by the changes.
5. Verify affected functionality.
6. Update documentation when implementation decisions or contracts change.
7. Update `TASKS.md` only after the task is actually completed.
8. Report the implementation result.

## Completion Report Format

After completing each task, provide:

### Completed

- List of implemented functionality.

### Files Changed

- List of created, modified, and deleted files.

### Validation

- TypeScript check result.
- Lint result.
- Test result.
- Build result, when applicable.

### Known Issues

- Remaining limitations.
- Failed integrations.
- Technical blockers.

### Next Task

- The next logical task from `TASKS.md`.

Never claim that a task is complete if its implementation or validation has not been performed.

---

# 8. Scope Control

The following rules prevent uncontrolled feature expansion.

- Do not add features that are not defined in `PRD.md`.
- Do not replace the agreed technology stack without approval.
- Do not introduce a backend for the MVP without approval.
- Do not add authentication to a personal single-user application unless required by a future scope change.
- Do not implement automatic job application submission.
- Do not claim that a restricted job platform is integrated when no authorized integration exists.
- Do not add AI dependencies before the deterministic matching engine works.
- Do not sacrifice data integrity for implementation speed.

If a requirement is technically impossible under the current architecture, explain the limitation and propose alternatives before proceeding.

---

# 9. Final Definition of Done

The Job Finder MVP is considered complete when:

- The application runs reliably.
- The agreed architecture is implemented.
- Candidate profile and CV management work.
- Supported job sources can be collected.
- Job data is normalized and deduplicated.
- Job discovery and filtering work.
- Matching results are calculated correctly.
- Matching explanations are understandable.
- Saved jobs and application tracking work.
- Dashboard and collection history display accurate data.
- User preferences persist.
- Import/export works safely.
- Critical tests pass.
- Production build succeeds.
- Deployment succeeds.
- Known limitations are documented.

The implementation must prioritize correctness, data integrity, maintainability, and a reliable user experience over the number of features delivered.
