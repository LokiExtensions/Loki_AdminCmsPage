%title: Manage CMS pages in the Loki grid
%status: complete
---

**As a** content editor,
**I want to** browse and change many CMS pages in the Loki grid,
**So that** I can work the same way as in the core grid.

## Acceptance Criteria

### when-results-exceed-page-size

**Given** more matching pages than the page size
**When** I go to the next and previous page
**Then** every matching page is shown exactly once.

Test: `Test/Playwright/cms-page-grid-controls.spec.ts`, "pages through the matching rows".

### when-column-is-toggled

**Given** a visible column
**When** I hide or show it
**Then** the choice applies to the Loki and core grid.

Test: `Test/Playwright/cms-page-grid-controls.spec.ts`, "hiding and showing a column is shared with the core grid".

### when-pages-are-enabled

**Given** a selected disabled page
**When** I choose "Enable"
**Then** only the selected page is enabled.

Test: `Test/Playwright/cms-page-grid-controls.spec.ts`, "\"Enable\" enables only the selected pages".

### when-delete-is-cancelled-or-confirmed

**Given** selected pages
**When** I cancel the "Delete" confirmation
**Then** nothing is deleted
**And** confirming it deletes only the selected pages.

Test: `Test/Playwright/cms-page-grid-controls.spec.ts`, "cancelling \"Delete\" keeps the pages, confirming removes them".

### when-rows-are-excluded-on-several-pages

**Given** all matching pages are selected
**When** I deselect rows on different grid pages and run a mass action
**Then** the deselected pages stay unchanged.

Test: `Test/Playwright/cms-page-grid-controls.spec.ts`, "\"Select All\" keeps exclusions made on several pages".

### when-inline-edit-is-rejected

**Given** an inline edit using an identifier of another page
**When** I save it
**Then** the error is reported and the page is unchanged.

Test: `Test/Playwright/cms-page-grid-controls.spec.ts`, "a rejected inline edit reports the error and changes nothing".

### when-bookmark-is-saved-in-core-grid

**Given** a search or view saved in the core grid
**When** I open the Loki grid
**Then** the same search or view is applied.

Test: `Test/Playwright/cms-page-grid-controls.spec.ts`, "a core grid search is restored in the Loki grid" and "a view saved in the core grid is available in the Loki grid".

### when-test-bookmarks-are-reset

**Given** grid bookmarks of the test administrator and of another administrator
**When** the test state is reset
**Then** only the bookmarks of the test administrator are removed.

Test: `Test/Playwright/bookmark-isolation.spec.ts`, "resetting bookmarks keeps the bookmarks of other admin users".
