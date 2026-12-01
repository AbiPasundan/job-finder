# Job Finder — Development Tasks

> **Purpose:** Actionable development checklist for Claude Code.
>
> **Source of truth:** `PRD.md`, `TECH_STACK.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `MATCHING_RULES.md`, `COLLECTION_STRATEGY.md`, and `IMPLEMENTATION_PLAN.md`.
>
> **Rule:** Only mark a task as completed after its implementation and required validation have actually passed.

---

# 1. Project Status

## Overall Progress

- [x] M1 — Project Foundation
- [x] M2 — Design System and Application Shell
- [x] M3 — Database and Persistence
- [x] M4 — Candidate Profile and CV Management
- [x] M5 — Job Source Management
- [x] M6 — Job Collection Engine
- [x] M7 — Job Discovery and Search _(except preferred skills, see §8.2)_
- [x] M8 — Job Matching Engine
- [x] M9 — Saved Jobs and Application Tracking
- [x] M10 — Dashboard and Collection History
- [x] M11 — Job Preferences and Settings
- [x] M12 — Import, Export, and Data Recovery
- [x] M13 — Testing and Stabilization
- [ ] M14 — Deployment
- [x] M17 — Company Job Boards
- [x] M18 — Role-Aware Matching
- [ ] M19 — Adzuna _(proposal, awaiting approval)_

---

# 2. M1 — Project Foundation

**Goal:** Initialize the SvelteKit project and establish the development environment.

**Dependencies:** None.

## 2.1 Project Setup

- [x] Initialize SvelteKit project. _(existing `sv create` scaffold verified)_
- [x] Configure Svelte 5.
- [x] Configure TypeScript.
- [x] Configure Tailwind CSS 4.
- [x] Configure ESLint. _(plus FSD import-boundary rules)_
- [x] Configure Prettier.
- [x] Configure path aliases. _(`#app`, `#pages/*`, `#widgets/*`, `#features/*`, `#entities/*`, `#shared/*` subpath imports)_
- [x] Create `.gitignore`.
- [x] Create `.env.example` if environment variables are required. _(not required: the app uses no environment variables)_
- [x] Add initial `README.md`.
- [x] Verify package scripts. _(added `test:run` and `test:e2e`)_

## 2.2 Project Structure

- [x] Create the agreed architecture folder structure. _(FSD layers under `src/lib`, see Decision Log D2)_
- [x] Create `src/routes` entry points.
- [x] Create `src/pages`. _(`src/lib/pages`)_
- [x] Create `src/widgets`. _(`src/lib/widgets`)_
- [x] Create `src/features`. _(`src/lib/features`, created with the M4 slices)_
- [x] Create `src/entities`. _(`src/lib/entities`, created with the M3 slices)_
- [x] Create `src/shared`. _(`src/lib/shared`)_
- [x] Create shared type definitions.
- [x] Establish module naming conventions. _(README "Conventions")_

## 2.3 Testing Setup

- [x] Install and configure Vitest.
- [x] Configure Svelte component testing. _(Vitest browser mode with `vitest-browser-svelte`, see D6)_
- [x] Install and configure Playwright.
- [x] Create an initial unit test.
- [x] Create an initial end-to-end smoke test.

## 2.4 Validation

- [x] Development server starts successfully.
- [x] Production build succeeds.
- [x] TypeScript check succeeds.
- [x] ESLint succeeds.
- [x] Prettier check succeeds.
- [x] Vitest runs successfully.
- [x] Playwright smoke test passes.

**Milestone complete when:** The application can run, build, and execute its initial tests.

---

# 3. M2 — Design System and Application Shell

**Goal:** Establish reusable UI components and the main application layout.

**Dependencies:** M1.

## 3.1 Design Foundation

- [x] Define color tokens.
- [x] Define typography tokens.
- [x] Define spacing tokens.
- [x] Define border radius tokens.
- [x] Define shadow tokens.
- [x] Define responsive breakpoints.
- [x] Define light and dark theme behavior if included in the design specification. _(light theme only: dark mode is not part of the approved design)_
- [x] Document reusable design conventions.

## 3.2 Shared UI Components

- [x] Button.
- [x] Input.
- [x] Textarea.
- [x] Select.
- [x] Checkbox.
- [x] Switch.
- [x] Badge.
- [x] Card.
- [x] Dialog.
- [x] Dropdown.
- [x] Tabs.
- [x] Tooltip.
- [x] Toast.
- [x] Skeleton.
- [x] Empty state.
- [x] Loading state.
- [x] Error state.
- [x] Pagination or load-more component, according to the PRD. _(`LoadMore`)_

## 3.3 Application Layout

- [x] Implement application sidebar.
- [x] Implement application header.
- [x] Implement main content container.
- [x] Implement responsive navigation.
- [x] Implement mobile navigation behavior.
- [x] Implement global toast container.
- [x] Implement global dialog management if needed. _(not needed: each dialog is owned by the feature that opens it)_

## 3.4 Route Skeletons

- [x] Dashboard route.
- [x] Discover Jobs route.
- [x] Saved Jobs route.
- [x] Applications route.
- [x] Candidate Profile route.
- [x] Job Preferences route.
- [x] Collection History route.
- [x] Settings route.

## 3.5 Validation

- [x] Navigation works.
- [x] Layout is responsive.
- [x] Components render correctly.
- [x] Keyboard interaction works for relevant controls.
- [x] Loading, empty, and error states render correctly.
- [x] No major console errors.

**Milestone complete when:** All primary routes have a consistent, responsive application shell.

---

# 4. M3 — Database and Persistence

**Goal:** Implement IndexedDB using Dexie and establish the data access layer.

**Dependencies:** M1.

## 4.1 Database Foundation

- [x] Install Dexie.
- [x] Create database initialization module.
- [x] Define database name.
- [x] Define database schema.
- [x] Define database version.
- [x] Implement schema versioning.
- [x] Implement migration strategy. _(append-only `MIGRATIONS` list with `upgrade` steps, `shared/lib/database/migrations.ts`)_
- [x] Handle database initialization errors.
- [x] Handle browser environments where IndexedDB is unavailable. _(`openDatabase()` at startup; `AppLayout` shows an error state)_

## 4.2 Entity Models

Implement models according to `DATA_MODEL.md`. Types are inferred from the Zod schemas so each model has one definition (`entities/<slice>/model/*.schema.ts`).

- [x] Job.
- [x] JobSourceRecord.
- [x] CandidateProfile.
- [x] Resume.
- [x] JobPreference.
- [x] JobSource.
- [x] MatchResult.
- [x] Application.
- [x] CollectionRun.
- [x] CollectionError.

## 4.3 Data Validation

- [x] Install Zod.
- [x] Create Job schema.
- [x] Create CandidateProfile schema.
- [x] Create Resume schema.
- [x] Create JobPreference schema.
- [x] Create JobSource schema.
- [x] Create MatchResult schema.
- [x] Create Application schema.
- [x] Create CollectionRun schema.
- [x] Create CollectionError schema.
- [x] Add validation for imported and externally collected data. _(every repository write is validated; reads skip invalid records. The import pipeline itself is M12)_

## 4.4 Repositories

- [x] Implement Job repository.
- [x] Implement JobSourceRecord repository.
- [x] Implement CandidateProfile repository.
- [x] Implement Resume repository.
- [x] Implement JobPreference repository.
- [x] Implement JobSource repository.
- [x] Implement MatchResult repository.
- [x] Implement Application repository.
- [x] Implement CollectionRun repository.
- [x] Implement CollectionError repository.

## 4.5 Persistence Utilities

- [x] Implement database transaction helpers.
- [x] Implement bulk insert operations.
- [x] Implement bulk update operations.
- [x] Implement safe deletion. _(`relations.ts`: restrict / cascade / detach per DATA_MODEL.md §13)_
- [x] Implement data lookup utilities.
- [x] Implement repository-level error handling.
- [x] Add database migration tests.

## 4.6 Local Storage

- [x] Define lightweight UI preference schema. _(`shared/config/ui-preferences.ts`)_
- [x] Implement localStorage utility.
- [x] Implement safe JSON parsing.
- [x] Handle unavailable localStorage.
- [x] Keep business data out of localStorage.

## 4.7 Validation

- [x] CRUD tests pass.
- [x] Data persists after page reload. _(`tests/e2e/persistence.spec.ts`)_
- [x] Database migrations work.
- [x] Invalid data is rejected.
- [x] Transactions behave correctly.
- [x] Existing user data is not unintentionally overwritten.

**Milestone complete when:** All core entities can be safely persisted and retrieved through repositories.

---

# 5. M4 — Candidate Profile and CV Management

**Goal:** Allow users to manage their candidate information and CV documents.

**Dependencies:** M3.

## 5.1 Candidate Profile

- [x] Implement profile entity integration.
- [x] Implement profile repository integration.
- [x] Build profile overview page.
- [x] Build profile edit form. _(`features/edit-profile`, on the My CV page)_
- [x] Implement personal information management.
- [x] Implement professional summary management.
- [x] Implement skill management. _(skills normalized through `entities/skill`)_
- [x] Implement work experience management.
- [x] Implement education management.
- [x] Implement language management.
- [x] Implement country and location information. _(target countries and work preferences stay with Job Preferences, M11)_
- [x] Implement profile validation.
- [x] Persist profile changes.

## 5.2 CV Management

- [x] Install PDF.js.
- [x] Install Mammoth.
- [x] Implement CV file upload.
- [x] Validate file extensions and MIME types. _(plus the file signature, `shared/lib/file`)_
- [x] Validate file size. _(10 MB, Decision Log D13)_
- [x] Implement PDF text extraction.
- [x] Implement DOCX text extraction.
- [x] Implement unsupported file handling.
- [x] Store original CV files in IndexedDB.
- [x] Store CV metadata.
- [x] Implement CV list.
- [x] Implement CV preview where supported. _(PDF in the browser viewer; DOCX falls back to extracted text and download)_
- [x] Implement CV deletion.
- [x] Implement CV text preview.

## 5.3 CV Parsing and Profile Assistance

- [x] Extract candidate name when possible. _(rule-based parser, Decision Log D15)_
- [x] Extract contact information when possible.
- [x] Extract skills when possible.
- [x] Extract experience information when possible.
- [x] Extract education information when possible.
- [x] Display extracted information for review.
- [x] Allow users to edit extracted information.
- [x] Prevent automatic overwriting of existing profile data. _(`mergeExtractedProfile` fills empty fields only; nothing is saved without the user)_
- [x] Handle extraction failures gracefully. _(damaged files are rejected and nothing is stored; image-only PDFs are kept with an explanation)_

## 5.4 Validation

- [x] Profile CRUD tests pass.
- [x] PDF extraction tests pass. _(`extract-text.browser.spec.ts`, real Chromium)_
- [x] DOCX extraction tests pass.
- [x] Unsupported files are handled.
- [x] Uploaded files survive reloads. _(`tests/e2e/my-cv.spec.ts`)_
- [x] Extracted data can be edited before saving.

**Milestone complete when:** Users can manage their profile and upload, review, and manage CV files.

---

# 6. M5 — Job Source Management

**Goal:** Establish the source adapter architecture and source configuration.

**Dependencies:** M3.

## 6.1 Adapter Foundation

- [x] Define `JobSourceAdapter` interface. _(`features/collect-jobs/model/collection.types.ts`)_
- [x] Define source configuration type.
- [x] Define adapter result type.
- [x] Define collection error type.
- [x] Define normalized job input type. _(Zod `normalizedJobInputSchema`, derived from `jobSchema`)_
- [x] Define source registry. _(`features/collect-jobs/lib/source-registry.ts`; static facts in `entities/job-source` `SOURCE_CATALOG`)_
- [x] Define adapter registration mechanism.
- [x] Define adapter health status. _(`getStatus()`; per-source health is the stored status and last error, shown on Sources, the dashboard and Collection History. The unused `SourceHealth` type was removed in M13)_
- [x] Define source capabilities.

## 6.2 Source Configuration

- [x] Implement source configuration repository integration. _(`jobSourceRepository.ensureDefaults()` seeds missing sources, never overwrites)_
- [x] Implement source enable/disable.
- [x] Implement source status management.
- [x] Implement source-specific settings.
- [x] Implement source validation.
- [x] Implement source configuration UI.

## 6.3 Source Adapters

- [x] Create Remote OK adapter. _(registered shell, status ACTIVE; `collect()` reports "not implemented" until M6 §7.2)_
- [x] Create We Work Remotely adapter. _(registered shell, status ACTIVE; `collect()` reports "not implemented" until M6 §7.3)_
- [x] Create LinkedIn source placeholder.
- [x] Create Glints source placeholder.
- [x] Create Indeed source placeholder.
- [x] Create Wellfound source placeholder.

Restricted sources must remain clearly marked as unsupported until a permitted integration method is available.

## 6.4 Validation

- [x] Adapter interface tests pass.
- [x] Source registry tests pass.
- [x] Source configuration persists.
- [x] Sources can be enabled and disabled.
- [x] Adapter errors are isolated. _(`runAdapter` turns a thrown error into a FAILED result for that source)_
- [x] Unsupported sources are not presented as working integrations.

**Milestone complete when:** Source adapters can be registered, configured, and tested independently.

---

# 7. M6 — Job Collection Engine

**Goal:** Collect, normalize, validate, deduplicate, and persist jobs.

**Dependencies:** M3 and M5.

## 7.1 Collection Manager

- [x] Implement collection manager.
- [x] Implement collection run creation.
- [x] Implement collection run completion.
- [x] Implement per-source execution.
- [x] Implement source failure isolation.
- [x] Implement collection cancellation where practical. _(AbortSignal; cancelled sources are not recorded as failures)_
- [x] Prevent overlapping collection runs. _(in-tab flag + Web Locks across tabs)_
- [x] Implement collection result aggregation.

## 7.2 Remote OK Integration

- [x] Verify official JSON endpoint accessibility. _(live, 2026-11-27)_
- [x] Verify browser CORS behavior. _(`Access-Control-Allow-Origin: *`; collected from real Chromium)_
- [x] Implement JSON response parsing.
- [x] Map Remote OK fields.
- [x] Normalize Remote OK jobs.
- [x] Validate Remote OK job data.
- [x] Handle missing fields.
- [x] Handle malformed responses.
- [x] Add adapter tests using fixtures.

## 7.3 We Work Remotely Integration

- [x] Verify official RSS feed accessibility.
- [x] Verify browser CORS behavior.
- [x] Implement RSS parser.
- [x] Map We Work Remotely fields.
- [x] Normalize We Work Remotely jobs.
- [x] Validate collected jobs.
- [x] Handle malformed RSS.
- [x] Add adapter tests using fixtures.

## 7.4 Job Normalization

- [x] Normalize job title.
- [x] Normalize company name.
- [x] Normalize description.
- [x] Normalize location.
- [x] Normalize work mode.
- [x] Normalize employment type.
- [x] Normalize salary.
- [x] Normalize skills.
- [x] Normalize published date.
- [x] Normalize application URL.
- [x] Preserve original source data where required.

## 7.5 Deduplication

- [x] Define canonical job identity rules.
- [x] Implement source URL normalization.
- [x] Implement duplicate detection.
- [x] Implement cross-source duplicate detection where confidence is sufficient. _(company+title+location, different sources, location required)_
- [x] Link multiple source records to one canonical job.
- [x] Preserve source attribution.
- [x] Prevent uncertain matches from automatically merging unrelated jobs.

## 7.6 Persistence and Error Handling

- [x] Persist new jobs.
- [x] Persist source records.
- [x] Update eligible existing job fields.
- [x] Preserve user-managed fields.
- [x] Persist collection history.
- [x] Persist collection errors.
- [x] Implement retry behavior for transient errors. _(2 in-run retries, backoff + jitter, Retry-After ≤ 30 s)_
- [x] Implement request timeout handling.
- [x] Implement network error handling.

## 7.7 Collection Scheduling

- [x] Implement manual collection trigger.
- [x] Implement automatic collection scheduler.
- [x] Add configurable collection interval. _(Sources page; localStorage `job-finder:collection-settings`)_
- [x] Prevent duplicate scheduled runs.
- [x] Handle offline state.
- [x] Handle browser tab visibility.
- [x] Pause or reduce unnecessary work when the app is inactive.
- [x] Ensure collection does not depend on the browser remaining open in the background indefinitely. _(due runs catch up at startup / visibility / focus / online)_

## 7.8 Validation

- [x] Remote OK adapter works when accessible.
- [x] We Work Remotely adapter works when accessible.
- [x] Normalization tests pass.
- [x] Deduplication tests pass.
- [x] Collection manager tests pass.
- [x] Collection history is persisted.
- [x] Collection errors are recorded.
- [x] A failed source does not block other sources.
- [x] UI reflects actual collection results.

**Milestone complete when:** Supported sources can collect and persist normalized jobs reliably.

---

# 8. M7 — Job Discovery and Search

**Goal:** Build the searchable job discovery experience.

**Dependencies:** M3 and M6.

## 8.1 Job Listing

- [x] Build Discover Jobs page.
- [x] Implement job list.
- [x] Implement job card.
- [x] Display job title.
- [x] Display company.
- [x] Display location.
- [x] Display work mode.
- [x] Display employment type.
- [x] Display salary when available.
- [x] Display source attribution.
- [x] Display published date.
- [x] Display matching score when available. _(shown when a MatchResult exists for the active profile; none until M8)_

## 8.2 Job Details

- [x] Build job detail page or panel. _(`/jobs/[id]`, `pages/job-details`)_
- [x] Display full job description. _(plain text only; source HTML is never rendered)_
- [x] Display required skills.
- [ ] Display preferred skills. _(blocked: `Job.requirements` has no preferred-skills field (DATA_MODEL.md §4.1) and neither source provides one; needs a data-model decision)_
- [x] Display company information when available. _(sources provide only the company name)_
- [x] Display original source.
- [x] Display original job URL.
- [x] Implement external application link.
- [x] Implement save job action. _(`features/save-job`: NEW/NOT_INTERESTED ↔ SAVED; later application stages are never reset)_
- [x] Display matching explanation when available.

## 8.3 Search

- [x] Implement keyword search.
- [x] Search job titles.
- [x] Search company names.
- [x] Search descriptions.
- [x] Search skills.
- [x] Implement search state management. _(query kept in the URL: reload, back button and header search work)_
- [x] Implement clear search action.

## 8.4 Filters

- [x] Filter by source.
- [x] Filter by location.
- [x] Filter by country.
- [x] Filter by work mode.
- [x] Filter by employment type.
- [x] Filter by salary. _(minimum yearly USD; other currencies are not comparable yet)_
- [x] Filter by publication date.
- [x] Filter by job status.
- [x] Combine multiple filters.
- [x] Implement clear filters action.

## 8.5 Sorting and Loading

- [x] Sort by newest.
- [x] Sort by oldest if required.
- [x] Sort by matching score.
- [x] Sort by salary when comparable.
- [x] Implement incremental loading or pagination according to the PRD. _("Load more", page size from UI preferences; search streams jobs and keeps only matching ids)_
- [x] Handle empty search results.
- [x] Handle loading states.

## 8.6 Validation

- [x] Search tests pass.
- [x] Filter tests pass.
- [x] Sorting tests pass.
- [x] Job details render correctly.
- [x] External links work.
- [x] Search and filter combinations return correct results.

**Milestone complete when:** Users can discover, search, filter, and inspect collected jobs.

---

# 9. M8 — Job Matching Engine

**Goal:** Calculate explainable job matching scores using deterministic rules.

**Dependencies:** M3, M4, and M7.

## 9.1 Matching Foundation

- [x] Create matching module. _(`features/calculate-job-match`)_
- [x] Define matching configuration.
- [x] Define category weights.
- [x] Define matching result type.
- [x] Define confidence type.
- [x] Define eligibility status type.
- [x] Define recommendation classification.
- [x] Implement matching version management.

## 9.2 Skill Matching

- [x] Implement skill normalization.
- [x] Implement skill alias dictionary. _(shared skill vocabulary in `entities/skill`, from M4)_
- [x] Implement required skill matching.
- [x] Implement preferred skill matching. _(engine supports it; collected jobs provide no preferred skills, see M7 §8.2)_
- [x] Calculate skill category score.
- [x] Generate matched skills list.
- [x] Generate missing skills list.

## 9.3 Experience Matching

- [x] Extract required experience information. _("N+ years of experience" in the description, else title seniority)_
- [x] Evaluate candidate experience.
- [x] Recognize employment experience.
- [x] Recognize freelance experience.
- [x] Recognize personal project experience.
- [x] Avoid automatically treating personal projects as formal employment.
- [x] Calculate experience category score.

## 9.4 Location and Eligibility

- [x] Evaluate location compatibility.
- [x] Evaluate remote work compatibility.
- [x] Evaluate country restrictions.
- [x] Evaluate work authorization requirements. _(explicit authorization / sponsorship phrases only)_
- [x] Evaluate relocation requirements.
- [x] Represent unknown eligibility information.
- [x] Keep eligibility separate from match score.

## 9.5 Employment and Salary

- [x] Evaluate employment type compatibility.
- [x] Evaluate salary compatibility.
- [x] Handle missing salary information.
- [x] Handle currency differences. _(different currencies are not compared: no exchange-rate source)_
- [x] Avoid comparing incomparable salary periods.
- [x] Calculate employment type score.
- [x] Calculate salary score.

## 9.6 Score Calculation

- [x] Implement category score calculation.
- [x] Implement unknown category exclusion.
- [x] Implement weight normalization.
- [x] Calculate final matching score.
- [x] Calculate matching confidence.
- [x] Implement recommendation classification.
- [x] Generate positive reasons.
- [x] Generate warnings and negative reasons.
- [x] Persist matching results. _(DB version 2 migration: old match results cleared, derived data only)_

## 9.7 Recalculation

- [x] Recalculate when candidate profile changes.
- [x] Recalculate when job preferences change. _(picked up by the input hash on the next refresh; an explicit trigger is wired in M11 with the preferences UI)_
- [x] Recalculate when relevant job data changes.
- [x] Avoid unnecessary recalculations. _(input hash per result)_
- [x] Track matching algorithm version.

## 9.8 UI Integration

- [x] Display matching score.
- [x] Display recommendation classification.
- [x] Display all recommended jobs on the Recommendations page. _(post-M14 fix: page was a static placeholder; now uses `selectRecommendations` and explains why it is empty)_
- [x] Display confidence.
- [x] Display eligibility information.
- [x] Display matched skills.
- [x] Display missing skills.
- [x] Display matching explanations.
- [x] Display warnings for uncertain information.

## 9.9 Validation

- [x] Skill matching tests pass.
- [x] Experience matching tests pass.
- [x] Location tests pass.
- [x] Eligibility tests pass.
- [x] Salary tests pass.
- [x] Unknown-data tests pass.
- [x] Weight normalization tests pass.
- [x] Confidence tests pass.
- [x] Recommendation classification tests pass.
- [x] Recalculation tests pass.

**Milestone complete when:** Every supported job can be evaluated using the matching rules and the result is explainable.

---

# 10. M9 — Saved Jobs and Application Tracking

**Goal:** Let users save jobs and track applications.

**Dependencies:** M3, M7, and M8.

## 10.1 Saved Jobs

- [x] Implement save job feature. _(M7 `features/save-job`)_
- [x] Implement unsave job feature.
- [x] Build Saved Jobs page. _(shares the `job-browser` widget with Discover, limited to SAVED)_
- [x] Display saved job information.
- [x] Filter saved jobs.
- [x] Sort saved jobs.
- [x] Navigate to job details.
- [x] Persist saved state.

## 10.2 Application Tracking

- [x] Implement application repository integration.
- [x] Build Applications page. _(statistics, pipeline, table per DESIGN.md; "Screening" and "Next step" are left out because the data model has no such fields)_
- [x] Implement application creation. _(user-confirmed "I applied" on the job page; opening a link never records one)_
- [x] Implement application status updates.
- [x] Implement application notes.
- [x] Implement application date.
- [x] Implement company and job references.
- [x] Implement application filtering.
- [x] Implement application sorting.
- [x] Implement application detail view. _(slide-over panel with status changes, notes, date and history)_

## 10.3 Status Management

- [x] NEW.
- [x] SAVED.
- [x] INTERESTED.
- [x] APPLIED.
- [x] INTERVIEW.
- [x] REJECTED.
- [x] NOT_INTERESTED.

- [x] Validate allowed status transitions if defined by the PRD. _(PRD defines no transition rules; enforced: job status follows the application per DATA_MODEL.md §4.8, and pre-application statuses are locked once an application exists)_
- [x] Preserve application notes.
- [x] Preserve user-managed status.
- [x] Provide external application links.

## 10.4 Validation

- [x] Saved job tests pass.
- [x] Application CRUD tests pass.
- [x] Status update tests pass.
- [x] Application filtering works.
- [x] Application data persists.
- [x] External application links work.

**Milestone complete when:** Users can save jobs and maintain their application pipeline.

---

# 11. M10 — Dashboard and Collection History

**Goal:** Provide an overview of job search activity and collection performance.

**Dependencies:** M6, M8, and M9.

## 11.1 Dashboard

- [x] Build dashboard page.
- [x] Display total jobs.
- [x] Display newly collected jobs. _(first collected in the last 7 days)_
- [x] Display saved jobs.
- [x] Display applications. _(active: applied, interview or offer)_
- [x] Display interviews.
- [x] Display recommended jobs. _(top 5 by `selectRecommendations`: score ≥ preference minimum or 70, no exclusions, not ineligible or closed)_
- [x] Display recent jobs.
- [x] Display recent application activity.
- [x] Display source status. _(also live in the shell: sidebar source health, header alert after a partial or failed run, sidebar profile)_
- [x] Implement dashboard loading state.
- [x] Implement dashboard empty state.

## 11.2 Collection History

- [x] Build collection history page.
- [x] Display collection runs.
- [x] Display collection start and end times.
- [x] Display collection duration.
- [x] Display number of collected jobs.
- [x] Display number of new jobs.
- [x] Display number of updated jobs.
- [x] Display failed sources.
- [x] Display collection errors.
- [x] Implement collection run details. _(expandable run with per-source errors, loaded on open)_

## 11.3 Validation

- [x] Dashboard statistics are accurate.
- [x] Dashboard responds to database changes. _(reloads after collection runs and match recalculations)_
- [x] Collection history is accurate.
- [x] Collection error details are available.
- [x] Empty states work.

**Milestone complete when:** Users can understand their job search progress and collection activity.

---

# 12. M11 — Job Preferences and Settings

**Goal:** Allow users to configure search preferences and application behavior.

**Dependencies:** M3 and M8.

## 12.1 Job Preferences

- [x] Build Job Preferences page.
- [x] Implement preferred job titles. _(`targetRoles`; stored, not scored yet)_
- [x] Implement preferred roles. _(same field as job titles)_
- [x] Implement preferred countries.
- [x] Implement preferred locations. _(new optional `preferredLocations`, no migration needed)_
- [x] Implement preferred work modes.
- [x] Implement preferred employment types.
- [x] Implement minimum salary.
- [x] Implement preferred salary currency.
- [x] Implement excluded keywords.
- [x] Implement excluded companies if included in the PRD. _(not in the PRD: not implemented)_
- [x] Validate preference values.
- [x] Persist preference changes.

## 12.2 Settings

- [x] Build Settings page.
- [x] Implement collection interval configuration. _(shared `CollectionSettings` control, also on Sources)_
- [x] Implement source configuration management. _(enable/disable here; keywords, locations and limits stay on Sources)_
- [x] Implement UI preferences. _(jobs per page)_
- [x] Implement theme preference if applicable. _(not applicable: DESIGN.md §481 allows themes only if in the approved design scope, which is light only)_
- [x] Implement data management section. _(reset with explicit confirmation listing what is deleted; export/import is M12)_
- [x] Implement storage information where practical. _(record counts + `navigator.storage.estimate()` when available)_

## 12.3 Validation

- [x] Preferences can be created and updated.
- [x] Preferences persist.
- [x] Matching uses current preferences. _(saving triggers recalculation; e2e checks an excluded keyword)_
- [x] Source configuration works.
- [x] UI preferences persist.

**Milestone complete when:** Users can control job matching preferences and application behavior.

---

# 13. M12 — Import, Export, and Data Recovery

**Goal:** Allow users to back up and restore their local data safely.

**Dependencies:** M3 and relevant entity implementations.

## 13.1 JSON Export

- [x] Define export format. _(DATA_MODEL.md §12.1 plus `metadata.includesCvFiles`)_
- [x] Define export version.
- [x] Implement database export.
- [x] Export jobs.
- [x] Export source records.
- [x] Export candidate profile.
- [x] Export CV metadata. _(JSON: metadata only; ZIP: metadata + original files)_
- [x] Export job preferences.
- [x] Export source configurations.
- [x] Export matching results.
- [x] Export applications.
- [x] Export collection history where appropriate. _(runs and errors)_
- [x] Generate downloadable JSON file.

## 13.2 JSON Import

- [x] Implement JSON file upload.
- [x] Validate file structure.
- [x] Validate export version.
- [x] Validate imported entities with Zod.
- [x] Implement import preview. _(per data type: new, updated, unchanged, kept yours, skipped, with reasons)_
- [x] Show records to be added.
- [x] Show records that may be updated.
- [x] Implement duplicate handling. _(same id: newer wins, newer local data is kept; sources matched by platform; the same posting collected again is merged by source + external ID, restoring the user status; one profile and one preference set)_
- [x] Implement import confirmation.
- [x] Implement transaction-safe import. _(re-planned at apply time under the data lock shared with collection, written in one transaction)_
- [x] Report import failures.

## 13.3 Complete Backup

- [x] Evaluate ZIP backup implementation. _(Decision Log D16: `fflate`)_
- [x] Include JSON database export.
- [x] Include binary CV files.
- [x] Include backup metadata.
- [x] Implement ZIP restore.
- [x] Validate ZIP contents.
- [x] Prevent partial restore corruption. _(everything validated before writing; single transaction)_

## 13.4 Validation

- [x] JSON export works.
- [x] JSON import works.
- [x] Invalid imports are rejected.
- [x] Duplicate handling works.
- [x] Existing data is protected. _(merge only, newer local records kept)_
- [x] Failed imports do not leave partial data.
- [x] CV file backup works if ZIP support is implemented.

**Milestone complete when:** Users can export and restore their data without accidental data loss.

---

# 14. M13 — Testing and Stabilization

**Goal:** Verify application reliability and fix remaining defects.

**Dependencies:** All implemented MVP features.

## 14.1 Unit Tests

- [x] Shared utilities. _(id, date, errors, storage, file, text, hash, validation specs)_
- [x] Data validation.
- [x] Repositories.
- [x] Job normalization.
- [x] Deduplication.
- [x] Matching engine.
- [x] Salary comparison. _(matching salary rules, search yearly-USD filter)_
- [x] Date handling.
- [x] Import/export validation. _(`backup.spec.ts`)_

## 14.2 Integration Tests

- [x] Database initialization.
- [x] Database migrations. _(v1 → v2 keeps user data, clears derived match results)_
- [x] Repository operations.
- [x] Source adapter execution. _(Remote OK and We Work Remotely in real Chromium with fixtures)_
- [x] Collection manager.
- [x] Job persistence.
- [x] Matching persistence.
- [x] Application tracking.
- [x] Import/export. _(round trip, merge rules, rollback, restore after re-collection)_

## 14.3 End-to-End Tests

- [x] Application starts.
- [x] Main navigation works.
- [x] User can create candidate profile.
- [x] User can upload CV.
- [x] User can trigger collection. _(`collection.spec.ts`)_
- [x] Collected jobs appear in discovery.
- [x] User can search and filter jobs.
- [x] Matching scores are displayed.
- [x] User can save jobs.
- [x] User can track applications.
- [x] Dashboard displays activity.
- [x] User can export data. _(`backup.spec.ts`)_
- [x] User can import data.

## 14.4 Responsive and Accessibility Testing

- [x] Desktop layout. _(axe scan and screenshots at 1360 px)_
- [x] Tablet layout. _(every page at 820 px, no horizontal scroll)_
- [x] Mobile layout. _(every page at 390 px; fixed a 12 px overflow on Applications)_
- [x] Keyboard navigation. _(skip link, Ctrl+K search, job open and save, dialog focus and Escape)_
- [x] Form labels and validation. _(axe WCAG 2.1 A/AA on every page with data: 0 violations)_
- [x] Dialog accessibility. _(axe scan of an open dialog; native `<dialog>` focus handling)_
- [x] Color contrast. _(axe; fixed inline links that were marked only by colour, and the avatar menu name)_
- [x] Loading and error announcements where appropriate.

## 14.5 Performance and Reliability

- [x] Review unnecessary database queries. _(no change needed: search keeps only matching ids, recalculation skips unchanged inputs by hash)_
- [x] Review large list rendering. _("Load more" paging; tables are small at personal scale)_
- [x] Review CV file handling. _(10 MB limit; pdf.js and mammoth load only on the CV page)_
- [x] Review memory usage. _(streaming scans; import planning holds the dataset, marked `shortcut:`)_
- [x] Review collection request frequency. _(15 min minimum interval; backoff; hidden or offline tabs skip)_
- [x] Review duplicate collection prevention. _(in-tab flag + shared Web Lock with imports)_
- [x] Review application startup performance.
- [x] Remove unused dependencies. _(removed `@tailwindcss/typography`; added dev-only `@axe-core/playwright`)_
- [x] Remove dead code. _(removed the unused `SourceHealth` type; other single-file exports are used internally or by tests)_
- [x] Fix critical and high-priority bugs. _(no open critical bugs; M13 fixes: mobile overflow and two accessibility issues)_

## 14.6 Final Validation

- [x] TypeScript check passes.
- [x] ESLint passes.
- [x] Prettier check passes.
- [x] Unit tests pass.
- [x] Integration tests pass.
- [x] Critical E2E tests pass.
- [x] Production build succeeds.
- [x] No critical runtime errors remain. _(every page loads without console or page errors)_
- [x] No known critical data-loss issues remain.

**Milestone complete when:** All critical MVP workflows pass the agreed validation criteria.

---

# 15. M14 — Deployment (Netlify + CI/CD)

**Goal:** Deploy the application to Netlify through a CI/CD pipeline that only ships verified builds.

**Dependencies:** M13.

**Approach (Decision Log D17):** GitHub repository; GitHub Actions runs every check on each push and pull request; Actions deploys to Netlify with the Netlify CLI only after all checks pass. Pull requests get a Netlify preview deploy; pushes to `main` deploy to production.

## 15.1 Repository

- [ ] Create the GitHub repository and push the existing history.
- [ ] Confirm no secrets, credentials or real CVs are committed.
- [ ] Protect `main`: changes through pull requests with required checks.

## 15.2 Netlify Configuration

- [ ] Create the Netlify site (manual deploys only; no Netlify Git builds, to avoid double builds).
- [ ] Add `netlify.toml`: publish directory `build`, Node version, SPA fallback to `200.html`.
- [ ] Add security headers (Content-Security-Policy that allows the supported job-source origins, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).
- [ ] Add cache headers: long-lived immutable for `/_app/immutable/*`, revalidation for HTML.
- [ ] Review client-side environment variable exposure (none are needed for the MVP).
- [ ] Configure production error handling.

## 15.3 CI Pipeline (GitHub Actions)

- [ ] Workflow on push and pull request: install with `npm ci` and cached dependencies.
- [ ] Run TypeScript check, ESLint and Prettier.
- [ ] Run unit and browser tests (`npm test`) with Playwright Chromium installed.
- [ ] Run the production build.
- [ ] Run the E2E suite against the build.
- [ ] Upload the Playwright report on failure.
- [ ] Cancel superseded runs on the same branch.

## 15.4 CD Pipeline

- [ ] Store `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` as repository secrets.
- [ ] Deploy a preview for each pull request after the checks pass, and post the preview URL on the pull request.
- [ ] Deploy to production on pushes to `main` after the checks pass.
- [ ] Deploy the exact build artifact that was tested.
- [ ] Use a GitHub `production` environment so production deploys are visible and can require approval.

## 15.5 Production Verification

- [ ] Verify the production URL and static assets.
- [ ] Verify direct navigation and refresh on nested routes.
- [ ] Verify IndexedDB persistence.
- [ ] Verify supported source integrations (CORS from the Netlify origin, CSP allows them).
- [ ] Verify CV upload and parsing (PDF worker loads under the CSP).
- [ ] Verify backup export and import.
- [ ] Verify production error handling.

## 15.6 Documentation

- [ ] Document local development setup.
- [ ] Document build process.
- [ ] Document the CI/CD pipeline, required secrets and how to roll back.
- [ ] Document supported job sources.
- [ ] Document collection limitations.
- [ ] Document local data backup limitations.
- [ ] Document known issues.

**Milestone complete when:** Every change to `main` is checked and deployed automatically, pull requests get previews, and the primary workflows are verified in production.

---

# 16. M15 — Additional Public Job Sources

**Goal:** Collect jobs from Jobicy, Arbeitnow and Remotive through their public JSON APIs, without a backend and within each source's published terms and rate limits.

**Dependencies:** M14. Approved by the user on 2026-12-01 (Decision Log D18).

**Verified on 2026-12-01** (`curl` with an `Origin` header; to be re-verified in Chromium during implementation):

| Source    | Endpoint                                      | CORS                             | Terms that apply                                                                                                            |
| --------- | --------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Jobicy    | `https://jobicy.com/api/jobs`                 | `Access-Control-Allow-Origin: *` | Credit Jobicy, apply links go to the Jobicy job page, mark closed jobs unavailable, at most one automated pass per hour     |
| Arbeitnow | `https://www.arbeitnow.com/api/job-board-api` | `Access-Control-Allow-Origin: *` | Free for non-commercial use; `x-ratelimit-limit: 50`                                                                        |
| Remotive  | `https://remotive.com/api/remote-jobs`        | `Access-Control-Allow-Origin: *` | Link back and name Remotive as the source, at most ~4 requests a day, jobs delayed 24 h, no resubmitting to other job sites |

Himalayas and Working Nomads were evaluated and are **out of scope**: their APIs send no CORS header, so a browser cannot read them (Known Limitations).

## 16.1 Source Registration

- [x] Add `jobicy`, `arbeitnow` and `remotive` to `JOB_SOURCE_SLUGS` (append only; existing values unchanged).
- [x] Add catalog entries in `source-catalog.ts` (name, `JSON_API`, website URL, capabilities, default enabled state per D20).
- [x] Confirm `ensureDefaults` seeds the new sources for existing databases without touching existing source settings.
- [x] Confirm backups made before M15 still import, and backups made after M15 contain the new sources. _(test in `backup.spec.ts`)_
- [x] Register the three adapters in `source-registry.ts`.
- [x] Add the three origins to the CSP `connect-src` in `vite.config.ts`.

## 16.2 Per-Source Minimum Interval (D19)

- [x] Add `minIntervalMinutes` to `SourceDefinition`: Jobicy 60, Arbeitnow 60, Remotive 360; Remote OK and We Work Remotely unchanged (none).
- [x] The collection manager skips a source whose `lastCollectedAt` is newer than its minimum interval, for automatic and manual runs.
- [x] A skipped source is reported as skipped (with the time it can run again), not as a failure, and does not change its health status.
- [x] Tests: skip inside the interval, collect after it, other sources unaffected.

## 16.3 Jobicy Adapter

- [x] One request per run: `GET /api/jobs?count=100` (the feed returns only the last 7 days; no cursor paging in M15).
- [x] Map `jobTitle`, `companyName`, `jobDescription` (sanitized HTML), `jobGeo` (location; "Anywhere" means worldwide), `jobType` (employment type), `jobLevel` (experience level, "Any" means unknown), `pubDate`, `expiryDate` → `expiresAt`, `salaryMin`/`salaryMax`/`salaryCurrency`/`salaryPeriod` when present.
- [x] `applicationUrl` is the Jobicy `url` (link-back requirement). External ID is `id`.
- [x] Skills detected with the shared skill vocabulary from `jobIndustry`, title and description.
- [x] Recorded fixture and adapter tests (valid feed, missing fields, invalid items rejected, HTTP errors).

## 16.4 Arbeitnow Adapter

- [x] One request per run: page 1 of `/api/job-board-api` (rate limit 50; no paging in M15).
- [x] Map `title`, `company_name`, `description` (sanitized HTML), `location` (city only; country left unknown, not inferred), `remote` → work mode, `job_types`, `tags`, `created_at` (Unix seconds) → published date.
- [x] `applicationUrl` is the Arbeitnow `url`. External ID is `slug`.
- [x] Unrecognised `job_types` (often German, e.g. "Unbefristeter arbeitsvertrag") map to `UNKNOWN`, never guessed.
- [x] Recorded fixture and adapter tests.

## 16.5 Remotive Adapter

- [x] One request per run: `GET /api/remote-jobs` (no `limit`, the free feed is small).
- [x] Map `title`, `company_name`, `description` (sanitized HTML), `candidate_required_location`, `job_type` (`full_time`, `contract`, …), `publication_date`, `category`.
- [x] `tags` are used as skills after normalization with the shared vocabulary.
- [x] `salary` is free text: parse only an unambiguous range or amount with a currency; otherwise keep it in raw data only.
- [x] `applicationUrl` is the Remotive `url`; the job page and cards name Remotive as the source (already shown for every source; verify).
- [x] Recorded fixture and adapter tests.

## 16.6 Expired Jobs (Jobicy terms; applies to every source)

- [x] Jobs whose `expiresAt` is in the past show an "Expired" badge on cards and the job page.
- [x] Expired jobs are left out of recommendations.
- [x] Expired jobs are never deleted; user-managed fields stay unchanged.
- [x] Tests for the expiry rule.

## 16.7 Documentation

- [x] `COLLECTION_STRATEGY.md`: move the three sources from "Planned" to verified implementation status, with mapping decisions.
- [x] `DATA_MODEL.md` and `DEVELOPMENT_GUIDELINES.md`: update the `slug` union.
- [x] `ARCHITECTURE.md`: list the new adapter files.
- [x] `README.md`: supported sources.

## 16.8 Validation

- [x] Each new source collects jobs in a real Chromium browser from the local production preview (CORS and CSP). _(2026-12-01: all five sources HTTP 200, 500 jobs found, no console errors)_
- [x] Each new source collects jobs on the Netlify deploy. _(PR #2 deploy preview, 2026-12-01: Jobicy, Remotive and Arbeitnow HTTP 200, collected, no app console errors)_
- [x] A failing new source does not stop the other sources.
- [x] Remotive is requested at most once per 6 hours across automatic and manual runs.
- [x] TypeScript, ESLint, Prettier, unit, browser and E2E tests pass; production build succeeds.

**Milestone complete when:** The three sources collect real jobs on Netlify, respect their rate limits and attribution terms, and expired jobs are marked.

---

# 17. M16 — Server-Relayed Job Sources (Himalayas, Working Nomads)

**Goal:** Collect jobs from Himalayas through a small Netlify Function, because its API blocks browser requests. Working Nomads is not integrated (D25, rejected).

**Dependencies:** M15. Backend component approved by the user on 2026-12-01 (D22); Himalayas API documentation and terms re-checked before implementation (`COLLECTION_STRATEGY.md` §4.8).

**Why a function is needed (verified 2026-12-01):** the same `fetch` that works in Node.js (`test.js`, `test-working-nomads.js`) fails in Chromium with _"blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource"_. Node.js does not enforce CORS; browsers do. Himalayas' API documentation also states that browser-side requests are blocked and calls must come from a backend.

| Source         | Endpoint                                          | Page size | Terms                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Himalayas      | `https://himalayas.app/jobs/api` (cursor paging)  | 20        | Documented public API; commercial use allowed; link to the job on Himalayas; `applicationLink` unchanged for Apply; do not pass jobs on to other job boards; remove expired jobs; cache responses (cached ≥ 1 h upstream) |
| Working Nomads | `https://www.workingnomads.com/api/exposed_jobs/` | 36 jobs   | **Undocumented** endpoint; no API terms found; site terms forbid using the service "to build a competitive product or service" (D25)                                                                                      |

## 17.1 Job Feed Function (D22, D23)

- [x] Netlify Function `netlify/functions/job-feed.ts` (web-standard `Request → Response`), route `/api/feeds/:source` via `config.path`.
- [x] Fixed allowlist: only `himalayas`; every other value returns 404. Upstream URLs and parameters are hard-coded: the function is not an open proxy and accepts no URL, query or body from the client.
- [x] GET only; no cookies, no candidate data, no keywords are sent (filtering stays local), so the function learns nothing about the user.
- [x] Himalayas: follow `nextCursor` for up to 5 pages (100 jobs) per call, sequentially; stop early on an empty page.
- [x] Validate that each upstream response is JSON of the expected shape; return 502 with a short reason otherwise. Pass through 429 with `Retry-After`.
- [x] Upstream timeout (15 s per request) and a response size limit.
- [x] `Netlify-CDN-Cache-Control: public, durable, max-age=1800` on success, so all visitors share one upstream walk per 30 minutes and listings stay at most ~1.5 h old (Himalayas caches ≥ 1 h itself); errors are not cached.
- [x] Unit tests for the handler with mocked upstream responses (allowlist, paging, errors, headers).

## 17.2 Local Development, Preview and Tests

- [x] A Vite plugin serves `/api/feeds/*` from the same handler in `vite dev` and `vite preview`, so local runs and E2E behave like Netlify without `netlify dev`.
- [x] E2E tests mock `/api/feeds/**` like the other feeds; they never reach the live sites.

## 17.3 Deployment

- [x] `netlify.toml`: functions directory and Node version for functions.
- [x] CI deploy steps pass `--functions netlify/functions` (deploys currently upload only `build` with `--no-build`); verify the function is bundled. _(`netlify functions:build` with the CI's CLI 27.20.1: one function, `job-feed`, route `/api/feeds/:source`, Node.js 24; the spec moved out of the folder because every file there is deployed)_
- [x] Type-check and lint the function in CI.
- [x] Verify on the deploy preview: `/api/feeds/himalayas` returns jobs, the second request is served from the CDN cache, unknown sources return 404, the SPA fallback does not shadow `/api/feeds/*`. _(PR #2 preview, 2026-12-01: 100 jobs; `"Netlify Durable"; hit` then `"Netlify Edge"; hit`, ttl ≈ 30 min; `workingnomads` 404; client `?url=` ignored; CI smoke test passed)_

## 17.4 Himalayas Adapter

- [x] Slug `himalayas`; catalog entry (`JSON_API` via relay, enabled by default, minimum interval 60 minutes).
- [x] Adapter fetches `/api/feeds/himalayas` (same origin; no CSP change).
- [x] Map `title`, `companyName`, `description` (sanitized HTML), `locationRestrictions` (empty list = worldwide), `employmentType`, `seniority`, `minSalary`/`maxSalary`/`currency`/`salaryPeriod`, `categories` (skill detection), `pubDate`/`expiryDate` (Unix seconds).
- [x] `externalId` is `guid`; `applicationUrl` is `applicationLink`, unchanged (Himalayas terms).
- [x] Fixture and adapter tests.

## 17.5 Expired Jobs Hidden from Discovery (D24)

- [x] Discover hides expired jobs by default, with a "Show expired jobs" filter; saved jobs and applications always stay visible.
- [x] Expired jobs are never deleted (data-integrity rule); this meets Himalayas' "remove expired jobs" for what the user sees.

## 17.6 Working Nomads

Not integrated: rejected by the user on 2026-12-01 (D25).

## 17.7 Documentation

- [x] `TECH_STACK.md`, `ARCHITECTURE.md`: the app is still local-first; one stateless relay function exists, holds no data and no secrets.
- [x] `COLLECTION_STRATEGY.md` §2.2, §4.8 and §12; `DATA_MODEL.md` slugs; `README.md` sources and local development.

## 17.8 Validation

- [x] Himalayas collects jobs in Chromium from the local production preview through the relay. _(2026-12-01: relay returned 100 unique jobs; full run found 415 jobs; the browser never contacted himalayas.app; no console errors)_
- [x] Himalayas collects jobs on the Netlify deploy preview. _(416 jobs found in one run; browser contacted only the preview origin and the CORS-enabled feeds; Apply uses `applicationLink`; no app console errors)_
- [x] Function failures, 404s and 429s show as a source error and never stop other sources.
- [x] All checks pass; production build and function bundle succeed.

**Milestone complete when:** Himalayas jobs are collected through the relay in production, cached for an hour, with no user data leaving the browser.

---

# 18. M17 — Company Job Boards (Greenhouse, Lever, Ashby)

**Status:** Completed and verified on the PR #3 deploy preview. D27–D31 approved by the user on 2026-12-01.

**Goal:** Collect jobs directly from the career boards of companies the user chooses, through the public job-board APIs of Greenhouse, Lever and Ashby, without a backend and without API keys.

**Dependencies:** M16. Approved by the user on 2026-12-01 (D27–D31).

**Verified on 2026-12-01** (`curl` with an `Origin` header, then re-verified in Chromium from the local production preview: all three readable, no CSP errors):

| Source     | Endpoint (one request per company)                                              | CORS                             | What the provider documents                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Greenhouse | `https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true`          | `Access-Control-Allow-Origin: *` | Public JSON "to build careers pages"; "Requests may be rate limited", no numbers; no terms, attribution or caching rules found                                                                                                                                         |
| Lever      | `https://api.lever.co/v0/postings/{site}?mode=json`                             | `Access-Control-Allow-Origin: *` | "designed to help you create a job site"; published postings "may be scraped by third parties"; send applicants to the Lever page (`hostedUrl`/`applyUrl`). The README lists cross-origin requests from other sites as unsupported, but Chromium read it on 2026-12-01 |
| Ashby      | `https://api.ashbyhq.com/posting-api/job-board/{name}?includeCompensation=true` | `Access-Control-Allow-Origin: *` | Data for "your careers page"; `isListed: false` means "only available via direct link"; responses can reach ~3 MB per company; no rate limits or terms found                                                                                                           |

Sources (2026-12-01): `docs.greenhouse.io/job-board.html`, `github.com/lever/postings-api`, `developers.ashbyhq.com/docs/public-job-posting-api`. None of the three publishes API terms of service; the plan stays conservative (low request rate, link back to the company's own page, no redistribution).

**Not in M17:** SmartRecruiters (the list endpoint has no description, so one extra request per job would be needed, and its docs warn that keyed access exposes internal postings). Workable (no working per-company URL found yet).

## 18.1 Company List per Source (D27, D28)

- [x] Add `greenhouse`, `lever` and `ashby` to `JOB_SOURCE_SLUGS` (append only).
- [x] Add optional `companies: { token: string; name: string }[]` to `jobSourceSchema.configuration`. Optional and not indexed: no Dexie migration; old records and old backups stay valid.
- [x] `token` is validated with a strict pattern (letters, digits, `-`, `_`, `.`; max 100) before it is placed in a URL path, and encoded with `encodeURIComponent`.
- [x] At most 25 companies per source (D28).
- [x] Catalog entries: `JSON_API`, disabled by default, `minIntervalMinutes: 60`, and a `companyBoard` entry (API URL builder + board URL example) that marks a source as company-based.
- [x] Confirm `ensureDefaults` seeds the new sources without touching existing settings; backups before M17 import, backups after M17 include the company lists. _(test in `backup.spec.ts`)_
- [x] Add the three API origins to CSP `connect-src` in `vite.config.ts`.

## 18.2 Manage Companies on the Sources Page

- [x] The source card of a company-board source shows its companies with add and remove.
- [x] Adding a company asks for the board name (e.g. `gitlab`) and a display name, with a hint on where to find the token in the board URL (`job-boards.greenhouse.io/{token}`, `jobs.lever.co/{site}`, `jobs.ashbyhq.com/{name}`).
- [x] On add, one request checks the board exists: 404 → "Greenhouse has no public job board named …"; other errors are shown and the company is not saved.
- [x] A source with no companies cannot be turned on ("Add at least one company before turning on …"), is never collected while its list is empty (`isCollectable`), and is not enabled automatically. The card says "Add a company to collect its jobs".
- [x] Component tests for add, validation errors and remove. _(`SourceCard.svelte.spec.ts`, model tests in `manage-sources.spec.ts`)_

## 18.3 Multi-Company Collection

- [x] Adapters request companies one at a time (no parallel burst) and stop on abort.
- [x] A failing company does not stop the others: the source result is `PARTIAL` with one error per failed company (name + reason); `FAILED` only if every company fails.
- [x] `429` stops the remaining companies of that source for this run; the skipped companies are named in a second error. (`Retry-After` is honoured by the shared retry logic up to 30 s.)
- [x] Keywords, locations and max results are applied locally, as for the other feeds.
- [x] Tests: all succeed, some fail (`PARTIAL`), all fail, 429, abort.

## 18.4 Greenhouse Adapter

- [x] Map `title`, `location.name`, `content` (HTML-escaped: decode entities, then sanitize), `first_published` (fallback `updated_at`) as published date, `absolute_url` → `applicationUrl`, `id` → `externalId`, `departments`/`offices` names for skill detection.
- [x] Company name: `company_name` when present, otherwise the user's display name.
- [x] Work mode from the location text ("Remote" etc.) with the existing normalizer; no salary (only in the per-job `pay_transparency` call, not requested).
- [x] Recorded fixture and adapter tests.

## 18.5 Lever Adapter

- [x] Map `text` (title), `categories.location`/`allLocations`, `categories.commitment` (employment type), `workplaceType` (work mode), `description` + `lists` + `additional` (sanitized HTML), `createdAt` (ms), `salaryRange` (`min`/`max`/`currency`/`interval`) when present.
- [x] `applicationUrl` is `hostedUrl` (Lever asks to send applicants to the Lever page). `externalId` is `id`. Company name is the user's display name.
- [x] Recorded fixture and adapter tests.
- [x] **Gate passed (2026-12-01):** Chromium reads Lever from the app origin. If Chromium blocks Lever (README says cross-origin is unsupported), Lever is dropped from M17 and recorded under Known Limitations; it is not routed through the relay without a separate decision (D31).

## 18.6 Ashby Adapter

- [x] Skip postings with `isListed: false` (D29).
- [x] Map `title`, `location` + `secondaryLocations`, `employmentType` (`FullTime`, `PartTime`, `Contract`, `Intern`, `Temporary`), `workplaceType`/`isRemote`, `descriptionHtml` (sanitized), `publishedAt`, `compensation` summary components when `shouldDisplayCompensationOnJobPostings` is true.
- [x] `applicationUrl` is `jobUrl` (Ashby-hosted page). `externalId` is `id`.
- [x] Responses up to ~3 MB: parsed once; raw data is stored without `descriptionHtml`/`descriptionPlain`, as for the other sources.
- [x] Recorded fixture and adapter tests.

## 18.7 Documentation

- [x] `COLLECTION_STRATEGY.md`: new §4.9 (company boards, endpoints, mapping, the absence of published terms, company configuration); §2.2 status.
- [x] `DATA_MODEL.md`: slugs and `configuration.companies`.
- [x] `ARCHITECTURE.md`: new adapter files. `README.md`: supported sources and how to add a company.
- [x] `IMPLEMENTATION_PLAN.md` Phase 16 acceptance criteria.

## 18.8 Validation

- [x] Each of the three sources collects real jobs in Chromium from the local production preview (CORS and CSP), with at least two companies each. _(2026-12-01, added through the Sources page: GitLab 242 + Airbnb 192, Spotify 103 + Palantir 299, Ramp 181 + Notion 177; run COMPLETED; no console errors)_
- [x] Each collects on the Netlify deploy preview. _(PR #3 preview, 2026-12-01: GitLab 242, Spotify 103, Ramp 181 jobs, all ACTIVE; the browser contacted only the preview origin and the CORS-enabled APIs; Discover 103 of 940 by default; 1 recommendation at ≥ 85; no console errors)_
- [x] One bad company token yields `PARTIAL`, never stops other companies or sources. _(adapter tests; an unknown board is also refused on add, verified in Chromium)_
- [x] TypeScript, ESLint, Prettier, unit, browser and E2E tests pass; production build succeeds.

**Milestone complete when:** The user can add companies by board name, and their jobs from Greenhouse, Lever (if Chromium allows it) and Ashby are collected locally and on Netlify, one request per company, failures isolated per company.

---

# 19. M18 — Role-Aware Matching

**Goal:** Stop recommending jobs whose title is not one of the user's target roles, stop soft skills from counting as a shared skill, and let Discover show only jobs matching the target roles.

**Dependencies:** M17. Requested and approved by the user on 2026-12-01 (D33–D34), after developer CVs were recommended sales, finance and marketing jobs from the company boards.

**Cause found (2026-12-01):** the job title was never compared (target roles were stored but unused), and soft skills such as Communication counted as a shared skill. 153 of 194 non-engineering listings from Spotify and Ramp had at least one recognised skill.

## 19.1 Title Match (D33)

- [x] `findMatchingRole(title, targetRoles)` in `entities/job`: all words of a role appear in the title; front/back/full stack spellings unified; developer/engineer/programmer/dev/SWE one family; seniority and filler words ignored. Tests with real titles.
- [x] Matching: a title matching none of the target roles (Job Preferences) is an exclusion reason; a match adds a positive reason. Score unchanged. No change without target roles.
- [x] `MATCHING_VERSION` 1.1.0, so every stored result is recalculated.

## 19.2 Soft Skills (D34)

- [x] Communication, Leadership, Teamwork and Problem Solving are marked `soft` in the skill vocabulary (`isSoftSkill`).
- [x] Recommendations require at least one shared non-soft skill. Soft skills still count in the skills score.

## 19.3 Discover Filter

- [x] "Match my target roles" filter (`?roles=1`) with the same title match; disabled, with a hint to Preferences, while no target roles exist.
- [x] Query tests (URL round trip, filter with and without target roles).

## 19.4 Documentation and Validation

- [x] `MATCHING_RULES.md` §20.1 and new §20.2.
- [x] Real Chromium check (local preview, GitLab + Spotify + Ramp boards, a developer profile with soft skills): 57 recommendations without target roles, mostly non-engineering; 3 with "Software/Frontend/Fullstack/Backend Developer", all developer roles. Discover: 940 jobs, 100 with the role filter. No console errors.
- [x] TypeScript, ESLint, Prettier, unit, browser and E2E tests pass; production build succeeds.

## 19.5 Discover Shows Only Fitting Jobs; Excellent Matches Only (D35, D36; version 1.2.0)

Requested by the user on 2026-12-01: Discover should show only jobs that fit the CV and preferences, Recommendations only very strong matches.

- [x] Without target roles in Preferences, the parts of the CV headline are used (`resolveTargetRoles`).
- [x] A developer/engineer title naming one of the candidate's technical skills fits too (`matchJobTitle`), so "Senior Svelte Developer" is not hidden from a Svelte developer.
- [x] Discover filters by default (title fit + no exclusion reason; acted-on jobs always shown); "Only jobs that fit my target roles and preferences" is visible above the filters and can be turned off (`?roles=0`); the empty state offers "Show all jobs". Saved jobs are never filtered.
- [x] Default minimum recommendation score 85 (no preferences, and the Preferences form default). Saved preferences keep their value.
- [x] E2E tests that need every job open `/discover?roles=0`; the preferences test checks that an excluded job is hidden by default.
- [x] Real Chromium check (GitLab + Spotify + Ramp, profile with headline only): Discover 103 of 940 jobs, all software roles; 940 with the filter off; 1 recommendation at ≥ 85 (100%). No console errors.
- [x] All checks pass.

**Milestone complete when:** Discover shows only fitting jobs by default and Recommendations only excellent matches, with target roles from Preferences or the CV headline.

---

# 20. M19 — Adzuna (Proposal, Requires a Change to D22)

**Status:** Proposal only. Not planned in detail until the user approves D32.

- Adzuna requires `app_id` and `app_key`. The key must not ship in frontend code (`CLAUDE.md` §9), so the request goes through the job feed relay with the key in a Netlify environment variable. **This changes D22** ("the function holds no secrets") and needs explicit approval.
- Unlike the other relay sources, Adzuna is a search API (`what`, `where`, country): sending the user's keywords to the relay changes the "no user data reaches the function" rule (D22). Alternative that keeps D22's privacy rule: relay only fixed, non-personal queries (e.g. a fixed category per country) and filter locally.
- Terms (`developer.adzuna.com/docs/terms_of_service`, read 2026-12-01): "Personal job search" is a permitted use; each displayed job must carry an "Adzuna" label linked to adzuna.co.uk (at least 116 × 23 px); remove all Adzuna data if access ends; limits are shown in the account, not published.
- Country coverage: not listed on the pages read; to verify in the interactive docs. Indonesia is believed **not** supported, which limits value for local (Indonesian) jobs.

---

# 21. Cross-Phase Requirements

These requirements apply throughout development.

## Code Quality

- [ ] Follow the agreed architecture.
- [ ] Use Svelte 5 runes where appropriate.
- [ ] Use TypeScript consistently.
- [ ] Avoid unnecessary `any`.
- [ ] Use Zod for external and imported data validation.
- [ ] Keep business logic outside UI components.
- [ ] Reuse existing components and utilities.
- [ ] Avoid duplicated business logic.
- [ ] Avoid unnecessary dependencies.

## Data Integrity

- [ ] Preserve user-managed data.
- [ ] Validate before persistence.
- [ ] Handle database failures.
- [ ] Use migrations for schema changes.
- [ ] Prevent duplicate jobs.
- [ ] Protect import operations.
- [ ] Never silently discard user data.

## Collection Safety

- [ ] Respect source terms and technical restrictions.
- [ ] Do not bypass CAPTCHA.
- [ ] Do not bypass authentication.
- [ ] Do not bypass rate limits.
- [ ] Do not use unauthorized scraping.
- [ ] Do not expose secrets.
- [ ] Isolate source failures.
- [ ] Report real collection results.

## User Experience

- [ ] Provide loading states.
- [ ] Provide empty states.
- [ ] Provide error states.
- [ ] Provide actionable error messages.
- [ ] Keep navigation consistent.
- [ ] Support responsive layouts.
- [ ] Avoid blocking the entire application when one integration fails.

---

# 22. Task Execution Rules for Claude Code

## One Task at a Time

Claude Code should work on a small group of closely related tasks at a time.

Do not implement an entire milestone in one operation unless explicitly requested.

## Before Editing

- [ ] Read the relevant documentation.
- [ ] Inspect existing implementation.
- [ ] Identify affected files.
- [ ] Check dependencies.
- [ ] Identify possible contract conflicts.
- [ ] Define completion criteria.

## After Editing

- [ ] Run relevant tests.
- [ ] Run TypeScript checks.
- [ ] Run linting.
- [ ] Verify affected functionality.
- [ ] Fix introduced errors.
- [ ] Update relevant documentation.
- [ ] Update this checklist.

## Checklist Rules

1. Only mark tasks complete after actual implementation.
2. Do not mark a task complete merely because code was generated.
3. If a task is blocked, leave it unchecked and explain why.
4. If a task is partially complete, describe the remaining work.
5. Do not delete unfinished tasks to make progress appear higher.
6. Do not silently change the project scope.
7. Keep this file synchronized with the actual implementation.

## Completion Report

After completing a task, provide:

### Completed Tasks

List the tasks actually completed.

### Files Changed

List created, modified, and deleted files.

### Validation

Report test, type check, lint, and build results.

### Remaining Issues

List incomplete work, limitations, and blockers.

### Next Recommended Task

Identify the next logical unchecked task.

---

# 23. Current Development State

Update this section as implementation progresses.

| Item                      | Status      |
| ------------------------- | ----------- |
| Project setup             | In progress |
| Design system             | Completed   |
| Database                  | Not started |
| Candidate profile         | Not started |
| CV management             | Not started |
| Source adapters           | Not started |
| Job collection            | Not started |
| Job discovery             | Not started |
| Matching engine           | Not started |
| Saved jobs                | Not started |
| Application tracking      | Not started |
| Dashboard                 | Not started |
| Preferences and settings  | Not started |
| Import/export             | Not started |
| Testing and stabilization | Not started |
| Deployment                | Not started |

**Status values:** Not started, In progress, Blocked, Completed.

Update the status table based on actual implementation progress, not estimates.

## Decision Log

Rulings made where the specification documents disagree or leave a gap. Each one names what was
chosen and why; tell Claude Code if any should be reversed.

| ID  | Decision                                                                                                                                                                                                                                                   | Why                                                                                                                                                                                                                                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | All milestones M1–M14 run in one autonomous execution. Deployment, paid resources, a backend and destructive operations still stop for approval.                                                                                                           | `prompt.md` §7/§17 and `AUTONOMOUS_WORKFLOW.md` give up-front approval to continue; `CLAUDE.md` §5.2 asked to stop after every phase.                                                                                                              |
| D2  | FSD layers live in `src/lib/<layer>`.                                                                                                                                                                                                                      | `COMPONENTS.md` §3–4 and `DEVELOPMENT_GUIDELINES.md` §4.5 place them there; `ARCHITECTURE.md` §3 shows `src/<layer>`. Layer rules are identical in both.                                                                                           |
| D3  | Cross-slice imports use Node subpath aliases (`#shared/ui`, `#entities/job`, …) that resolve only to a slice's `index.ts`.                                                                                                                                 | SvelteKit 3 removed `$lib` and deprecates `kit.alias`, so the `$pages/...` / `$lib/...` examples in the docs cannot be used as written.                                                                                                            |
| D4  | Routes: `/`, `/discover`, `/jobs/[id]`, `/recommendations`, `/saved`, `/applications`, `/cv`, `/preferences`, `/sources`, `/sources/history`, `/settings`.                                                                                                 | `JOB_FINDER_APP_FLOW.md` §6 is the navigation authority; `ARCHITECTURE.md` §4.1 and `COMPONENTS.md` §4 list different paths. Collection History has no sidebar item in `DESIGN.md`, so it is nested under Sources.                                 |
| D5  | Svelte component files are PascalCase.                                                                                                                                                                                                                     | `CLAUDE.md` §7.4, `COMPONENTS.md` and `DEVELOPMENT_GUIDELINES.md` §8; `ARCHITECTURE.md` §13 says kebab-case.                                                                                                                                       |
| D6  | Component tests run in Vitest browser mode (`vitest-browser-svelte`, real Chromium), not Testing Library + jsdom.                                                                                                                                          | It is the existing project configuration, which `TESTING.md` §3 lets take precedence.                                                                                                                                                              |
| D7  | Icons come from `@lucide/svelte`.                                                                                                                                                                                                                          | `lucide-svelte` (named in `TECH_STACK.md`) is the Svelte 4 package; `@lucide/svelte` is the same library for Svelte 5.                                                                                                                             |
| D8  | Inter is self-hosted through `@fontsource-variable/inter`.                                                                                                                                                                                                 | `DESIGN.md` requires Inter; a font CDN would send requests to a third party.                                                                                                                                                                       |
| D9  | The sidebar omits the "Pro Subscription" card and the logout button. The version badge shows the real package version and the Recommendations badge the real count. The bell links to Collection History and the help icon to Settings.                    | Payments and authentication are out of scope (`PRD.md` §4.2) and fabricated numbers are forbidden. The "AI Career Engine" subtitle is kept from `DESIGN.md` although the MVP has no AI features.                                                   |
| D10 | The UI follows the text of `DESIGN.md`; light theme only.                                                                                                                                                                                                  | No Stitch/Figma file or link exists in the repository, so pixel-level comparison against the original design was not possible.                                                                                                                     |
| D11 | Matching weights are Skills 35, Experience 20, Location 20, Employment type 15, Salary 10.                                                                                                                                                                 | `MATCHING_RULES.md` is the matching authority; `TECH_STACK.md` §12 and `JOB_FINDER_APP_FLOW.md` §5 list a different table (Education/Language).                                                                                                    |
| D12 | All domain data, including source configuration and job preferences, is stored in IndexedDB. localStorage holds only UI and application settings.                                                                                                          | `DATA_MODEL.md` §1.2 and `prompt.md` §3; `PRD.md` §8 lists sources and preferences under localStorage.                                                                                                                                             |
| D13 | CV files are limited to 10 MB and must match the PDF or DOCX file signature, not only the extension and MIME type.                                                                                                                                         | No document defines the limit (`ERROR_HANDLING.md` §7 only requires one); 10 MB covers text CVs with images. The signature check follows "never assume a file is safe because of its extension".                                                   |
| D14 | `CandidateProfile` gained optional `links`, `certifications` and `projects`. Projects are kept apart from work experience.                                                                                                                                 | `PRD.md` §6.3 and `JOB_FINDER_APP_FLOW.md` require them; `DATA_MODEL.md` did not list them. Optional, non-indexed fields need no database migration. Separate projects keep personal work from counting as employment (`MATCHING_RULES.md` §5.3).  |
| D15 | CV parsing is rule-based (section headings, date ranges, contact patterns and a skill vocabulary in `entities/skill`), for English and Indonesian CVs.                                                                                                     | Deterministic and local; no CV data leaves the browser and AI is out of scope. Unrecognised layouts yield fewer suggestions, never invented ones, and every suggestion is reviewed before saving.                                                  |
| D16 | Backups are ZIP files made with `fflate` (backup.json + original CV files, stored uncompressed). A JSON-only export exists and is labelled as excluding CV files. Import merges and never deletes.                                                         | DATA_MODEL.md §12.2 asks for ZIP to include CV files; ZIP reading and writing is not trivial to hand-roll safely, and `fflate` is small, dependency-free and browser-ready (TECH_STACK.md: dependencies only for a concrete requirement).          |
| D17 | Hosting moved from Cloudflare Pages to Netlify. GitHub Actions runs all checks and deploys with the Netlify CLI: previews for pull requests, production for `main`, only after checks pass.                                                                | Requested by the user on 2026-11-27. Deploying from Actions guarantees that only the tested build ships; Netlify Git builds stay off to avoid a second, unchecked build.                                                                           |
| D18 | M15 adds Jobicy, Arbeitnow and Remotive. Himalayas and Working Nomads are not added.                                                                                                                                                                       | Requested by the user on 2026-12-01. All three send `Access-Control-Allow-Origin: *` and publish free APIs; Himalayas and Working Nomads send no CORS header and would need a backend or proxy, which is not approved.                             |
| D19 | Sources can declare a minimum interval between requests (Jobicy 60 min, Arbeitnow 60 min, Remotive 6 h), enforced for manual and automatic runs.                                                                                                           | The app-wide interval defaults to 30 minutes; Remotive allows about 4 requests a day and Jobicy one automated pass per hour. A per-source limit respects them without slowing the other sources.                                                   |
| D20 | Jobicy and Remotive are enabled by default; Arbeitnow is disabled by default.                                                                                                                                                                              | Arbeitnow lists mostly on-site jobs in Germany (about 10% remote in a 2026-12-01 sample), often in German; users who want them can turn it on.                                                                                                     |
| D21 | Arbeitnow listings keep the city only; the country is not inferred.                                                                                                                                                                                        | The API gives only a city name. Assuming Germany would be a guess and could make eligibility look known when it is not.                                                                                                                            |
| D22 | **Approved by the user on 2026-12-01.** A single Netlify Function relays job APIs that block browser requests. The app stays local-first: the function is stateless, stores nothing, holds no secrets and receives no user data.                           | Browsers enforce CORS and Himalayas sends no CORS header; its documentation says to call it from a backend or serverless function. A same-origin relay is the smallest server component that works and runs on the existing Netlify hosting (D17). |
| D23 | The relay accepts only a fixed list of sources with hard-coded upstream URLs and caches successful responses on the Netlify CDN for 30 minutes (`durable`); errors are never cached.                                                                       | An open proxy could be abused to reach any site. Himalayas caches its responses for an hour or more, so 30 minutes adds little delay (listings at most ~1.5 h old) while keeping upstream traffic to two walks per hour for all users.             |
| D24 | Expired jobs are hidden from Discover by default (a filter shows them); they are never deleted, and saved or applied jobs stay visible.                                                                                                                    | Himalayas' terms ask to remove expired jobs; deleting would break the data-integrity rules and user-managed fields.                                                                                                                                |
| D25 | **Rejected by the user on 2026-12-01.** Working Nomads is not integrated.                                                                                                                                                                                  | Its endpoint is public but undocumented, no API terms exist, and its site terms forbid using the service to build a competitive product; it holds only ~36 jobs.                                                                                   |
| D26 | When a Himalayas listing is merged into a job first collected from another source (same company, title and known location), the job keeps that source's apply link; the Himalayas listing stays linked under Sources.                                      | Merging never overwrites existing job data (`CLAUDE.md` §8). Jobs created from Himalayas always use `applicationLink` unchanged, as its terms require. Revisit if the terms are read to cover merged listings.                                     |
| D27 | **Approved by the user on 2026-12-01.** Greenhouse, Lever and Ashby are three sources whose settings hold a list of companies (board token + display name) chosen by the user.                                                                             | Each API covers one company. An optional `configuration.companies` field needs no migration and keeps the per-source health, interval and toggle model unchanged.                                                                                  |
| D28 | **Approved by the user on 2026-12-01.** At most 25 companies per source, requested one at a time, at most one pass per hour; one failing company makes the run `PARTIAL`, not `FAILED`.                                                                    | No provider publishes rate limits or terms; a low, sequential rate is the conservative reading.                                                                                                                                                    |
| D29 | **Approved by the user on 2026-12-01.** Ashby postings with `isListed: false` are not collected.                                                                                                                                                           | Ashby documents that such listings "should only be available via direct link".                                                                                                                                                                     |
| D30 | **Approved by the user on 2026-12-01.** Apply links point to the provider-hosted job page (Greenhouse `absolute_url`, Lever `hostedUrl`, Ashby `jobUrl`).                                                                                                  | Lever asks to send applicants to its hosted page; the hosted pages carry the company's own apply flow.                                                                                                                                             |
| D31 | **Approved by the user on 2026-12-01.** If Chromium blocks Lever, it is dropped from M17 rather than routed through the relay.                                                                                                                             | Relaying user-chosen company tokens would turn the fixed-allowlist relay (D23) into a partly open one; that needs its own decision.                                                                                                                |
| D32 | **Proposed.** Adzuna (M19) would make the relay hold an API key, changing D22.                                                                                                                                                                             | The key must stay out of frontend code; Adzuna's terms permit personal job search with attribution.                                                                                                                                                |
| D33 | **Approved by the user on 2026-12-01.** When target roles are set, a job title that matches none of them is an exclusion reason: the job is not recommended, its score is unchanged, and it stays in Discover.                                             | A deterministic, explainable title check (MATCHING_RULES.md §20.2) fixes developer CVs being recommended sales and finance jobs. A hard filter instead of a score category keeps the documented weights (D11) unchanged.                           |
| D34 | **Approved by the user on 2026-12-01.** Soft skills (Communication, Leadership, Teamwork, Problem Solving) do not satisfy the "at least one shared skill" rule for recommendations.                                                                        | Every profession lists them, so sharing one says nothing about fit. They still count in the skills score.                                                                                                                                          |
| D35 | **Approved by the user on 2026-12-01.** The default minimum recommendation score is 85 (Excellent match) instead of 70.                                                                                                                                    | The user wants Recommendations to hold only very strong matches. Stored preferences keep their own value; nothing is migrated.                                                                                                                     |
| D36 | **Approved by the user on 2026-12-01.** Discover shows by default only jobs that fit: title matches a target role (Preferences, otherwise the CV headline) or names a technical CV skill, and no preference excludes it. A visible switch shows every job. | The user wants Discover limited to jobs that fit the CV and preferences. Jobs are never deleted, acted-on jobs stay visible, and the switch keeps every collected job reachable.                                                                   |

## Known Limitations

- The original Stitch/Figma designs were not available; see D10.
- Himalayas is collected through a server-side relay because its API sends no CORS header (D22–D23). Working Nomads is not integrated (D25).
- Greenhouse, Lever and Ashby publish no API terms or rate limits; collection follows the conservative reading in D28/D30. Lever's README calls cross-origin requests unsupported although they work today; if Lever starts blocking them it fails with `NETWORK_ERROR` (D31).
- Restoring a backup: source settings (including company lists) from the backup replace a source only while that source is still as seeded on this device; a source changed on this device keeps the newer local settings.
