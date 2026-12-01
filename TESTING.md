# TESTING.md

# Job Finder — Testing Guidelines

## 1. Purpose

This document defines the testing strategy, standards, and requirements for the Job Finder application.

All tests must verify that the application behaves according to:

- `PRD.md`
- `ARCHITECTURE.md`
- `DATA_MODEL.md`
- `MATCHING_RULES.md`
- `COLLECTION_STRATEGY.md`
- `JOB_FINDER_APP_FLOW.md`
- `DEVELOPMENT_GUIDELINES.md`

Testing is mandatory for every feature and bug fix.

The goal is to ensure that the application is reliable, maintainable, and behaves consistently across different user scenarios.

---

## 2. Testing Principles

Follow these principles:

1. Test behavior, not implementation details.
2. Prioritize business logic and critical user flows.
3. Keep tests independent and repeatable.
4. Use realistic test data.
5. Cover success cases, failure cases, and edge cases.
6. Avoid unnecessary or redundant tests.
7. Do not modify production behavior merely to make tests pass.
8. Never claim a feature is tested if the relevant tests have not been executed.

Testing must follow the existing project architecture and Feature-Sliced Design structure.

---

## 3. Testing Stack

Use the following tools unless the existing project configuration specifies otherwise.

| Tool                       | Purpose                       |
| -------------------------- | ----------------------------- |
| Vitest                     | Unit and integration testing  |
| Svelte Testing Library     | Svelte component testing      |
| Testing Library User Event | Simulating user interactions  |
| jsdom                      | Browser-like test environment |
| Playwright                 | End-to-end testing            |
| TypeScript                 | Static type checking          |

Before installing any testing dependencies:

1. Inspect the existing `package.json`.
2. Check which testing tools are already installed.
3. Reuse existing dependencies whenever possible.
4. Install only the dependencies required by the implementation plan.

Do not introduce a new testing framework without a clear reason.

---

## 4. Testing Levels

### 4.1 Unit Testing

Unit tests verify individual functions, utilities, and business logic independently.

Prioritize testing:

- Job matching calculations.
- Job normalization.
- Job deduplication.
- CV validation.
- Search and filtering logic.
- Data formatting.
- LocalStorage utilities.
- Application status transitions.
- Data serialization and deserialization.

Examples:

```ts
describe('calculateJobMatch', () => {
	it('returns a high score when job requirements match the CV', () => {
		// Arrange
		// Act
		// Assert
	});

	it('returns a lower score when required skills are missing', () => {
		// Arrange
		// Act
		// Assert
	});

	it('handles an empty skills list', () => {
		// Arrange
		// Act
		// Assert
	});
});
```

Unit tests must not depend on:

- Actual external job websites.
- Real user CV files.
- A production browser session.
- External network availability.

Mock external dependencies when necessary.

### 4.2 Component Testing

Component tests verify that Svelte components render correctly and respond to user interactions.

Test:

- Correct rendering of component content.
- Props and callback behavior.
- Loading states.
- Empty states.
- Error states.
- Disabled states.
- Keyboard interactions where applicable.
- Accessibility attributes.

Examples:

| Component               | Test scenarios                    |
| ----------------------- | --------------------------------- |
| Button                  | Click, disabled, loading          |
| JobCard                 | Job information renders correctly |
| JobMatchScore           | Correct match score displayed     |
| SaveJobButton           | Save action triggered             |
| JobSearchBar            | Search input and submission       |
| JobFilters              | Filter selection and updates      |
| CVUploader              | File selection and validation     |
| ApplicationStatusSelect | Status changes correctly          |
| EmptyState              | Correct empty-state message       |

Do not test internal implementation details unless they affect observable behavior.

### 4.3 Integration Testing

Integration tests verify that multiple modules work together correctly.

Prioritize these scenarios:

| Feature              | Integration scenario                          |
| -------------------- | --------------------------------------------- |
| CV Management        | Upload CV → validate → save CV data           |
| Job Collection       | Collect jobs → normalize → deduplicate        |
| Job Matching         | CV profile + job data → calculate match score |
| Job Search           | Search query + filters → filtered job results |
| Saved Jobs           | Save job → retrieve saved job → remove job    |
| Applications         | Apply action → create application record      |
| Application Tracking | Update status → persist updated application   |
| Persistence          | Reload application → restore stored data      |

Integration tests should verify that data flows correctly between FSD slices without violating dependency rules.

### 4.4 End-to-End Testing

End-to-end tests simulate actual user workflows through the application.

Use Playwright for critical user journeys.

The primary E2E scenarios are:

**Scenario 1: First-time user**

1. Open the application.
2. Navigate to My CV.
3. Upload a valid CV.
4. Confirm that the CV is processed and displayed.
5. Navigate to Discover Jobs.

**Scenario 2: Discover and match jobs**

1. Open Discover Jobs.
2. Enter a job keyword.
3. Select a location.
4. Apply available filters.
5. Start job discovery.
6. Verify that job listings are displayed.
7. Open a job detail.
8. Verify that its matching information is displayed.

**Scenario 3: Save a job**

1. Open a job listing.
2. Click Save Job.
3. Navigate to Saved Jobs.
4. Verify that the selected job appears.
5. Remove the saved job.
6. Verify that it is no longer displayed.

**Scenario 4: Track an application**

1. Open a job detail.
2. Click Apply.
3. Follow the external application link when available.
4. Record the application in the application tracker if the workflow requires user confirmation.
5. Navigate to Applications.
6. Update the application status.
7. Verify that the updated status persists.

**Scenario 5: Persistence**

1. Save a job or update an application.
2. Reload the page.
3. Verify that the data remains available.
4. Confirm that no duplicate records are created.

E2E tests must not submit real job applications.

---

## 5. Critical Business Logic Test Cases

### 5.1 Job Matching

The matching engine must follow `MATCHING_RULES.md`.

Test cases:

- Exact skill matches.
- Partial skill matches.
- Missing required skills.
- Different job titles with similar keywords.
- Different job titles with unrelated keywords.
- Experience requirements match.
- Experience requirements do not match.
- Location compatibility.
- Remote job compatibility.
- Employment type compatibility.
- Missing optional job information.
- Empty CV profile.
- Empty job requirements.
- Minimum and maximum score boundaries.

Verify that:

- The score is always within the defined range.
- Missing information is handled consistently.
- Matching results are deterministic.
- The same input always produces the same result.
- No AI or external API is used for matching unless explicitly approved.

### 5.2 Job Collection and Normalization

The collection implementation must follow `COLLECTION_STRATEGY.md`.

Test cases:

- Valid job data is normalized correctly.
- Missing optional fields do not crash normalization.
- Invalid job records are rejected or handled safely.
- Duplicate jobs are detected.
- Different sources can be normalized into the canonical Job model.
- Source metadata is preserved.
- Invalid URLs are handled safely.
- Collection failures do not corrupt existing job data.

Do not test scraping by accessing real websites during ordinary unit tests.

Use mocked source responses or local fixtures.

### 5.3 LocalStorage Persistence

Test cases:

- Save valid data.
- Retrieve existing data.
- Retrieve data when no record exists.
- Update existing data.
- Remove data.
- Handle malformed JSON.
- Handle missing storage keys.
- Handle storage quota errors.
- Handle unsupported or unavailable browser storage.
- Handle persisted data from an older schema version.

Ensure that persistence utilities are centralized according to `ARCHITECTURE.md`.

Do not access browser-only APIs directly during server-side rendering.

### 5.4 CV Upload and Validation

Test cases:

- Valid PDF file.
- Unsupported file extension.
- Unsupported MIME type.
- Empty file.
- File exceeding the configured size limit.
- Invalid or unreadable PDF.
- Duplicate upload.
- Missing optional CV information.

Verify that:

- Invalid files are rejected with a clear error.
- The interface displays appropriate feedback.
- Existing CV data is not unintentionally overwritten.
- Uploaded CV content is handled according to the project's privacy requirements.

### 5.5 Application Tracking

Test cases:

- Create an application record.
- Update application status.
- Update application notes.
- Delete an application record if supported.
- Handle missing job references.
- Prevent duplicate application records according to the defined data model.
- Restore application data after reload.

Application status values and valid transitions must follow `DATA_MODEL.md` and `PRD.md`.

---

## 6. Test Data and Fixtures

Use dedicated fixtures instead of repeatedly writing test data inside individual tests.

Suggested structure:

```text
src/
└── lib/
    ├── entities/
    │   ├── job/
    │   │   └── __tests__/
    │   ├── cv/
    │   │   └── __tests__/
    │   └── application/
    │       └── __tests__/
    │
    └── shared/
        └── test/
            ├── fixtures/
            │   ├── jobs.ts
            │   ├── cv.ts
            │   └── applications.ts
            ├── mocks/
            └── setup.ts

tests/
└── e2e/
    ├── cv-upload.spec.ts
    ├── discover-jobs.spec.ts
    ├── saved-jobs.spec.ts
    └── applications.spec.ts
```

Adapt the structure to the actual FSD implementation.

Do not create empty test directories without a corresponding testing need.

Fixtures must:

- Use realistic but fictional data.
- Avoid real personal information.
- Be reusable across tests.
- Match the canonical types in `DATA_MODEL.md`.

---

## 7. Mocking and External Dependencies

External dependencies must be isolated from ordinary tests.

Mock:

- External job source responses.
- Browser APIs when unavailable.
- LocalStorage where appropriate.
- File parsing dependencies when testing unrelated logic.
- Network requests.
- Time-dependent behavior when necessary.

Never make unit tests depend on:

- LinkedIn availability.
- Indeed availability.
- Glints availability.
- Remote OK availability.
- We Work Remotely availability.
- Wellfound availability.

Do not bypass authentication, CAPTCHA, anti-bot protections, or access restrictions to make tests pass.

Use mock fixtures or permitted test endpoints.

---

## 8. Accessibility Testing

Components and pages must support accessible interaction.

Check:

- Semantic HTML.
- Accessible labels.
- Keyboard navigation.
- Visible focus indicators.
- Correct button types.
- Accessible dialog behavior.
- Meaningful image alternative text.
- Appropriate heading hierarchy.
- Sufficient color contrast.
- Error messages associated with their inputs.

Target WCAG 2.2 AA where applicable.

Accessibility testing should be included in component and E2E testing where practical.

---

## 9. Test Naming and Organization

Use descriptive test names that explain expected behavior.

Recommended format:

```ts
describe('FeatureOrFunctionName', () => {
	it('should [expected behavior] when [condition]', () => {
		// Test implementation
	});
});
```

Examples:

```ts
it('should return an empty list when no jobs match the search query');

it('should reject a CV file when its size exceeds the configured limit');

it('should restore saved jobs after the application reloads');
```

Keep tests close to their implementation when appropriate.

Use `.test.ts` or `.spec.ts` for unit and component tests, following the existing project convention.

Use `.spec.ts` for Playwright E2E tests.

---

## 10. Test Execution

Add or maintain the following scripts in `package.json` as appropriate:

```json
{
	"scripts": {
		"test": "vitest",
		"test:run": "vitest run",
		"test:watch": "vitest",
		"test:coverage": "vitest run --coverage",
		"test:e2e": "playwright test",
		"check": "svelte-check --tsconfig ./tsconfig.json",
		"build": "vite build"
	}
}
```

Actual `npm test` runs the Node project and then the browser project (`vitest run --project server && vitest run --project client`). Running them in parallel starved the Chromium tests on an 8-core machine, so random click-based tests hung until they timed out. For the same reason the browser project runs its files one at a time (`fileParallelism: false` in `vite.config.ts`).

E2E tests import `test` from `tests/e2e/fixtures.ts`, which serves fixture responses for Remote OK and We Work Remotely: the app collects jobs automatically at startup, and tests must never contact the live job boards.

These are expected script names, not permission to overwrite existing scripts blindly.

Preserve existing scripts and adapt them when necessary.

Before considering an implementation complete, run the relevant checks:

```bash
npm run test:run
npm run check
npm run build
```

Run E2E tests when the task changes a critical user journey or when the implementation plan requires them:

```bash
npm run test:e2e
```

Use the package manager already established by the project. Do not assume npm if the repository uses pnpm, yarn, or another package manager.

---

## 11. Test Coverage

Prioritize meaningful coverage over achieving an arbitrary percentage.

Recommended initial targets:

| Area                   |              Target |
| ---------------------- | ------------------: |
| Job matching logic     |                90%+ |
| Job normalization      |                90%+ |
| Data validation        |                90%+ |
| Persistence utilities  |                85%+ |
| Feature business logic |                80%+ |
| Shared UI components   | Based on complexity |
| Page components        |   Critical behavior |

Coverage percentages are targets, not a reason to write meaningless tests.

Critical business logic must receive stronger coverage than simple presentation components.

---

## 12. Regression Testing

Whenever a bug is fixed:

1. Identify the root cause.
2. Create a test that reproduces the bug.
3. Implement the fix.
4. Run the new test.
5. Run related existing tests.
6. Verify that the fix does not break another feature.

Do not remove or weaken an existing test simply because it fails after a code change.

Investigate the cause first.

---

## 13. Claude Code Testing Workflow

Claude Code must follow this workflow for every implementation task.

### Step 1: Understand

- Read the relevant project documentation.
- Inspect the affected modules.
- Identify the FSD layer and slice.
- Understand existing test conventions.

### Step 2: Plan

- Identify what needs testing.
- List success, failure, and edge cases.
- Determine whether unit, component, integration, or E2E tests are appropriate.

### Step 3: Implement

- Write or update the implementation.
- Add tests for the new behavior.
- Avoid testing unrelated implementation details.

### Step 4: Validate

- Run relevant tests.
- Run TypeScript and Svelte checks.
- Run the production build when appropriate.
- Fix failures caused by the implementation.

### Step 5: Report

Summarize:

- What was implemented.
- What tests were added or modified.
- Which commands were executed.
- Whether each command passed or failed.
- Any remaining limitations.

### Step 6: Update Tasks

Update `TASK.md` only after accurately verifying the implementation and its required checks.

Never mark a task complete when its required validation has not passed.

---

## 14. Definition of Done

A feature or bug fix is considered complete only when applicable requirements are satisfied.

### Implementation

- [ ] Follows the approved architecture.
- [ ] Follows Feature-Sliced Design.
- [ ] Meets the relevant PRD requirements.
- [ ] Handles loading, empty, and error states where applicable.
- [ ] Handles important edge cases.

### Testing

- [ ] Relevant unit tests pass.
- [ ] Relevant component tests pass.
- [ ] Relevant integration tests pass.
- [ ] Relevant E2E tests pass when required.
- [ ] No known regression is introduced.

### Validation

- [ ] TypeScript checks pass.
- [ ] Svelte checks pass.
- [ ] Production build succeeds.
- [ ] No new critical console errors.
- [ ] Documentation is updated when necessary.

### Reporting

- [ ] Implementation summary is provided.
- [ ] Test results are reported accurately.
- [ ] Remaining limitations are documented.
- [ ] `TASK.md` reflects the actual completion status.

---

## 15. Rules for Claude Code

Claude Code MUST:

1. Write tests for critical business logic.
2. Test important user interactions.
3. Test failure and edge cases, not only successful scenarios.
4. Use mock data for external job sources.
5. Keep tests consistent with FSD architecture.
6. Follow the canonical data model.
7. Run relevant tests after implementation.
8. Report actual test results.
9. Preserve existing tests unless a change is justified.
10. Avoid unnecessary testing dependencies.

Claude Code MUST NOT:

1. Claim tests pass without executing them.
2. Delete tests to hide failures.
3. Use real user CV data in fixtures.
4. Make unit tests depend on external websites.
5. Submit real job applications during E2E tests.
6. Introduce unrelated architecture changes.
7. Write tests that merely duplicate implementation details.
8. Ignore failing tests without explaining the reason.

---

## 16. Final Principle

Testing is part of implementation, not a separate activity performed only at the end.

Every feature should be implemented with its expected behavior, failure conditions, and verification strategy clearly understood.

**A feature is not complete simply because it works once in the browser. It is complete when its important behavior is verified and its required checks pass.**
