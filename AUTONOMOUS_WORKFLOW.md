# Autonomous Job Finder Implementation

Read the following documentation completely before starting:

- `CLAUDE.md`
- `AUTONOMOUS_WORKFLOW.md`
- `PRD.md`
- `ARCHITECTURE.md`
- `TECH_STACK.md`
- `DATA_MODEL.md`
- `JOB_FINDER_APP_FLOW.md`
- `COLLECTION_STRATEGY.md`
- `MATCHING_RULES.md`
- `DESIGN.md`
- `COMPONENTS.md`
- `DEVELOPMENT_GUIDELINES.md`
- `TESTING.md`
- `ERROR_HANDLING.md`
- `IMPLEMENTATION_PLAN.md`
- `TASKS.md`

Your objective is to implement the entire approved Job Finder application.

## Execution Instructions

1. Inspect the repository and existing implementation.
2. Identify completed, incomplete, and missing tasks.
3. Follow `IMPLEMENTATION_PLAN.md` as the implementation roadmap.
4. Use `TASKS.md` as the task tracking source of truth.
5. Follow the approved architecture and technology stack.
6. Implement each task completely, including UI, business logic, persistence, validation, error handling, and tests.
7. Use Dexie and IndexedDB as the primary persistent data store, as specified in the implementation plan.
8. Follow the Stitch/Figma reference and `DESIGN.md` for UI implementation.
9. Follow Feature-Sliced Design.
10. Validate each task before marking it completed.
11. Update `TASKS.md` after every completed task.
12. Automatically continue to the next eligible task without waiting for another prompt.
13. Fix implementation-related failures before proceeding.
14. Never skip unfinished tasks or fabricate successful test results.

## Autonomous Execution

Do not stop after creating the project foundation or completing a single feature.

Continue through all approved implementation phases, from project initialization to final deployment verification.

You may work on multiple closely related tasks in one execution when their dependencies allow it.

Do not ask me whether you should continue after completing a task.

Only stop when:

- All approved tasks are completed.
- A genuine blocker requires my input.
- An action requires explicit user approval.
- A safety or access restriction prevents further work.

Do not perform paid, irreversible, or external production actions without approval.

## Final Validation

Before declaring the project complete:

- Run unit tests.
- Run integration tests.
- Run E2E tests where configured.
- Run TypeScript and Svelte checks.
- Run linting and formatting checks.
- Verify the production build.
- Verify critical user workflows.
- Update project documentation.
- Ensure `TASKS.md` reflects the actual implementation state.

## Final Report

Provide:

- Completed milestones.
- Implemented features.
- Files created and modified.
- Test and validation results.
- Remaining blockers.
- Known limitations.
- Instructions for running the application.

Start implementing the actual application now. Do not merely produce another implementation plan.
