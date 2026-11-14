# ERROR_HANDLING.md

# Job Finder — Error Handling Guidelines

## 1. Purpose

This document defines the error-handling strategy and standards for the Job Finder application.

The objectives are to:

- Prevent application crashes caused by unexpected errors.
- Provide clear and actionable feedback to users.
- Protect user data from accidental loss or corruption.
- Handle external job source failures gracefully.
- Maintain predictable application behavior.
- Make errors easier to debug and maintain.

All implementations must follow:

- `ARCHITECTURE.md`
- `DATA_MODEL.md`
- `COLLECTION_STRATEGY.md`
- `MATCHING_RULES.md`
- `DEVELOPMENT_GUIDELINES.md`
- `TESTING.md`

---

## 2. Core Principles

Follow these principles when implementing error handling.

### 2.1 Fail Gracefully

An error in one feature should not unnecessarily crash the entire application.

For example:

- If one job source fails, other available sources should continue working.
- If a job has incomplete optional information, its card should still render.
- If a saved job cannot be restored, other application data should remain accessible.

### 2.2 Preserve User Data

Never silently overwrite or delete existing user data because an operation failed.

Examples:

- Failed CV upload must not replace the existing CV.
- Failed LocalStorage updates must not silently discard existing records.
- Failed job collection must not erase previously collected jobs.

### 2.3 Provide Actionable Messages

User-facing errors should explain:

1. What happened.
2. Why it may have happened, when useful.
3. What the user can do next.

Avoid exposing internal technical details.

### 2.4 Keep Errors Predictable

Use consistent error structures and handling patterns throughout the application.

### 2.5 Avoid Silent Failures

Never swallow an error without an intentional recovery strategy.

If an error is intentionally ignored, document why.

---

## 3. Error Categories

Classify errors into the following categories.

| Category    | Description                | Example                     |
| ----------- | -------------------------- | --------------------------- |
| Validation  | Invalid user input or data | Unsupported CV format       |
| Persistence | Data storage failure       | LocalStorage quota exceeded |
| Collection  | Job source failure         | Source unavailable          |
| Parsing     | Invalid or unreadable data | PDF parsing failed          |
| Matching    | Invalid matching input     | Invalid job requirements    |
| Network     | Network request failure    | Request timeout             |
| Application | Unexpected internal error  | Unhandled exception         |
| Routing     | Invalid navigation target  | Unknown route               |
| Permission  | Restricted operation       | Browser denies file access  |

Each category should have appropriate recovery behavior.

---

## 4. Error Structure

Use a consistent typed error structure for application-level errors.

Example:

```ts
export type AppErrorCode =
	| 'VALIDATION_ERROR'
	| 'FILE_TOO_LARGE'
	| 'UNSUPPORTED_FILE_TYPE'
	| 'FILE_PARSE_ERROR'
	| 'STORAGE_ERROR'
	| 'STORAGE_QUOTA_EXCEEDED'
	| 'COLLECTION_ERROR'
	| 'SOURCE_UNAVAILABLE'
	| 'NETWORK_ERROR'
	| 'MATCHING_ERROR'
	| 'NOT_FOUND'
	| 'PERMISSION_DENIED'
	| 'UNKNOWN_ERROR';

export interface AppError {
	code: AppErrorCode;
	message: string;
	userMessage: string;
	cause?: unknown;
}
```

This is a reference structure.

Claude Code must adapt it to the existing project architecture and avoid duplicating error types across modules.

### Error Properties

| Property      | Purpose                                     |
| ------------- | ------------------------------------------- |
| `code`        | Stable identifier for programmatic handling |
| `message`     | Technical description for debugging         |
| `userMessage` | Safe message intended for the user          |
| `cause`       | Original error when available               |

Rules:

- Error codes must be stable and descriptive.
- User-facing messages must not expose stack traces.
- Preserve the original error when wrapping an error.
- Do not use `any` for error values.
- Treat caught exceptions as `unknown` and narrow them safely.

---

## 5. Error Ownership and FSD

Error handling must follow Feature-Sliced Design.

| Layer      | Responsibility                                         |
| ---------- | ------------------------------------------------------ |
| `app`      | Global error boundaries and application-level fallback |
| `pages`    | Page-specific error presentation                       |
| `widgets`  | Errors affecting a complete UI section                 |
| `features` | Errors caused by user actions                          |
| `entities` | Domain validation and entity-specific errors           |
| `shared`   | Generic error utilities and reusable UI                |

### Rules

- Domain validation belongs close to the relevant entity.
- Errors caused by user actions should be handled by the relevant feature.
- Widgets should coordinate presentation without owning unrelated business logic.
- Shared utilities must not depend on business-specific features.
- Do not create a single global error handler that contains every feature's business logic.

Use the existing public API conventions defined in `COMPONENTS.md`.

---

## 6. User-Facing Error Messages

Use clear and concise language.

Avoid technical messages such as:

- `TypeError: Cannot read properties of undefined`
- `QuotaExceededError`
- `Failed to fetch`
- `Unexpected token in JSON`

Translate technical errors into meaningful feedback.

### Recommended Messages

| Situation              | User-facing message                                              |
| ---------------------- | ---------------------------------------------------------------- |
| Invalid CV format      | Please upload a supported CV file.                               |
| CV too large           | This file exceeds the maximum allowed size.                      |
| CV parsing failure     | We couldn't read this CV. Please try another file.               |
| Storage failure        | We couldn't save your changes. Please try again.                 |
| Storage full           | Your browser storage is full. Free up some space and try again.  |
| Job source unavailable | This job source is currently unavailable.                        |
| Network failure        | Unable to connect. Check your internet connection and try again. |
| No jobs found          | No jobs matched your search. Try changing your filters.          |
| Invalid job data       | Some job information is unavailable.                             |
| Unexpected error       | Something went wrong. Please try again.                          |

Use consistent terminology across the application.

### Message Guidelines

- Be specific when the cause is known.
- Avoid blaming the user.
- Do not expose internal implementation details.
- Suggest a recovery action when possible.
- Do not display technical stack traces in the interface.

---

## 7. CV Upload and Parsing Errors

CV handling is a critical feature because it contains user-provided information.

### Possible Errors

- Unsupported file extension.
- Unsupported MIME type.
- File exceeds the configured size limit.
- Empty file.
- Corrupted PDF.
- PDF cannot be parsed.
- File reading permission denied.
- Unexpected parsing result.

### Required Behavior

1. Validate the file before processing.
2. Validate both extension and MIME type where applicable.
3. Enforce the configured file size limit.
4. Handle parsing failures safely.
5. Validate extracted information before updating the CV profile.
6. Preserve the previously saved CV when a new upload fails.
7. Provide clear feedback to the user.

### Important Rule

CV replacement must be atomic from the user's perspective.

The existing CV profile must remain unchanged until the new upload has been successfully validated and processed.

Never assume that a file is safe merely because its extension is `.pdf`.

---

## 8. Job Collection Errors

Job collection must follow `COLLECTION_STRATEGY.md`.

### Possible Errors

- Source unavailable.
- Network timeout.
- Invalid response.
- Unexpected response structure.
- Rate limiting.
- Access denied.
- Invalid job URL.
- Normalization failure.
- Duplicate records.

### Required Behavior

Job collection must support partial success.

For example:

If the application collects jobs from five sources and two sources fail, the three successful sources should still provide results.

Do not fail the entire collection operation unnecessarily.

### Source-Level Error Handling

Each source should have an independent result.

Suggested structure:

```ts
export interface SourceCollectionResult {
	source: string;
	success: boolean;
	jobs: Job[];
	error?: AppError;
}
```

Adapt `Job` to the canonical type in `DATA_MODEL.md`.

### Collection Rules

- Preserve successfully collected jobs.
- Report unavailable sources.
- Avoid duplicate jobs.
- Do not repeatedly retry a permanently failing request.
- Use bounded retries only when appropriate.
- Respect source rate limits and access restrictions.
- Do not bypass authentication, CAPTCHA, or anti-bot protections.
- Do not assume that every job source provides a public API.

If a source fails, the interface should communicate that source's status without blocking the rest of the application.

---

## 9. Job Matching Errors

Matching logic must follow `MATCHING_RULES.md`.

### Possible Errors

- Missing CV profile.
- Empty skills list.
- Missing job requirements.
- Invalid matching configuration.
- Invalid score calculation.
- Unexpected data types.

### Required Behavior

- Validate inputs before calculation.
- Handle optional fields safely.
- Never produce `NaN` or infinite scores.
- Keep score boundaries consistent with the matching specification.
- Do not crash when information is missing.
- Distinguish between an invalid input and a valid low match score.

### Important Rule

Missing information must not automatically be treated as a successful match.

Follow the fallback and scoring rules defined in `MATCHING_RULES.md`.

If matching cannot be performed reliably, show an appropriate unavailable or incomplete state rather than inventing a score.

---

## 10. LocalStorage and Persistence Errors

LocalStorage is an important persistence mechanism in the current architecture.

All persistence operations must be centralized.

### Possible Errors

- LocalStorage unavailable.
- Storage quota exceeded.
- Invalid JSON.
- Missing data.
- Schema mismatch.
- Serialization failure.
- Deserialization failure.
- Browser security restrictions.

### Required Behavior

#### Reading Data

- Handle missing keys.
- Handle malformed JSON.
- Validate retrieved data.
- Handle older schema versions.
- Never assume persisted data is valid.

#### Writing Data

- Serialize data safely.
- Handle storage quota errors.
- Avoid silently overwriting existing valid data.
- Verify that updates follow the canonical data model.

#### Removing Data

- Only remove the intended record.
- Never clear unrelated application storage.
- Require explicit user confirmation for destructive operations where appropriate.

### Data Recovery

When stored data is corrupted:

1. Detect the invalid data.
2. Prevent it from crashing the application.
3. Attempt a safe recovery or migration when supported.
4. Preserve recoverable records.
5. Inform the user if data cannot be restored.

Do not silently reset all user data.

### Schema Versioning

Persisted data should support schema versioning according to `DATA_MODEL.md`.

When the data model changes:

- Define a migration strategy.
- Validate migrated data.
- Preserve compatible information.
- Handle migration failures safely.

Do not introduce an incompatible storage format without updating the migration strategy.

---

## 11. Search and Filtering Errors

### Possible Errors

- Empty query.
- Invalid filter combination.
- Invalid location.
- Unexpected job fields.
- Search operation failure.

### Required Behavior

- Treat an empty query as a valid default state when appropriate.
- Validate filter values.
- Do not crash when optional job information is missing.
- Clear or reset invalid filters safely.
- Distinguish between no results and an actual search error.

An empty result is not necessarily an error.

---

## 12. Saved Jobs and Applications Errors

### Saved Jobs

Handle:

- Saving a job that is already saved.
- Removing a nonexistent saved job.
- Missing job information.
- Persistence failure.
- Corrupted saved-job records.

Prevent duplicate saved-job records according to the data model.

### Applications

Handle:

- Invalid application data.
- Missing job references.
- Duplicate application records.
- Invalid status updates.
- Persistence failures.
- Missing application records.

Application status must only accept values defined by the canonical data model.

Never silently discard application history when an update fails.

---

## 13. Network and External Request Errors

Although the application aims to minimize backend dependencies, external requests may still occur during job collection.

Handle:

- Network unavailable.
- Request timeout.
- HTTP errors.
- Rate limiting.
- Invalid response.
- Aborted requests.

### Retry Strategy

Use retries only when appropriate.

Recommended behavior:

| Error                      | Retry                                  |
| -------------------------- | -------------------------------------- |
| Temporary network failure  | Limited retry                          |
| Request timeout            | Limited retry                          |
| HTTP 429                   | Respect retry guidance and rate limits |
| HTTP 500–599               | Limited retry when appropriate         |
| HTTP 400                   | Do not retry automatically             |
| HTTP 401/403               | Do not retry automatically             |
| Invalid response structure | Do not retry blindly                   |

Use bounded retries with appropriate delays.

Avoid infinite retry loops.

---

## 14. Loading, Empty, and Error UI States

Every important asynchronous or data-dependent interface should account for these states:

1. Initial state.
2. Loading state.
3. Success state.
4. Empty state.
5. Error state.

Example:

```text
Discover Jobs
│
├── Initial
│   └── Enter a keyword to discover jobs.
│
├── Loading
│   └── Discovering available jobs...
│
├── Success
│   └── Display collected job listings.
│
├── Empty
│   └── No jobs matched your search.
│
└── Error
    └── Unable to complete job discovery.
```

### UI Requirements

- Use loading indicators for ongoing operations.
- Provide clear empty-state messages.
- Provide actionable error messages.
- Allow retry when the operation is recoverable.
- Preserve existing content when a background refresh fails.
- Avoid displaying multiple identical error messages.
- Avoid blocking unrelated features.

Follow the visual standards in `DESIGN.md`.

---

## 15. Global Error Handling

Use SvelteKit's error-handling mechanisms where appropriate.

Consider:

- Route-level error pages.
- Application-level fallback UI.
- Unexpected runtime errors.
- Unhandled promise rejections.
- Server-side rendering failures.

### SvelteKit Guidelines

- Use SvelteKit route error handling for route-level failures.
- Use framework-provided error mechanisms where appropriate.
- Keep feature-specific errors inside their respective features.
- Do not use a global catch block to hide every exception.
- Ensure SSR failures are distinguishable from client-side operation failures.

A global fallback should provide a way to recover or return to a usable part of the application.

---

## 16. Logging and Debugging

Errors should be observable during development.

### Development Environment

Include useful debugging information:

- Error code.
- Technical message.
- Original cause when available.
- Relevant operation or feature.
- Source identifier when applicable.

Do not expose sensitive CV content or personal information in logs.

### Production Environment

- Do not display stack traces to users.
- Avoid logging full CV contents.
- Avoid logging unnecessary personal information.
- Keep error messages safe and understandable.
- Use the project's approved logging strategy.

Do not introduce an external logging service without explicit approval.

---

## 17. Security and Privacy

Error handling must not expose sensitive information.

Never expose:

- CV contents.
- Personal contact information.
- Internal file paths.
- Authentication tokens.
- Environment variables.
- API keys.
- Stack traces.
- Sensitive browser storage contents.

Validate untrusted data before using it.

Treat job descriptions and external source responses as untrusted input.

Avoid unsafe HTML rendering.

Never place secrets in frontend environment variables or client-accessible code.

---

## 18. Testing Requirements

All error-handling behavior must be tested according to `TESTING.md`.

Prioritize:

| Area            | Required test                           |
| --------------- | --------------------------------------- |
| CV Upload       | Invalid format and parsing failure      |
| CV Parsing      | Corrupted or unreadable file            |
| Job Collection  | One source fails while others succeed   |
| Job Matching    | Missing or invalid input                |
| LocalStorage    | Malformed JSON and quota errors         |
| Search          | Empty result versus actual failure      |
| Saved Jobs      | Duplicate save and persistence failure  |
| Applications    | Invalid status and missing record       |
| UI              | Loading, empty, error, and retry states |
| Global Handling | Unexpected runtime failure              |

Do not rely only on manually testing errors in the browser.

---

## 19. Claude Code Error Handling Workflow

For every task, Claude Code must:

### Step 1: Identify Failure Scenarios

Before implementation, identify:

- Expected errors.
- Possible invalid inputs.
- External dependency failures.
- Persistence risks.
- Relevant edge cases.

### Step 2: Define Recovery Behavior

Determine:

- Whether the operation can be retried.
- Whether existing data must be preserved.
- Whether partial success is possible.
- What the user should see.
- Whether the error should be logged.

### Step 3: Implement

- Use typed error structures where appropriate.
- Handle expected errors explicitly.
- Preserve original causes.
- Avoid duplicated error-handling logic.
- Keep error ownership consistent with FSD.

### Step 4: Test

- Test expected failures.
- Test unexpected failures.
- Test recovery behavior.
- Verify that user data remains intact.

### Step 5: Report

Report:

- Error scenarios handled.
- Recovery behavior implemented.
- Tests executed.
- Known limitations.

---

## 20. Definition of Done

An implementation is considered complete only when applicable requirements are satisfied.

### Error Handling

- [ ] Expected errors are handled.
- [ ] Unexpected errors have a safe fallback.
- [ ] User-facing messages are understandable.
- [ ] Errors are classified consistently.
- [ ] Existing user data is preserved where possible.
- [ ] Retry behavior is bounded and appropriate.
- [ ] No silent failure exists without a documented reason.

### UI

- [ ] Loading states are implemented.
- [ ] Empty states are distinguished from errors.
- [ ] Error states are visible.
- [ ] Retry actions work where appropriate.
- [ ] Error messages follow `DESIGN.md`.

### Testing

- [ ] Relevant error scenarios have tests.
- [ ] Recovery behavior has been verified.
- [ ] No critical regression has been introduced.

### Security

- [ ] Sensitive information is not exposed.
- [ ] External data is treated as untrusted.
- [ ] Stack traces are not exposed to users.

---

## 21. Rules for Claude Code

Claude Code MUST:

1. Handle expected failures explicitly.
2. Preserve user data whenever possible.
3. Use consistent error codes and structures.
4. Provide actionable user-facing feedback.
5. Distinguish empty states from error states.
6. Support partial success for independent job sources.
7. Follow FSD ownership rules.
8. Test important failure scenarios.
9. Keep browser-only operations SSR-safe.
10. Document unresolved limitations.

Claude Code MUST NOT:

1. Silently ignore errors.
2. Delete user data to recover from an error.
3. Display raw technical errors to users.
4. Expose CV contents or sensitive information in logs.
5. Use unlimited retry loops.
6. Treat every failed source as a total collection failure.
7. Return fabricated matching scores.
8. Introduce unnecessary backend infrastructure.
9. Add external monitoring services without approval.
10. Hide implementation failures behind generic success responses.

---

## 22. Final Principle

Error handling is part of the application's core functionality.

A reliable Job Finder application must not only work when everything goes correctly. It must also behave predictably when files are invalid, data is incomplete, storage fails, external sources are unavailable, or unexpected errors occur.

**Never sacrifice user data or application reliability just to make an operation appear successful.**
