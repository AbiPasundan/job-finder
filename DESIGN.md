# DESIGN.md

1. Design System
   Follow these established design decisions:

Visual style: Minimal, clean, professional SaaS dashboard.

Primary accent: Indigo (#4F46E5).

Typography: Inter.

Cards: White surfaces with subtle neutral borders, not excessive shadows.

Sidebar: Fixed, expanded, always visible on desktop.

Layout: Desktop-first, responsive.

Background: Very light cool gray / off-white.

Primary text: Dark navy / near-black.

Secondary text: Muted gray.

Border: Subtle cool gray.

Border radius: 8–12px.

Spacing: Consistent 8px spacing system.

Icons: Simple outlined Material Symbols or Lucide icons.
Avoid excessive gradients, glassmorphism, oversized illustrations, colorful backgrounds, and unnecessary decorative elements. 2. Application Layout
Use the same global application shell as the other Job Finder pages.
Left Sidebar (fixed, 256px width):
Brand:

Job Finder logo with indigo icon.

Product subtitle: AI Career Engine.

Version badge: V1.4.
Navigation:
Workspace:

Dashboard

Discover Jobs

Recommendations (badge: 86)

Saved Jobs

Applications (ACTIVE STATE)
My Profile:

My CV

Preferences
System:

Sources

Settings
Bottom sidebar:

Pro Subscription card.

User profile with avatar, name, email, and logout button.
Highlight Applications as the active navigation item using the established indigo active state.
Top Header (64px height):

Breadcrumb: Workspace > Applications.

Command palette search field with keyboard shortcut ⌘ K.

Notification icon.

Help icon.

User avatar and dropdown. 3. Page Header
Title: Applications
Subtitle: "Track your job applications, monitor progress, and stay organized throughout your job search."
Right side:

Primary button: "+ Add Application"

Secondary button: Export (download icon). 4. Application Overview Statistics
Create four compact statistic cards in a horizontal row.
Card 1:

Label: Total Applications

Value: 24

Icon: Briefcase

Supporting text: All submitted applications.
Card 2:

Label: In Progress

Value: 12

Icon: Clock

Supporting text: Waiting for updates.

Accent: Indigo.
Card 3:

Label: Interviews

Value: 5

Icon: Calendar / Users

Supporting text: Interview stages.

Accent: Blue.
Card 4:

Label: Offers

Value: 2

Icon: Trophy

Supporting text: Received offers.

Accent: Green.
Use subtle icon containers, white backgrounds, and thin borders. Keep cards compact and consistent. 5. Application Pipeline
Below the statistics, create a horizontal application pipeline overview.
Display five stages:

Applied — 8

Screening — 4

Interview — 5

Offer — 2

Rejected — 5
Each stage should have:

Stage name.

Application count.

A subtle colored indicator.

A clean horizontal visual representation of the pipeline.
Use neutral gray for Applied, indigo for Screening, blue for Interview, green for Offer, and muted red for Rejected.
Keep this section compact. It should not dominate the page. 6. Application Management Section
Create the main application management area.
Section header:

Title: All Applications

Subtitle: Manage and monitor your submitted job applications.
Toolbar:
Search input: Placeholder: "Search by job title or company..."
Filter dropdowns:

Status: All Statuses, Applied, Screening, Interview, Offer, Rejected, Withdrawn.

Date Applied: All Time, Last 7 Days, Last 30 Days, Last 3 Months.

Job Type: All Types, Full-time, Part-time, Contract, Internship.
View controls:

List view (default active).

Compact filter icon if needed. 7. Applications Table
Create a clean, professional table with subtle row separators.
Columns:

Job Position

Job title.

Company name.

Company logo or initials.

Date Applied

Application submission date.

Status

Colored status badge.

Last Updated

Last activity date.

Next Step

Short description of the next action or upcoming event.

Actions

Three-dot menu.
Populate the table with realistic example data:
Row 1:

Position: Frontend Developer

Company: Acme Technologies

Date Applied: Nov 10, 2026

Status: Interview

Last Updated: Nov 12, 2026

Next Step: Technical Interview — Nov 15
Row 2:

Position: Junior Go Developer

Company: Tech Solutions

Date Applied: Nov 08, 2026

Status: Screening

Last Updated: Nov 11, 2026

Next Step: Awaiting recruiter response
Row 3:

Position: Software Engineer Intern

Company: Digital Labs

Date Applied: Nov 06, 2026

Status: Applied

Last Updated: Nov 06, 2026

Next Step: Follow up with recruiter
Row 4:

Position: Backend Developer

Company: Cloud Systems

Date Applied: Nov 03, 2026

Status: Rejected

Last Updated: Nov 09, 2026

Next Step: Application closed
Row 5:

Position: Junior Software Engineer

Company: Future Labs

Date Applied: Nov 01, 2026

Status: Offer

Last Updated: Nov 12, 2026

Next Step: Review offer — Deadline Nov 18
Row 6:

Position: React Developer

Company: Pixel Studio

Date Applied: Oct 28, 2026

Status: Screening

Last Updated: Nov 10, 2026

Next Step: Waiting for assessment
Status badge colors:

Applied: Neutral gray.

Screening: Indigo.

Interview: Blue.

Offer: Green.

Rejected: Muted red.

Withdrawn: Gray.
Make job titles visually prominent and company names secondary. 8. Application Detail Interaction
When a user clicks an application row, it should be possible to open a detailed application view.
For this screen design, show a right-side detail panel or slide-over drawer for the selected application.
The panel should contain:

Job title and company name.

Current application status.

Date applied.

Original job posting link.

Application timeline.
Timeline example:

Nov 10 — Application submitted.

Nov 11 — Application viewed.

Nov 12 — Recruiter contacted you.

Nov 15 — Technical interview scheduled.
Include:

Update Status button.

Add Note button.

Edit Application button.

Delete Application option.
Keep this panel visually consistent with the rest of the application. 9. Add Application Interaction
The "+ Add Application" button should open a modal dialog containing:

Job Title.

Company Name.

Job Posting URL.

Date Applied.

Application Status.

Notes (optional).
Buttons:

Cancel

Save Application
Keep the form compact and straightforward. 10. Empty State
Also consider the empty state when the user has not added any applications:

Simple briefcase illustration or icon.

Heading: "No applications yet"

Description: "Start tracking your job applications to stay organized and never miss an opportunity."

CTA: "Add Your First Application"
Do not make the empty state the primary screen. The main design should show the populated application dashboard. 11. UX Requirements

Prioritize information hierarchy and scannability.

Keep the statistics compact.

The application table should be the primary focus.

Make status indicators immediately recognizable.

Ensure the layout works within a standard 1440px desktop viewport.

Avoid excessive vertical scrolling.

Use consistent spacing and component dimensions.

Use realistic application data.

Maintain clear visual distinction between interactive controls and informational elements. 12. Final Output
Generate a polished, high-fidelity desktop UI design for the Job Finder Applications page.
The result must look like a natural continuation of the existing Job Finder application, not a completely different product.
Prioritize usability, consistency, and professional SaaS dashboard aesthetics.

# Job Finder — Design System & UI Implementation Guidelines

## 1. Overview

This document defines the visual design system, UI conventions, layout specifications, and implementation guidelines for the Job Finder application.

The purpose of this document is to ensure that the implemented application consistently follows the approved UI/UX designs created using Google Stitch and exported to Figma.

### Design References

- Primary design reference: Google Stitch / Figma.
- Design implementation reference: This document.
- UI framework: SvelteKit.
- Styling: Tailwind CSS.
- Typography: Inter.

**Important:** The approved Stitch/Figma designs are the primary source of truth for visual appearance. This document provides implementation guidelines and clarifies design decisions.

Before implementing or modifying any page, inspect its corresponding Figma design.

---

## 2. Design Principles

The application must follow these design principles:

### 2.1 Minimal and Clean

- Keep the interface clean and professional.
- Avoid unnecessary decorative elements.
- Prioritize content readability.
- Use whitespace effectively.
- Avoid excessive gradients, shadows, and visual effects.

### 2.2 Consistency

- Reuse established UI components.
- Maintain consistent spacing, typography, and colors.
- Follow the same visual language across all application pages.
- Avoid introducing new styles without a clear reason.

### 2.3 Information Density

Job Finder is an information-oriented application.

- Display relevant job information efficiently.
- Avoid excessively large cards.
- Keep job listings easy to scan.
- Prioritize important information such as job title, company, location, salary, employment type, and match score.

### 2.4 Usability

- Make primary actions easy to discover.
- Provide clear visual feedback for interactions.
- Maintain predictable navigation.
- Use appropriate loading, empty, and error states.

---

## 3. Visual Identity

### 3.1 General Style

| Property           | Specification                |
| ------------------ | ---------------------------- |
| Design style       | Modern Minimalist            |
| Primary accent     | Indigo                       |
| Typography         | Inter                        |
| Layout             | Fixed Sidebar + Main Content |
| Sidebar            | Expanded by default          |
| Cards              | Border-based                 |
| Shadows            | Subtle and minimal           |
| Corners            | Consistently rounded         |
| Overall appearance | Professional and clean       |

### 3.2 Color System

Use the approved Stitch/Figma design tokens whenever available.

The following semantic color roles should be maintained:

| Token              | Purpose                                   |
| ------------------ | ----------------------------------------- |
| Primary            | Main brand and interactive elements       |
| Primary Foreground | Text/icons on primary backgrounds         |
| Background         | Main application background               |
| Surface            | Cards, panels, and elevated content       |
| Foreground         | Primary text                              |
| Muted              | Secondary text and supporting information |
| Border             | Dividers and component outlines           |
| Success            | Successful states                         |
| Warning            | Warnings and attention states             |
| Destructive        | Errors and destructive actions            |
| Info               | Informational states                      |

**Implementation rules:**

- Do not hardcode colors repeatedly throughout components.
- Define reusable semantic color tokens.
- Use the exact color values from Stitch/Figma when available.
- Ensure sufficient contrast between foreground and background.
- Support light and dark themes only if they are included in the approved design scope.

---

## 4. Typography

### 4.1 Font Family

Use Inter as the primary font throughout the application.

### 4.2 Typography Hierarchy

| Element         | Usage                            |
| --------------- | -------------------------------- |
| Page Title      | Main page heading                |
| Section Heading | Section titles                   |
| Card Title      | Job titles and card headings     |
| Body            | Main descriptive content         |
| Secondary       | Supporting information           |
| Caption         | Metadata, timestamps, and labels |

### 4.3 Typography Rules

- Maintain a clear hierarchy between headings and body text.
- Use font weights consistently.
- Avoid unnecessarily large text.
- Ensure long job titles and descriptions wrap correctly.
- Use tabular numbers where numerical alignment matters.

Follow the exact font sizes and weights from the approved Figma designs whenever available.

---

## 5. Spacing and Layout

### 5.1 General Layout

The application uses a fixed sidebar layout.

Main structural elements:

1. Application Sidebar
2. Application Header / Top Navigation
3. Main Content Area
4. Optional Secondary Content Panel

### 5.2 Sidebar

The sidebar must:

- Remain fixed during normal page scrolling.
- Be expanded by default.
- Maintain consistent width across application pages.
- Clearly indicate the currently active navigation item.
- Use consistent icon sizes and alignment.
- Group navigation items logically.

Navigation sections:

- Workspace
- My Profile
- System

Refer to the approved Figma design for the exact navigation labels, grouping, and dimensions.

### 5.3 Main Content

- Main content must use available horizontal space efficiently.
- Maintain consistent page padding.
- Avoid unnecessary horizontal scrolling.
- Use responsive layouts for smaller screens.

### 5.4 Spacing Scale

Use a consistent spacing scale based on the design tokens.

Avoid arbitrary spacing values when an existing spacing token can be reused.

---

## 6. Component Design Guidelines

All reusable UI components must follow a consistent visual style.

### 6.1 Buttons

Button variants:

- Primary
- Secondary
- Outline
- Ghost
- Destructive

Guidelines:

- Use clear action labels.
- Maintain consistent heights and padding.
- Provide hover, focus, active, and disabled states.
- Avoid using multiple primary buttons in the same visual context unless necessary.

### 6.2 Cards

Cards are primarily border-based.

Guidelines:

- Use consistent border colors.
- Maintain consistent internal padding.
- Avoid excessive shadows.
- Use clear separation between card sections.
- Ensure content remains readable.

### 6.3 Inputs

Input components must:

- Have consistent heights.
- Include clear focus states.
- Support disabled and error states.
- Display labels and placeholders appropriately.
- Provide helpful validation messages.

### 6.4 Badges

Badges are used for:

- Employment type.
- Job status.
- Match categories.
- Application status.
- Job source.

Use semantic colors consistently. Do not use colors purely for decoration.

### 6.5 Icons

- Use a consistent icon library.
- Prefer Lucide icons.
- Maintain consistent icon sizing.
- Avoid mixing unrelated icon styles.
- Use icons that clearly communicate their purpose.

---

## 7. Page-Specific Design Specifications

The following pages must follow their corresponding approved Stitch/Figma designs.

### 7.1 Dashboard

Purpose: Provide an overview of the user's job search activity.

Expected elements:

- Dashboard overview.
- Job search statistics.
- Recent job activity.
- Application overview.
- Relevant recommendations.

### 7.2 Discover Jobs

Purpose: Help users discover and explore available job opportunities.

Expected elements:

- Job search input.
- Location filters.
- Additional job filters.
- Job listing panel.
- Job detail panel.
- Match score.
- Job source information.

Layout:

- Use a split-pane layout.
- Job listings should remain easy to scan.
- Selected job details should appear in the secondary panel.
- Maintain clear visual separation between the two panels.

### 7.3 Job Details

Purpose: Display comprehensive information about a selected job.

Expected elements:

- Job title.
- Company information.
- Location.
- Salary information when available.
- Employment type.
- Job description.
- Requirements.
- Required skills.
- Match information.
- External application link.

### 7.4 Recommendations

Purpose: Display jobs that match the user's CV and preferences.

Expected elements:

- Match score.
- Matching skills.
- Missing skills.
- Job information.
- Recommendation explanations.
- Actions to save or apply.

### 7.5 My CV

Purpose: Allow users to upload, manage, and review their CV.

Expected elements:

- CV upload area.
- Current CV information.
- File information.
- CV parsing status.
- Extracted skills.
- Work experience.
- Education.
- Projects.
- CV update actions.

### 7.6 Saved Jobs

Purpose: Display job opportunities saved by the user.

Expected elements:

- Saved job listings.
- Job status.
- Company information.
- Save date.
- Remove saved job action.
- View job details action.

### 7.7 Applications

Purpose: Track the user's job application progress.

Expected elements:

- Application overview.
- Application statistics.
- Application list.
- Application status.
- Company information.
- Application date.
- External application link.
- Status update actions.

---

## 8. Interaction States

Every interactive component must support appropriate UI states.

### 8.1 Hover

- Provide subtle visual feedback.
- Do not use excessive animations.
- Maintain consistent behavior across components.

### 8.2 Focus

- Provide visible keyboard focus indicators.
- Ensure keyboard accessibility.
- Do not remove focus outlines without providing an alternative.

### 8.3 Active / Selected

- Clearly indicate selected navigation items.
- Highlight selected job listings.
- Show the active state of filters and controls.

### 8.4 Disabled

- Use appropriate visual treatment.
- Prevent interactions when disabled.
- Maintain sufficient readability.

### 8.5 Loading

Provide loading indicators for:

- Job collection.
- CV parsing.
- Job matching.
- Data loading.
- Search operations.

### 8.6 Empty States

Every page that displays dynamic data must have an appropriate empty state.

Examples:

- No jobs found.
- No saved jobs.
- No applications.
- No CV uploaded.
- No recommendations available.

### 8.7 Error States

Display clear error messages with actionable recovery guidance whenever possible.

---

## 9. Responsive Design

The desktop design is the primary reference.

The application must also remain usable on smaller screens.

### Desktop

- Expanded fixed sidebar.
- Full application header.
- Split-pane job discovery layout.
- Efficient use of available horizontal space.

### Tablet

- Adapt sidebar behavior to available width.
- Reduce unnecessary horizontal spacing.
- Preserve readable job information.
- Adjust split-pane proportions.

### Mobile

- Replace the desktop sidebar with an appropriate mobile navigation pattern.
- Stack content vertically.
- Convert split-pane layouts into a single-column experience.
- Ensure buttons and interactive elements are touch-friendly.
- Prevent horizontal overflow.
- Preserve access to all primary application features.

Use exact breakpoints from the design system if available. Otherwise, use standard Tailwind responsive breakpoints and validate the resulting layout.

---

## 10. Accessibility

The implementation should follow WCAG 2.2 AA principles where applicable.

Requirements:

- Semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Sufficient color contrast.
- Accessible form labels.
- Appropriate ARIA attributes when needed.
- Descriptive button labels.
- Alternative text for meaningful images.
- Do not communicate status through color alone.

---

## 11. Animation and Transitions

Keep animations subtle and purposeful.

Allowed examples:

- Sidebar transitions.
- Dropdown opening and closing.
- Modal transitions.
- Button hover transitions.
- Loading indicators.
- Selection feedback.

Avoid:

- Excessive motion.
- Unnecessary animated backgrounds.
- Distracting effects.
- Long transition durations.

Respect the user's reduced-motion preference.

---

## 12. Design Implementation Rules for Claude Code

Claude Code must follow these rules when implementing the UI.

### 12.1 Design Reference

- Always inspect the corresponding Figma/Stitch design before implementing a page.
- Treat approved designs as the primary visual reference.
- Do not redesign existing pages without explicit instructions.
- Do not invent additional UI elements unless required by functionality.

### 12.2 Component Reusability

- Reuse existing components whenever possible.
- Avoid duplicating component implementations.
- Keep components focused on a single responsibility.
- Follow the component architecture defined in the project documentation.

### 12.3 Styling

- Use Tailwind CSS consistently.
- Prefer semantic design tokens.
- Avoid unnecessary inline styles.
- Avoid arbitrary values when existing design tokens are sufficient.
- Maintain visual consistency across pages.

### 12.4 Implementation Accuracy

- Match the Figma layout as closely as reasonably possible.
- Preserve typography, spacing, colors, borders, and component dimensions.
- Do not replace designed components with generic UI elements.
- Validate the implementation against the reference design.

### 12.5 Scope Control

- Do not introduce unnecessary libraries.
- Do not add features outside the defined product scope.
- Do not modify the approved design system without justification.
- Ask for clarification when an important design decision is ambiguous.

---

## 13. Design Quality Checklist

Before considering a page complete, verify:

- [ ] The implementation matches the approved Figma design.
- [ ] Typography is consistent.
- [ ] Colors follow the design tokens.
- [ ] Spacing and alignment are consistent.
- [ ] Reusable components are used appropriately.
- [ ] Interactive states are implemented.
- [ ] Loading states are implemented.
- [ ] Empty states are implemented.
- [ ] Error states are implemented.
- [ ] Responsive behavior is functional.
- [ ] Keyboard accessibility is considered.
- [ ] No unnecessary visual elements have been introduced.

---

## 14. Final Instructions

The approved Stitch/Figma designs define the intended visual appearance of Job Finder.

This document defines how those designs should be implemented consistently in code.

When there is a conflict:

1. Follow explicit product requirements in PRD.md.
2. Follow approved architecture and technical decisions in ARCHITECTURE.md and TECH_STACK.md.
3. Follow the approved Stitch/Figma design for visual appearance.
4. Use this document for implementation conventions and consistency.

Do not make independent design decisions that significantly change the approved UI/UX.

If a required design detail is missing, choose the simplest consistent solution or request clarification before making a significant change.
