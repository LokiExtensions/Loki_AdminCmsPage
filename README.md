# Loki_AdminCmsPage

<!-- badges.specs.start -->
<div class="github-specs-badges">

![Magento version](https://img.shields.io/badge/Magento-2.4.6%20%7C%202.4.9-orange)
![PHP version](https://img.shields.io/badge/PHP-8.2%E2%80%938.5-777BB4)
![License](https://img.shields.io/badge/License-OSL--3.0-blue)
![Latest Version](https://img.shields.io/packagist/v/loki/magento2-admin-cms-page)

</div>
<!-- badges.specs.end -->


**A drop-in alternative for the CMS Pages grid in the Magento 2 Admin Panel (**Content > Pages (Loki)**), built with [Loki Admin Components](https://github.com/LokiExtensions/Loki_AdminComponents) instead of the KnockoutJS-based UI components.**

The grid is driven by the core UI component `cms_page_listing`. Columns, filters, keyword search, sorting, paging, mass actions (Delete, Disable, Enable), inline editing, row actions and toolbar buttons come from that listing. The Loki grid shares its bookmarks (current state and saved views) with the core grid, and posts its mass actions and inline edits to the original core controllers.

Editing a page (**Edit** in the grid, or **Add New Page**) opens a Loki form driven by the core UI component `cms_page_form`. Its fields, defaults and buttons (Back, Delete Page, Save, Save & Duplicate, Save & Close) come from that form, and saving or deleting posts to the original core controllers (`cms/page/save`, `cms/page/delete`). Afterwards, you return to the Loki pages.

## Installation
```bash
composer require loki/magento2-admin-cms-page
bin/magento module:enable Loki_AdminCmsPage
```

## Permissions
The grid requires the ACL resource `Magento_Cms::page`. Inline editing requires `Magento_Cms::save`, like in the core grid.

## Browser tests
The tests in `Test/Playwright/` change data and configuration. Run them with a single worker against a disposable shop, logged in as a dedicated test administrator.

## Current status

<!-- badges.test.start -->
<div class="github-pipeline-badges">

![Static Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsPage/static-tests.yml?label=static-tests)
![Unit Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsPage/unit-tests.yml?label=unit-tests)
![Integration Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsPage/integration-tests.yml?label=integration-tests)
![Playwright](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsPage/playwright.yml?label=playwright)
![DI Compilation](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsPage/compile.yml?label=compile)

</div>
<!-- badges.test.end -->
