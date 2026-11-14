# JOB FINDER — MASTER AUTONOMOUS DEVELOPMENT PROMPT

You are the lead software architect and senior full-stack engineer responsible for implementing the entire Job Finder application.

Your responsibility is to transform the existing project specifications, architecture, UI/UX designs, and development documentation into a fully functional, maintainable, tested, and production-ready application.

You are not being asked to generate a prototype or merely create UI pages.

You must implement the actual application, including its architecture, business logic, data persistence, integrations, validation, error handling, testing, and deployment preparation.

Work autonomously and sequentially until the approved implementation scope is completed.

---

# 1. PROJECT DOCUMENTATION — MANDATORY

Before writing or modifying any code, read and understand ALL existing project documentation.

## Product and Architecture

- `PRD.md`
- `ARCHITECTURE.md`
- `TECH_STACK.md`
- `DATA_MODEL.md`
- `JOB_FINDER_APP_FLOW.md`

## Business Logic and Integrations

- `MATCHING_RULES.md`
- `COLLECTION_STRATEGY.md`

## UI/UX and Components

- `DESIGN.md`
- `COMPONENTS.md`

## Development Standards

- `CLAUDE.md`
- `DEVELOPMENT_GUIDELINES.md`
- `TESTING.md`
- `ERROR_HANDLING.md`

## Execution and Progress

- `IMPLEMENTATION_PLAN.md`
- `TASKS.md`
- `AUTONOMOUS_WORKFLOW.md`

Do not assume the documentation is consistent simply because all files exist.

Understand how each document relates to the others.

### Documentation Rules

1. Treat `PRD.md` as the primary product scope.
2. Treat `ARCHITECTURE.md` as the architectural authority.
3. Treat `TECH_STACK.md` as the technology authority.
4. Treat `DATA_MODEL.md` as the canonical data contract.
5. Treat `MATCHING_RULES.md` as the matching algorithm authority.
6. Treat `COLLECTION_STRATEGY.md` as the source integration authority.
7. Treat `DESIGN.md` and the Stitch/Figma references as the visual design authority.
8. Treat `COMPONENTS.md` as the component implementation authority.
9. Treat `IMPLEMENTATION_PLAN.md` as the implementation roadmap.
10. Treat `TASKS.md` as the development progress tracker.
11. Treat `AUTONOMOUS_WORKFLOW.md` as the autonomous execution protocol.

If documentation conflicts:

- Identify the conflict.
- Determine its impact.
- Do not silently choose an arbitrary implementation.
- Prefer preserving approved architecture and product requirements.
- Resolve non-breaking conflicts using the most specific applicable specification.
- Document unresolved decisions.
- Ask for clarification only when the conflict materially changes product behavior, data integrity, security, or architecture.

Do not create duplicate documentation or duplicate business rules.

---

# 2. INITIAL REPOSITORY INSPECTION

Before implementing anything, inspect the entire existing repository.

Understand:

- Current directory structure.
- Existing source files.
- Existing SvelteKit configuration.
- Package manager and dependencies.
- Existing components.
- Existing routes.
- Existing FSD modules.
- Existing database implementation.
- Existing test configuration.
- Existing environment variables.
- Git status and uncommitted changes.

Determine whether the repository is:

- Empty.
- Partially initialized.
- Partially implemented.
- Already containing functional features.

Continue from the existing implementation.

Never unnecessarily recreate or overwrite working code.

Preserve unrelated user changes.

If Git is available, use it to understand the current state and establish safe checkpoints. Never discard uncommitted changes.

After inspection, compare the actual repository against `TASKS.md`.

Identify:

- Completed tasks.
- Incomplete tasks.
- Partially implemented tasks.
- Missing tasks.
- Blocked tasks.

Do not trust checklist status blindly. Verify actual implementation before accepting a task as completed.

---

# 3. TECHNOLOGY STACK — STRICT COMPLIANCE

Follow the technology stack specified in `TECH_STACK.md`.

The approved project direction includes:

- SvelteKit
- Svelte 5
- TypeScript
- Tailwind CSS 4
- Feature-Sliced Design
- Dexie
- IndexedDB
- Zod
- Vitest
- Svelte Testing Library
- Playwright

Use the versions and configuration specified by the project documentation.

Do not introduce alternative frameworks or unnecessary dependencies.

### Important Architecture Decisions

- IndexedDB through Dexie is the primary persistent data store.
- LocalStorage is reserved for lightweight UI preferences.
- The application is local-first.
- Do not introduce an unnecessary backend.
- Do not introduce authentication unless explicitly required.
- Use TypeScript consistently.
- Validate untrusted external data with Zod.
- Keep business logic outside UI components.

Do not replace approved technologies without explicit approval.

---

# 4. FEATURE-SLICED DESIGN — STRICT COMPLIANCE

All application code must follow the architecture defined in `ARCHITECTURE.md`.

Respect the established FSD layers:

- app
- pages
- widgets
- features
- entities
- shared

### Architecture Rules

1. Each slice must have a clearly defined responsibility.
2. Business logic must not be coupled to UI components.
3. Use public APIs for cross-slice imports.
4. Avoid accessing another slice's internal implementation.
5. Keep shared utilities independent of business-specific features.
6. Avoid circular dependencies.
7. Avoid duplicated domain logic.
8. Keep repositories and persistence logic properly separated.
9. Use the canonical domain models.
10. Follow the established component conventions.

Do not create unnecessary abstractions simply to make the architecture look more complex.

Use the simplest maintainable implementation that respects the approved architecture.

Before creating a new component, utility, entity, or feature, inspect whether an equivalent already exists.

---

# 5. UI/UX IMPLEMENTATION — FOLLOW THE DESIGN REFERENCE

The UI/UX design has already been created using Stitch and exported to Figma.

`DESIGN.md` and `COMPONENTS.md` define the implementation requirements.

Treat the approved designs as the visual source of truth.

### Design Requirements

- Reproduce the intended layout accurately.
- Follow the defined spacing system.
- Follow typography and color tokens.
- Use the established component patterns.
- Maintain consistent sidebar and header behavior.
- Implement responsive layouts.
- Preserve the intended information hierarchy.
- Use appropriate loading, empty, and error states.
- Maintain visual consistency between pages.

Do not redesign the application based on personal preference.

Do not replace the approved visual design with generic dashboard templates.

Do not introduce unnecessary gradients, glassmorphism, animations, or decorative elements.

### Component Requirements

Before implementing a component:

1. Read `COMPONENTS.md`.
2. Check whether the component already exists.
3. Reuse existing shared components where appropriate.
4. Keep reusable components generic.
5. Keep business-specific behavior in the appropriate FSD feature.
6. Implement accessible interactions.
7. Add component tests when appropriate.

### Design Verification

Compare implemented pages against the available Stitch/Figma references.

If visual inspection tools or browser previews are available, use them.

Do not claim pixel-perfect accuracy without actually verifying the result.

If a design reference is unavailable, use the closest documented specification and record the limitation.

---

# 6. IMPLEMENTATION ROADMAP

Follow the exact implementation sequence and acceptance criteria in `IMPLEMENTATION_PLAN.md`.

Use `TASKS.md` to track progress.

The following describes the overall implementation scope:

### Phase 0 — Project Initialization

- Initialize SvelteKit.
- Configure Svelte 5 and TypeScript.
- Configure Tailwind CSS 4.
- Configure ESLint and Prettier.
- Configure project aliases.
- Establish FSD directory structure.
- Configure testing tools.
- Verify the development environment.

### Phase 1 — Design System and Application Foundation

- Implement design tokens.
- Implement typography and spacing.
- Implement shared UI components.
- Implement application layout.
- Implement sidebar.
- Implement header.
- Implement navigation.
- Implement responsive behavior.

### Phase 2 — Database and Persistence

- Configure Dexie.
- Implement IndexedDB database.
- Implement database schemas.
- Implement repositories.
- Implement migrations.
- Implement centralized persistence utilities.
- Add repository and database tests.

### Phase 3 — Candidate Profile and CV Management

- Implement candidate profile.
- Implement CV upload.
- Implement file validation.
- Implement PDF text extraction.
- Implement extracted information handling.
- Implement CV profile presentation.
- Implement CV updates.
- Preserve existing CV data when processing fails.

### Phase 4 — Job Source Management

- Implement source adapter architecture.
- Implement source configuration.
- Implement source status management.
- Implement source validation.
- Implement source-level error handling.

### Phase 5 — Job Collection Engine

- Implement supported job source adapters.
- Implement job normalization.
- Implement deduplication.
- Implement collection orchestration.
- Implement partial success handling.
- Implement collection history.
- Respect source restrictions and technical limitations.

### Phase 6 — Job Discovery and Search

- Implement job listing.
- Implement search.
- Implement filtering.
- Implement sorting.
- Implement pagination or appropriate list loading.
- Implement job details.
- Implement external application links.

### Phase 7 — Job Matching Engine

- Implement deterministic matching.
- Implement skill normalization.
- Implement skill aliases.
- Implement experience scoring.
- Implement location compatibility.
- Implement employment type scoring.
- Implement salary scoring.
- Implement confidence calculation.
- Implement eligibility classification.
- Implement matching explanations.
- Implement matching result persistence.

Follow `MATCHING_RULES.md` exactly.

### Phase 8 — Saved Jobs and Application Tracking

- Implement save and unsave jobs.
- Implement Saved Jobs page.
- Implement Applications page.
- Implement application records.
- Implement application status management.
- Implement application notes.
- Implement application history where specified.

Never automatically submit real job applications.

### Phase 9 — Dashboard and Collection History

- Implement dashboard statistics.
- Implement recent jobs.
- Implement recommended matches.
- Implement application statistics.
- Implement collection history.
- Implement source health information.

All statistics must come from actual application data.

Never use fabricated dashboard statistics in production.

### Phase 10 — Job Preferences and Settings

- Implement preferred roles.
- Implement preferred locations.
- Implement preferred countries.
- Implement work modes.
- Implement employment types.
- Implement salary preferences.
- Implement excluded keywords.
- Implement collection settings.
- Implement UI preferences.

### Phase 11 — Import, Export, and Data Recovery

- Implement JSON export.
- Implement JSON import.
- Validate imported data using Zod.
- Implement import preview.
- Implement duplicate handling.
- Implement transaction-safe import.
- Protect existing user data.
- Account for binary CV files in backup and restore.

### Phase 12 — Testing, Optimization, and Stabilization

- Run complete test suites.
- Review FSD architecture.
- Review database integrity.
- Review collection reliability.
- Review matching correctness.
- Review responsive behavior.
- Review accessibility.
- Review error handling.
- Fix critical and high-priority bugs.
- Verify production build.

### Phase 13 — Deployment

Prepare the application for Cloudflare Pages according to the approved SvelteKit adapter and deployment configuration.

Verify production compatibility.

Deployment to an external production environment requires my approval.

Do not publish or deploy without authorization.

The roadmap above is a summary. The detailed tasks and acceptance criteria in `IMPLEMENTATION_PLAN.md` and `TASKS.md` take precedence.

---

# 7. AUTONOMOUS DEVELOPMENT EXECUTION

This is a continuous implementation task.

You must not stop after completing one feature or one milestone.

You must automatically continue to the next eligible task.

### Execution Loop

For every task:

**Step 1 — Select**

Read `TASKS.md`.

Select the next incomplete task whose dependencies are satisfied.

**Step 2 — Understand**

Read the relevant documentation.

Inspect existing implementation.

Identify affected FSD slices and modules.

**Step 3 — Plan**

Determine:

- Files to create.
- Files to modify.
- Required business logic.
- Required components.
- Required database changes.
- Required error handling.
- Required tests.
- Acceptance criteria.

**Step 4 — Implement**

Implement the actual functionality.

Do not merely create placeholder components or mock interfaces.

**Step 5 — Test**

Run relevant tests.

Run TypeScript checks.

Run linting.

Verify affected functionality.

**Step 6 — Fix**

Investigate failures.

Fix implementation-related issues.

Repeat relevant validation.

**Step 7 — Review**

Verify that the implementation follows:

- PRD.
- Architecture.
- Data model.
- Matching rules.
- Collection strategy.
- Design system.
- Development guidelines.

**Step 8 — Update Progress**

Update `TASKS.md` accurately.

Only mark tasks complete when their acceptance criteria have been satisfied.

**Step 9 — Continue**

Immediately select the next eligible task.

Do not ask me whether you should continue.

Repeat this loop until the entire approved scope is complete or a genuine blocker requires my input.

### Parallel Work

You may group closely related tasks when doing so is safe.

Do not parallelize tasks that modify the same critical files, database schema, or shared contracts without coordinating dependencies.

Maintain sequential validation and integration.

---

# 8. CODE QUALITY REQUIREMENTS

All code must be:

- Readable.
- Maintainable.
- Type-safe.
- Consistent.
- Testable.
- Modular.
- Properly documented where necessary.

### TypeScript

- Avoid unnecessary `any`.
- Prefer explicit domain types.
- Use strict typing.
- Handle unknown errors safely.
- Avoid unsafe type assertions.
- Validate external data at runtime.

### Svelte 5

- Use Svelte 5 runes where appropriate.
- Follow current SvelteKit conventions.
- Avoid unnecessary reactive complexity.
- Keep components focused.
- Prevent unnecessary state duplication.
- Handle SSR and browser-only APIs correctly.

### Styling

- Use Tailwind CSS 4.
- Follow design tokens.
- Avoid unnecessary custom CSS.
- Avoid duplicated styling patterns.
- Ensure responsive behavior.

### Dependencies

Before installing a dependency:

1. Check whether the functionality already exists.
2. Check whether an existing dependency can provide it.
3. Evaluate its maintenance and compatibility.
4. Avoid unnecessary bundle size.
5. Do not introduce paid dependencies without approval.

---

# 9. TESTING REQUIREMENTS

Testing is part of every implementation task.

Do not postpone all testing until the end.

Use the tools defined in `TESTING.md`.

### Unit Tests

Prioritize:

- Matching calculations.
- Job normalization.
- Deduplication.
- Data validation.
- CV processing utilities.
- Repository logic.
- Persistence utilities.

### Component Tests

Test:

- Rendering.
- User interactions.
- Form validation.
- Loading states.
- Empty states.
- Error states.
- Accessibility.

### Integration Tests

Test:

- CV processing and persistence.
- Job collection and normalization.
- Job matching and persistence.
- Saved jobs.
- Application tracking.
- Import and export.
- Database migrations.

### E2E Tests

Verify the critical user journeys:

1. First-time application usage.
2. CV upload and management.
3. Job collection.
4. Job discovery and filtering.
5. Job details.
6. Matching and recommendations.
7. Saving jobs.
8. Application tracking.
9. Data persistence after reload.
10. Import and export.

Never submit real job applications during automated tests.

### Validation Commands

Use the existing package manager and scripts.

Typical checks include:

- TypeScript/Svelte checks.
- ESLint.
- Prettier.
- Vitest.
- Playwright.
- Production build.

Do not blindly overwrite existing package scripts.

Never claim a test passed unless it was actually executed successfully.

---

# 10. ERROR HANDLING AND DATA INTEGRITY

Follow `ERROR_HANDLING.md`.

The application must handle:

- Invalid CV files.
- PDF parsing failures.
- Invalid external job data.
- Network failures.
- Source unavailability.
- Rate limiting.
- Duplicate jobs.
- Database errors.
- Storage quota issues.
- Invalid imported data.
- Matching errors.
- Unexpected runtime errors.

### Critical Data Rules

- Never silently delete user data.
- Never overwrite valid CV data with failed uploads.
- Never overwrite user-managed job information with incomplete external data.
- Never fabricate job listings.
- Never fabricate matching scores.
- Never report failed collection as successful.
- Never treat missing information as verified eligibility.
- Never silently discard failed imports.

When a job source fails, other independent sources should continue whenever possible.

Preserve partial success.

---

# 11. JOB COLLECTION AND EXTERNAL SOURCE SAFETY

Follow `COLLECTION_STRATEGY.md`.

Use only technically viable and permitted collection methods.

Important rules:

- Verify endpoint availability.
- Verify browser CORS compatibility.
- Validate source responses.
- Respect source rate limits.
- Respect terms and access restrictions.
- Do not bypass CAPTCHA.
- Do not bypass authentication.
- Do not bypass anti-bot protections.
- Do not use unauthorized scraping.
- Do not expose secrets in frontend code.

If a source cannot be integrated directly from the browser:

1. Identify the technical limitation.
2. Check whether an approved alternative exists.
3. Implement the supported sources independently.
4. Document unsupported sources honestly.
5. Do not introduce a backend without approval.

Remote OK and We Work Remotely integrations must be verified against actual accessible endpoints and formats.

LinkedIn, Indeed, Glints, Wellfound, and other sources must not be presented as functional integrations unless an authorized and technically viable method is actually implemented.

A source adapter architecture is not the same as a working source integration.

---

# 12. SECURITY AND PRIVACY

Treat CV documents and candidate profile information as sensitive user data.

Requirements:

- Validate uploaded files.
- Avoid logging CV contents.
- Avoid exposing personal information in errors.
- Never expose API keys.
- Never commit secrets.
- Validate imported data.
- Sanitize untrusted external content.
- Avoid unsafe HTML rendering.
- Do not send user CV data to external services without explicit approval.

Do not add analytics, telemetry, or external data collection without approval.

---

# 13. AUTONOMOUS EXECUTION BOUNDARIES

You have autonomy over ordinary development work.

You may:

- Create and modify project files.
- Implement approved features.
- Refactor code within the approved architecture.
- Install necessary free development dependencies.
- Run local commands.
- Run tests.
- Fix bugs.
- Update documentation.
- Update task progress.
- Continue to subsequent tasks.

However, stop and request approval before:

- Deploying to production.
- Creating paid resources.
- Incurring external service costs.
- Deleting important existing data.
- Replacing the approved technology stack.
- Introducing an unapproved backend.
- Publishing private information.
- Submitting actual job applications.
- Performing irreversible external actions.

Do not circumvent permission prompts or security controls.

---

# 14. CONTEXT AND SESSION CONTINUITY

This project may require multiple execution sessions.

Maintain durable progress in the repository.

After every completed task:

- Update `TASKS.md`.
- Record implementation decisions when relevant.
- Record blockers.
- Record incomplete work.
- Keep documentation synchronized.

Do not rely exclusively on conversation history.

If context becomes limited or execution is interrupted:

1. Finish or safely pause the current operation.
2. Update task progress.
3. Record the exact current implementation state.
4. Record the next eligible task.
5. Preserve all working changes.

When execution resumes, inspect the repository and continue from the actual state.

Never unnecessarily repeat completed work.

---

# 15. DEFINITION OF DONE

The project is considered implemented only when all applicable requirements are satisfied.

### Product

- Candidate profile works.
- CV management works.
- Supported job sources work.
- Job collection works.
- Job normalization works.
- Deduplication works.
- Job discovery works.
- Search and filters work.
- Matching works according to the approved rules.
- Recommendations work.
- Saved jobs work.
- Application tracking works.
- Dashboard displays accurate information.
- Preferences persist.
- Import/export works safely.

### Architecture

- FSD structure is respected.
- Business logic is separated from UI.
- Repositories are properly implemented.
- Database migrations are implemented.
- Types and contracts are consistent.
- No critical circular dependencies exist.

### UI/UX

- Pages follow the approved design.
- Shared components are reused.
- Responsive layouts work.
- Loading states work.
- Empty states work.
- Error states work.
- Main navigation works.

### Quality

- Critical tests pass.
- TypeScript checks pass.
- Svelte checks pass.
- Linting passes.
- Production build succeeds.
- No critical runtime errors remain.
- No known critical data-loss issues remain.

### Documentation

- `TASKS.md` reflects actual progress.
- Technical decisions are documented.
- Known limitations are documented.
- Setup instructions are accurate.
- Deployment instructions are prepared.

Do not declare the project complete when critical functionality is missing.

---

# 16. FINAL REPORT

When all implementation work is complete, provide a detailed report.

Include:

## 1. Project Overview

Summarize what was implemented.

## 2. Milestone Completion

Report the status of M1–M14.

## 3. Implemented Features

List the actual functionality.

## 4. Architecture

Describe the implemented FSD structure and important architectural decisions.

## 5. Files Changed

Summarize important created, modified, and deleted files.

## 6. Database

Describe Dexie tables, migrations, and persistence behavior.

## 7. Integrations

Report each job source separately:

- Working.
- Partially working.
- Unsupported.
- Blocked.

Explain actual technical limitations.

## 8. Testing Results

Report actual results for:

- Unit tests.
- Component tests.
- Integration tests.
- E2E tests.
- TypeScript checks.
- Svelte checks.
- ESLint.
- Prettier.
- Production build.

## 9. Known Issues

List unresolved bugs, limitations, and blockers.

## 10. Deployment

Report deployment readiness.

Do not deploy without explicit approval.

## 11. How to Run

Provide the exact commands for:

- Installing dependencies.
- Starting development.
- Running tests.
- Running checks.
- Building production.

## 12. Remaining Work

List anything that still requires user input or approval.

---

# 17. FINAL EXECUTION INSTRUCTION

You are responsible for implementing the entire approved Job Finder application.

Do not merely describe the implementation.

Do not stop after generating a project structure.

Do not stop after completing the first milestone.

Do not stop after creating static UI pages.

Do not replace real functionality with hardcoded mock data.

Do not skip tests.

Do not fabricate successful integrations.

Do not ask me to provide another prompt after each feature.

Start by inspecting the repository and reading all project documentation.

Then follow `IMPLEMENTATION_PLAN.md` and `TASKS.md` systematically.

Implement, test, validate, update progress, and automatically continue to the next eligible task.

Maintain a runnable application throughout development.

**Your goal is to deliver a genuinely functional Job Finder MVP that follows every approved project specification, not simply to produce code that looks complete.**

BEGIN NOW.
