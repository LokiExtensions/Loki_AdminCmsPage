%title: Author CMS page content in the Loki form
%status: complete
---

**As a** content editor,
**I want to** edit CMS pages with the native Magento authoring tools,
**So that** existing content keeps rendering on the storefront.

## Acceptance Criteria

### when-unrelated-field-is-saved

**Given** a page with HTML, media, widget, variable and store URL directives
**When** I change only the title and save
**Then** the content is stored unchanged.

Test: `Test/Playwright/cms-page-content.spec.ts`, "saving an unrelated field preserves HTML and directives".

### when-page-is-viewed-on-storefront

**Given** a saved page with directives
**When** I open it on the storefront
**Then** the HTML and the output of every directive are shown.

Test: `Test/Playwright/cms-page-content.spec.ts`, "the storefront renders the saved HTML and directives".

### when-page-contains-page-builder-markup

**Given** Page Builder is enabled and a page contains Page Builder markup
**When** I change only the title and save
**Then** the markup is stored unchanged and rendered on the storefront.

Test: `Test/Playwright/cms-page-content.spec.ts`, "saving an unrelated field preserves Page Builder markup".

### when-insert-button-is-clicked

**Given** the native WYSIWYG editor is shown
**When** I click "Insert Widget...", "Insert Variable..." or "Insert Image..."
**Then** the matching native dialog opens.

Test: `Test/Playwright/cms-page-content.spec.ts`, "opens the native dialog".

### when-source-content-is-edited

**Given** the native editor shows the source view
**When** I replace the content and save
**Then** the content is stored as entered.

Test: `Test/Playwright/cms-page-content.spec.ts`, "content edited in the source view is saved unchanged".
