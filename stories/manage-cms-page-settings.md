%title: Manage CMS page assignments and design in the Loki form
%status: complete
---

**As a** content editor,
**I want to** manage store views and design of a CMS page,
**So that** each page is shown where and how I intend.

## Acceptance Criteria

### when-store-view-is-assigned

**Given** a page assigned to all store views
**When** I assign one store view and save
**Then** only that assignment is stored and shown again.

Test: `Test/Playwright/cms-page-form-assignments.spec.ts`, "a store view assignment is saved and shown again".

### when-layout-is-changed

**Given** a page with a one column layout
**When** I select another layout and save
**Then** the storefront page uses that layout.

Test: `Test/Playwright/cms-page-form-assignments.spec.ts`, "the design layout is saved and applied on the storefront".

### when-design-update-is-scheduled

**Given** a page without a scheduled design update
**When** I set a date range including today with another theme and layout and save
**Then** the values are stored and shown again and the storefront page uses the scheduled theme.

Test: `Test/Playwright/cms-page-form-assignments.spec.ts`, "a scheduled theme update is saved and applied within its date range".

### when-page-with-scheduled-dates-is-saved

**Given** a page with a scheduled design date range
**When** I change only the title and save
**Then** the dates stay unchanged.

Test: `Test/Playwright/cms-page-form-assignments.spec.ts`, "saving an unrelated field keeps the scheduled design dates".

### when-identifier-already-exists

**Given** another page uses the identifier I enter
**When** I save an existing page
**Then** the server error is shown, nothing is saved and the form shows the stored values, like in the core form.

Test: `Test/Playwright/cms-page-form-assignments.spec.ts`, "a duplicate identifier shows the server error and saves nothing".

### when-new-page-identifier-already-exists

**Given** another page uses the identifier I enter
**When** I save a new page
**Then** the server error is shown, my input is retained and no page is created.

Test: `Test/Playwright/cms-page-form-assignments.spec.ts`, "a duplicate identifier on a new page shows the server error and keeps the input".
