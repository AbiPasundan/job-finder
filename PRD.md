# PRD.md

# Job Finder — Product Requirements Document

**Document Version:** 1.0  
**Product Name:** Job Finder  
**Status:** Approved Product Direction / Implementation Specification  
**Target Platform:** Web Application  
**Product Type:** Personal Job Discovery & Matching Application

---

# 1. Product Overview

## 1.1 Product Description

Job Finder is a personal job discovery and matching application designed to automate the process of finding relevant job opportunities across multiple job platforms.

The application collects job listings from supported sources, analyzes the user's CV, evaluates compatibility between the candidate profile and available jobs, and presents ranked job recommendations.

Users can manage their job search activities in one centralized interface without manually visiting multiple job platforms.

Job Finder also provides application tracking capabilities to help users monitor their job application progress.

## 1.2 Problem Statement

Searching for jobs across multiple platforms can be time-consuming and inefficient.

Common problems include:

- Having to visit multiple job platforms to discover opportunities.
- Finding irrelevant job listings.
- Repeatedly reviewing job descriptions manually.
- Difficulty determining whether a job matches personal skills and experience.
- Missing relevant opportunities because of inconsistent job searching.
- Losing track of jobs that have already been saved or applied to.
- Having no centralized place to manage job search activities.

Job Finder aims to reduce this friction through automated job collection, CV-based matching, and centralized application management.

## 1.3 Product Vision

Create a centralized personal job-search assistant that continuously discovers relevant opportunities, evaluates their compatibility with the user's professional profile, and helps organize the entire job application process.

---

# 2. Product Goals

## 2.1 Primary Goals

1. Automatically collect job opportunities from multiple supported platforms.
2. Analyze uploaded CV documents and extract candidate information.
3. Generate a structured candidate profile from CV information.
4. Match job listings against the candidate profile.
5. Rank jobs according to their relevance.
6. Help users discover suitable job opportunities.
7. Allow users to save and organize interesting jobs.
8. Track application progress.
9. Store application data locally without requiring an account or backend.
10. Preserve user data through export and import functionality.

## 2.2 Secondary Goals

- Reduce repetitive manual job searching.
- Identify missing qualifications and skills.
- Help users understand why a job is or is not a good match.
- Support multiple CV versions.
- Provide a foundation for future AI-assisted job-search capabilities.

## 2.3 Success Criteria

The product should be considered successful when:

- Users can import a CV and review an extracted candidate profile.
- The application can collect and normalize jobs from available supported sources.
- Duplicate job listings are identified and handled.
- Jobs can be evaluated using the matching engine.
- Users can identify their most relevant job opportunities.
- Users can save jobs and track applications.
- Data remains available after refreshing or reopening the application.
- Users can export and restore their application data.

---

# 3. Target Users

## 3.1 Primary User

Job Finder is designed for a single personal user.

The application does not require multi-user functionality for MVP.

## 3.2 User Characteristics

The target user:

- Is actively searching for employment.
- May search across multiple job platforms.
- Has one or more CV documents.
- Wants to discover relevant opportunities efficiently.
- Wants to evaluate job compatibility before applying.
- Needs to organize saved jobs and application progress.
- Prefers keeping personal job-search data locally.

## 3.3 User Persona

**Primary Persona: Active Job Seeker**

Goals:

- Find relevant job opportunities.
- Avoid wasting time on unsuitable vacancies.
- Discover jobs matching skills and experience.
- Organize job applications.
- Improve CV quality based on job requirements.

Pain points:

- Too many job platforms.
- Irrelevant search results.
- Repetitive manual searching.
- Unclear job requirements.
- Difficult application tracking.

---

# 4. Product Scope

## 4.1 MVP Features

The MVP includes:

| Feature                         | Priority |
| ------------------------------- | -------- |
| Dashboard                       | High     |
| CV upload and parsing           | High     |
| Candidate profile management    | High     |
| CV review and editing           | High     |
| Automatic job collection        | High     |
| Multiple job source adapters    | High     |
| Job normalization               | High     |
| Job deduplication               | High     |
| Job discovery and search        | High     |
| Job filtering and sorting       | High     |
| Rule-based matching             | High     |
| AI-assisted matching capability | Medium   |
| Match explanation               | High     |
| Job details                     | High     |
| Saved jobs                      | High     |
| Application tracking            | High     |
| Job source management           | High     |
| CV version management           | Medium   |
| Data export/import              | High     |
| Settings                        | Medium   |

## 4.2 Out of Scope for MVP

The following functionality is not required for the initial release:

- User registration and authentication.
- Multi-user accounts.
- Cloud synchronization.
- Dedicated application backend.
- Automatic job applications.
- Automatic submission of CVs to employers.
- Automatic messaging to recruiters.
- Payment and subscription functionality.
- Browser extensions.
- Mobile native applications.
- Advanced analytics and reporting.
- Background collection while the browser is completely closed.

These features may be considered in future versions.

---

# 5. Application Navigation

The application should provide the following main navigation.

| Navigation   | Description                                   |
| ------------ | --------------------------------------------- |
| Dashboard    | Overview of job-search activity               |
| Find Jobs    | Discover, search, and filter jobs             |
| Best Matches | Ranked job recommendations                    |
| Saved Jobs   | Jobs bookmarked by the user                   |
| Applications | Application tracking board                    |
| Sources      | Manage job collection sources                 |
| My Profile   | Candidate profile and CV management           |
| Preferences  | Job-search preferences                        |
| Settings     | Application configuration and data management |

The exact page layouts and interactions must follow `JOB_FINDER_APP_FLOW.md` and `UI_DESIGN.md`.

---

# 6. Functional Requirements

## 6.1 Dashboard

**Description:** Provide an overview of the user's job-search activities.

### Requirements

- Display total collected jobs.
- Display newly discovered jobs.
- Display saved jobs.
- Display active applications.
- Display interviews.
- Display recent collection activity.
- Display top matching job opportunities.
- Display collection errors or unavailable sources when relevant.
- Provide quick navigation to important features.

### Acceptance Criteria

- Dashboard statistics reflect persisted data.
- Statistics update after relevant operations.
- Empty states are displayed when no data exists.
- Dashboard must not display fabricated statistics.

---

## 6.2 CV Management

**Description:** Allow users to upload, analyze, review, and manage CV documents.

### Supported Formats

- PDF
- DOCX

### Requirements

- Allow CV file uploads.
- Validate file type and size.
- Extract text from uploaded documents.
- Parse relevant candidate information.
- Generate a structured candidate profile.
- Allow users to review extracted information.
- Allow users to edit incorrect or incomplete information.
- Save the reviewed profile.
- Allow users to upload a replacement CV.
- Preserve previous CV versions when versioning is enabled.

### Extracted Information

The parser should attempt to identify:

**Personal Information**

- Full name.
- Email.
- Phone number.
- Location.
- Professional links.

**Professional Summary**

- Professional headline.
- Summary.
- Career objectives when available.

**Experience**

- Job title.
- Company.
- Employment period.
- Responsibilities.
- Achievements.

**Education**

- Institution.
- Degree.
- Field of study.
- Graduation period.

**Skills**

- Technical skills.
- Soft skills.
- Tools and technologies.
- Languages.

**Other Information**

- Certifications.
- Projects.
- Portfolio links.

### Important Rules

- Extracted information must not be treated as automatically verified.
- Users must be able to review and correct extracted information.
- Missing information must remain unknown rather than being invented.
- CV parsing failures must provide actionable feedback.
- Original CV files should remain accessible locally.

### Acceptance Criteria

- Users can upload valid PDF and DOCX files.
- Invalid files are rejected with clear messages.
- Extracted data is presented for review.
- Users can edit and save the candidate profile.
- The profile remains available after application restart.

---

## 6.3 Candidate Profile

**Description:** Maintain structured information about the candidate.

### Requirements

The candidate profile should contain:

- Personal information.
- Professional summary.
- Work experience.
- Education.
- Skills.
- Languages.
- Certifications.
- Projects.
- Portfolio and professional links.

Users must be able to manually edit profile information independently of the original CV.

### Acceptance Criteria

- Users can create and update their profile.
- Profile changes are persisted locally.
- Matching calculations use the latest reviewed profile.
- Missing fields do not produce fabricated candidate information.

---

## 6.4 Automatic Job Collection

**Description:** Automatically discover job listings from configured sources.

### Supported Sources

The initial target platforms are:

1. LinkedIn
2. Glints
3. Indeed
4. Remote OK
5. We Work Remotely
6. Wellfound

### Requirements

- Each source must have an independent adapter.
- Users can enable or disable individual sources.
- Users can configure available collection options.
- Users can initiate manual collection.
- Automatic collection runs periodically while the application is active.
- Collection progress must be visible.
- Collection results must be normalized.
- Duplicate listings must be identified.
- Collected jobs must be persisted locally.
- Collection errors must be isolated by source.
- Users can view the last collection time for each source.
- Users can view collection history.

### Collection Workflow

1. Read enabled source configurations.
2. Initialize the collection orchestrator.
3. Execute available source adapters.
4. Retrieve raw job listings.
5. Normalize the collected data.
6. Validate required fields.
7. Identify duplicate listings.
8. Persist valid records.
9. Update collection statistics.
10. Display collection results.

### Source Integration Constraints

Not every platform necessarily provides a publicly accessible API or RSS feed.

The implementation must:

- Use officially supported APIs or permitted public data access methods.
- Respect platform terms and access restrictions.
- Respect rate limits.
- Avoid bypassing authentication, CAPTCHA, or anti-bot protections.
- Never invent API endpoints.
- Never assume an adapter is operational without verification.
- Never expose private API credentials in client-side code.

If a source cannot be integrated through an allowed and technically viable method, mark it as unavailable or requiring additional infrastructure.

Do not replace a failed integration with unauthorized scraping.

### Automatic Collection Limitations

Because the MVP is a browser-based local application:

- Scheduled collection only runs while the application is active.
- Browser suspension and device sleep may delay execution.
- Collection must not be presented as a continuously running background service.
- Missed collection intervals should be handled gracefully.

### Acceptance Criteria

- Users can enable and disable sources.
- Manual collection can be initiated.
- Automatic collection works while the application is active.
- Each source reports its own collection result.
- One failed source does not terminate other collection tasks.
- Valid records are normalized and persisted.
- Duplicate records are not repeatedly inserted.
- Collection history is recorded.

---

## 6.5 Job Data Normalization

**Description:** Convert source-specific job data into a consistent internal job format.

### Required Normalized Fields

- Job ID.
- Job title.
- Company name.
- Job description.
- Requirements.
- Required skills.
- Location.
- Employment type.
- Work arrangement.
- Salary information.
- Experience requirements.
- Source identifier.
- Original job URL.
- Publication date.
- Collection date.

### Requirements

- Map source-specific fields into the internal job model.
- Handle missing information.
- Normalize employment types.
- Normalize work arrangements.
- Normalize location values where possible.
- Preserve the original job URL.
- Validate normalized records before persistence.

### Acceptance Criteria

Jobs from different sources must use the same internal data structure.

Missing information must be represented as unknown or null, not fabricated.

---

## 6.6 Job Deduplication

**Description:** Prevent duplicate job listings from appearing in the application.

### Requirements

The application should identify duplicates using a combination of:

- Source job identifier.
- Original job URL.
- Company name.
- Job title.
- Other relevant normalized attributes.

### Rules

- Prefer stable source identifiers when available.
- Normalize URLs before comparison.
- Do not automatically merge unrelated listings.
- Preserve source references when multiple sources point to the same opportunity.
- Avoid deleting manually maintained application data when updating job records.

### Acceptance Criteria

- Repeated collection does not create unnecessary duplicate records.
- Duplicate detection works across repeated collection runs.
- Different jobs from the same company remain separate.

---

## 6.7 Job Discovery

**Description:** Allow users to browse collected job listings.

### Requirements

Users can:

- Browse available jobs.
- Search by job title.
- Search by company.
- Search by keywords.
- Filter by source.
- Filter by location.
- Filter by remote, hybrid, or onsite.
- Filter by employment type.
- Filter by salary when available.
- Filter by experience level when available.
- Sort by publication date.
- Sort by collection date.
- Sort by match score.
- View job details.

### Acceptance Criteria

- Search and filters operate on collected local data.
- Multiple filters can be combined.
- Sorting produces predictable results.
- Clearing filters restores the default result set.
- Empty search results display an appropriate empty state.

---

## 6.8 Job Details

**Description:** Display complete information about a selected job.

### Requirements

Display:

- Job title.
- Company.
- Location.
- Employment type.
- Work arrangement.
- Salary information.
- Publication date.
- Source.
- Job description.
- Requirements.
- Required skills.
- Experience requirements.
- Match score.
- Match explanation.
- Original application URL.

### User Actions

- Save or unsave a job.
- Update job status.
- Open the original job listing.
- Add the job to application tracking.

### Acceptance Criteria

- Job details display normalized information.
- Missing fields are handled gracefully.
- The original source URL remains accessible.
- Users can navigate to the original listing to apply.

---

## 6.9 Job Matching Engine

**Description:** Evaluate the compatibility between the candidate profile and collected job listings.

Job Finder uses a combined matching strategy:

1. Rule-based matching.
2. AI-assisted matching.

Rule-based matching is the primary MVP matching mechanism.

AI-assisted matching is supplemental and must not prevent core functionality when unavailable.

### Rule-Based Matching

The matching engine should evaluate:

- Skills compatibility.
- Experience compatibility.
- Location compatibility.
- Employment type compatibility.
- Salary compatibility.

### Proposed Initial Scoring Weights

| Criteria        | Weight |
| --------------- | -----: |
| Skills          |    35% |
| Experience      |    20% |
| Location        |    20% |
| Employment Type |    15% |
| Salary          |    10% |
| Total           |   100% |

These are initial proposed weights and should be centralized, configurable, and documented in `MATCHING_RULES.md`.

### Matching Requirements

- Calculate a score for each eligible job.
- Produce a score between 0 and 100.
- Explain why a job matches.
- Identify matching skills.
- Identify missing required skills.
- Evaluate experience compatibility.
- Evaluate location compatibility.
- Evaluate employment type compatibility.
- Evaluate salary compatibility when information exists.
- Support recalculation when the candidate profile changes.
- Store matching results locally.
- Allow jobs to be sorted by match score.

### Unknown Information

The matching engine must distinguish between:

- Matching.
- Not matching.
- Unknown or insufficient information.

For example, if a job does not specify salary, the application must not automatically assume that the salary matches the user's preference.

Unknown information must be handled according to the scoring rules documented in `MATCHING_RULES.md`.

### AI-Assisted Matching

AI may provide additional analysis such as:

- Understanding semantic similarity between skills.
- Interpreting job descriptions.
- Comparing candidate experience with job responsibilities.
- Explaining transferable skills.
- Providing additional match insights.

AI results must be supplemental.

The AI implementation must not:

- Fabricate candidate experience.
- Invent job requirements.
- Override verified candidate information.
- Present uncertain conclusions as facts.

AI provider selection and credential handling require separate technical decisions.

Never expose private AI credentials in client-side source code.

### Acceptance Criteria

- Matching can run without an AI service.
- Each evaluated job receives a reproducible rule-based score.
- Match explanations are available.
- Missing information is handled explicitly.
- Matching can be recalculated after profile changes.
- AI unavailability does not break job discovery.

---

## 6.10 Best Matches

**Description:** Present jobs ranked according to candidate compatibility.

### Requirements

- Display jobs with calculated match results.
- Sort by highest match score.
- Show match percentage.
- Show important matching criteria.
- Show missing or insufficient qualifications.
- Allow users to open job details.
- Allow users to save jobs.
- Allow users to update job status.

### Acceptance Criteria

- Results reflect the latest available matching data.
- Jobs without matching results are not presented as scored opportunities.
- Sorting is consistent.
- Users can distinguish high, medium, and low compatibility.

---

## 6.11 Saved Jobs

**Description:** Allow users to bookmark interesting opportunities.

### Requirements

- Save a job.
- Remove a saved job.
- View all saved jobs.
- Search saved jobs.
- Filter saved jobs.
- Sort saved jobs.
- View job details.
- Update job status.

### Acceptance Criteria

- Saved jobs remain available after restarting the application.
- Removing a saved job does not delete the original job record.
- Saved job state is consistent across application pages.

---

## 6.12 Application Tracking

**Description:** Help users manage and monitor their job application progress.

### Application Statuses

The application must support:

| Status         | Description                                |
| -------------- | ------------------------------------------ |
| NEW            | Newly discovered job                       |
| SAVED          | Job saved for later                        |
| INTERESTED     | User is interested in applying             |
| APPLIED        | Application has been submitted             |
| INTERVIEW      | User has entered the interview process     |
| REJECTED       | Application was rejected                   |
| NOT_INTERESTED | User decided not to pursue the opportunity |

### Requirements

- Update job application status.
- Track application dates.
- Add personal notes.
- View applications by status.
- Display applications in a Kanban-style board.
- Open the original job listing.
- Preserve application history where applicable.

### Acceptance Criteria

- Users can move jobs between statuses.
- Status changes are persisted.
- Application records remain associated with their jobs.
- Users can view application progress.
- Refreshing the application does not reset statuses.

---

## 6.13 Job Source Management

**Description:** Manage the sources used for job collection.

### Requirements

- Display available job sources.
- Show source availability.
- Enable or disable individual sources.
- Display last collection time.
- Display last collection result.
- Display source-specific errors.
- Allow manual collection per source where supported.

### Acceptance Criteria

- Source configuration persists locally.
- Disabled sources are excluded from automatic collection.
- Source errors are visible.
- Source availability is not falsely reported.

---

## 6.14 Job Search Preferences

**Description:** Allow users to configure their job-search criteria.

### Preferences

- Target job titles.
- Target keywords.
- Preferred locations.
- Preferred countries.
- Remote preference.
- Employment types.
- Experience level.
- Salary expectations.
- Preferred job sources.
- Additional job-search filters.

### Requirements

- Users can create and update preferences.
- Preferences are stored locally.
- Preferences can be used by job filtering.
- Preferences can be used by matching calculations.
- Users can modify preferences without re-uploading their CV.

### Acceptance Criteria

- Preference changes persist.
- Matching and filtering use updated preferences.
- Missing preferences do not prevent job discovery.

---

## 6.15 CV Version Management

**Description:** Preserve previous CV versions and their associated candidate information.

### Requirements

- Upload a new CV version.
- Preserve the original uploaded document.
- Associate a CV version with its extracted profile.
- Allow users to select an active CV version.
- Recalculate matching after changing the active profile.
- Keep existing application records intact.

### Acceptance Criteria

- Uploading a new CV does not silently overwrite historical versions.
- Users can identify their active CV version.
- Matching uses the selected active profile.
- Previous application history remains available.

---

## 6.16 Data Export and Import

**Description:** Allow users to back up and restore their local application data.

### Export Requirements

The application must support exporting:

- Candidate profile.
- CV metadata and supported file data.
- Job listings.
- Saved jobs.
- Matching results.
- Applications.
- Job preferences.
- Source configurations.
- Collection history where appropriate.

The export format must be JSON.

### Import Requirements

- Validate imported JSON.
- Validate data structure and version.
- Handle duplicate records.
- Prevent accidental destructive overwrites.
- Provide import feedback.
- Support recovery from a previous export.

### Acceptance Criteria

- Users can export application data.
- Exported data can be imported.
- Invalid files are rejected.
- Import does not silently destroy existing user data.
- Export and import preserve relationships between records.

---

## 6.17 Settings

**Description:** Manage general application configuration.

### Requirements

- Manage application preferences.
- Manage collection settings.
- Configure available matching options.
- Manage data export and import.
- View application information.
- Reset application data with explicit confirmation.

### Acceptance Criteria

- Settings persist locally.
- Destructive actions require confirmation.
- Resetting data must clearly explain what will be deleted.

---

# 7. Non-Functional Requirements

## 7.1 Performance

- Application navigation should feel responsive.
- Search and filtering should operate efficiently on local data.
- Large job collections should not unnecessarily block the UI.
- Collection operations should run without freezing the interface.
- Expensive parsing and matching operations should be optimized when necessary.

## 7.2 Reliability

- Failed source integrations must not corrupt existing records.
- Partial collection failures must be isolated.
- Storage failures must be handled.
- Application state must remain consistent after errors.
- Data migrations must preserve existing information.

## 7.3 Privacy

- No account is required for MVP.
- Personal information remains in local browser storage.
- CV files must not be uploaded to an external service without explicit user consent.
- External AI services must not receive personal CV data without explicit user consent.
- No private credentials may be exposed in client-side source code.

## 7.4 Usability

- Navigation must be straightforward.
- Important actions must be accessible.
- Loading states must be displayed.
- Empty states must provide useful guidance.
- Errors must be understandable.
- The interface must be responsive.

## 7.5 Compatibility

The application should support modern browsers with:

- IndexedDB.
- ES modules.
- JavaScript enabled.
- Modern CSS features.
- Required browser APIs.

## 7.6 Maintainability

- Follow Feature-Sliced Design.
- Use strict TypeScript.
- Keep business logic modular.
- Use reusable components.
- Avoid unnecessary dependencies.
- Maintain automated tests.

---

# 8. Data Persistence Requirements

The application uses a local-first storage architecture.

| Data                  | Storage      |
| --------------------- | ------------ |
| Application settings  | localStorage |
| User preferences      | localStorage |
| Source configurations | localStorage |
| UI preferences        | localStorage |
| Job listings          | IndexedDB    |
| Candidate profile     | IndexedDB    |
| CV files              | IndexedDB    |
| Saved jobs            | IndexedDB    |
| Applications          | IndexedDB    |
| Matching results      | IndexedDB    |
| Collection history    | IndexedDB    |

IndexedDB should be the primary persistence mechanism for structured and large application data.

Dexie is the planned IndexedDB abstraction, subject to `TECH_STACK.md`.

### Persistence Rules

- Browser storage must be accessed safely in client-side contexts.
- Persistent records must be validated.
- Database schema must support migrations.
- Application data must not be stored exclusively in reactive memory.
- Storage errors must be handled.
- Export and import must support data portability.

---

# 9. Core User Workflows

## 9.1 First-Time Setup

1. User opens Job Finder.
2. User uploads a CV.
3. Application extracts CV text.
4. Application analyzes available information.
5. Application generates a candidate profile.
6. User reviews extracted information.
7. User corrects incomplete or inaccurate fields.
8. User saves the candidate profile.
9. User configures job-search preferences.
10. User enables supported job sources.
11. User initiates the first collection.
12. Application collects and normalizes jobs.
13. Matching engine evaluates collected jobs.
14. User views recommended opportunities.

## 9.2 Daily Job Discovery

1. User opens Job Finder.
2. Application loads locally stored data.
3. Application checks whether scheduled collection is due.
4. Enabled sources are collected when possible.
5. New jobs are normalized and deduplicated.
6. Matching is recalculated for relevant new or changed records.
7. Dashboard statistics are updated.
8. User reviews Best Matches.
9. User opens interesting job details.
10. User saves or applies through the original job platform.

## 9.3 Apply to a Job

1. User discovers an interesting job.
2. User reviews job details.
3. User reviews match analysis.
4. User opens the original job listing.
5. User completes the application on the external platform or employer website.
6. User returns to Job Finder.
7. User updates the job status to APPLIED.
8. User records the application date and optional notes.
9. Application progress is tracked locally.

Job Finder does not automatically submit applications.

## 9.4 Improve CV and Re-Match

1. User identifies a job with relevant requirements.
2. User reviews missing skills or experience.
3. User updates their CV outside or within the supported CV management workflow.
4. User uploads the updated CV.
5. Application extracts and analyzes the new CV.
6. User reviews the extracted profile.
7. User saves the new CV version.
8. User selects the active profile.
9. Matching calculations are updated.
10. User reviews updated recommendations.

The application must not claim that adding a keyword automatically makes the candidate qualified.

---

# 10. Business Rules

The following rules apply throughout the application.

1. Every collected job must have a source reference when available.
2. Every normalized job must follow the internal job data model.
3. Duplicate listings must be handled before creating new records.
4. Missing job information must remain unknown.
5. Candidate information must not be fabricated.
6. Matching scores must be explainable.
7. AI matching must remain supplemental.
8. Job status must be persisted.
9. Saved jobs must not be deleted when their saved status changes.
10. Application history must remain associated with the relevant job.
11. A new CV version must not silently overwrite previous versions.
12. Source failures must not stop unrelated source integrations.
13. External job applications must be completed on the original platform.
14. Local data must be exportable.
15. No automatic destructive data operations are permitted without appropriate user confirmation.

---

# 11. MVP Definition of Done

The MVP is considered complete when all of the following conditions are satisfied.

## Core Application

- [ ] Application runs successfully.
- [ ] Main navigation works.
- [ ] Responsive layouts are implemented.
- [ ] Data persists after refresh.

## CV Management

- [ ] PDF upload works.
- [ ] DOCX upload works.
- [ ] Text extraction works.
- [ ] Candidate profile extraction works.
- [ ] Profile review and editing work.
- [ ] CV version management works.

## Job Collection

- [ ] Source adapter architecture is implemented.
- [ ] Supported integrations are verified individually.
- [ ] Manual collection works.
- [ ] Automatic collection works while the application is active.
- [ ] Normalization works.
- [ ] Deduplication works.
- [ ] Collection history is available.
- [ ] Source failures are isolated.

## Job Discovery

- [ ] Job listings are displayed.
- [ ] Search works.
- [ ] Filtering works.
- [ ] Sorting works.
- [ ] Job details work.
- [ ] Original job links work.

## Matching

- [ ] Rule-based matching works.
- [ ] Matching scores are calculated.
- [ ] Match explanations are displayed.
- [ ] Unknown information is handled correctly.
- [ ] Matching can be recalculated.
- [ ] AI matching does not become a mandatory dependency.

## Job Management

- [ ] Jobs can be saved.
- [ ] Saved jobs can be removed.
- [ ] Application statuses can be updated.
- [ ] Application notes can be maintained.
- [ ] Application tracking works.

## Data Management

- [ ] Data export works.
- [ ] Data import works.
- [ ] Imported data is validated.
- [ ] Database migrations work.
- [ ] Destructive actions require confirmation.

## Quality Assurance

- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] Important E2E workflows pass.
- [ ] Type checking passes.
- [ ] Production build succeeds.

---

# 12. Future Enhancements

The following features may be considered after MVP.

- Background job collection through additional infrastructure.
- Optional cloud synchronization.
- AI-powered CV improvement suggestions.
- AI-generated cover letters.
- AI-assisted job application preparation.
- More job source integrations.
- Advanced job market analytics.
- Browser extension.
- Email notifications.
- Job application reminders.
- Advanced CV comparison.
- Multi-profile support.
- Automated application workflows with explicit user approval.

These features must not delay the initial MVP.

---

# 13. Technical Documentation References

The following documents provide implementation details:

| Document                 | Responsibility                              |
| ------------------------ | ------------------------------------------- |
| `JOB_FINDER_APP_FLOW.md` | User flows and interaction sequences        |
| `TECH_STACK.md`          | Technology choices and configuration        |
| `ARCHITECTURE.md`        | Feature-Sliced Design and module boundaries |
| `DATA_MODEL.md`          | Data structures and relationships           |
| `SOURCE_INTEGRATIONS.md` | Job source integration specifications       |
| `MATCHING_RULES.md`      | Matching criteria and scoring algorithm     |
| `UI_DESIGN.md`           | Design system and visual requirements       |
| `STORAGE.md`             | Persistence and database implementation     |
| `TESTING.md`             | Testing strategy and conventions            |
| `IMPLEMENTATION_PLAN.md` | Development phases and task breakdown       |
| `CLAUDE.md`              | Instructions for AI-assisted development    |

---

# 14. Instructions for Implementation

This document defines the product requirements and expected behavior.

Claude Code must:

1. Treat this document as the primary product requirements reference.
2. Follow `ARCHITECTURE.md` when organizing code.
3. Follow `TECH_STACK.md` when selecting technologies.
4. Follow `JOB_FINDER_APP_FLOW.md` when implementing user workflows.
5. Implement features according to the MVP scope.
6. Avoid implementing out-of-scope functionality without approval.
7. Never invent unsupported external integrations.
8. Never fabricate job or candidate information.
9. Implement acceptance criteria for each feature.
10. Update implementation progress as tasks are completed.

If requirements are ambiguous, contradictory, or technically infeasible, explain the issue and request clarification before making significant product decisions.

**The objective is to build a reliable, local-first personal job discovery and matching application that reduces manual job searching and helps users manage their job applications efficiently.**
