# Loki_AdminCmsPage

**A drop-in alternative for the CMS Pages grid in the Magento 2 Admin Panel (**Content > Pages (Loki)**), built with [Loki Admin Components](https://github.com/LokiExtensions/Loki_AdminComponents) instead of the KnockoutJS-based UI components.**

The grid is driven by the core UI component `cms_page_listing`. Columns, filters, keyword search, sorting, paging, mass actions (Delete, Disable, Enable), inline editing, row actions and toolbar buttons come from that listing. The Loki grid shares its bookmarks (current state and saved views) with the core grid, and posts its mass actions and inline edits to the original core controllers.

## Installation
```bash
composer require loki/magento2-admin-cms-page
bin/magento module:enable Loki_AdminCmsPage
```

## Permissions
The grid requires the ACL resource `Magento_Cms::page`. Inline editing requires `Magento_Cms::save`, like in the core grid.
