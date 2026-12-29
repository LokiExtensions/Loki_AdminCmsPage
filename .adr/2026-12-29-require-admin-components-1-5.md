# Require Loki Admin Components 1.5

- Date: 2026-12-29
- Status: Accepted

## Context
The constraint `^1.2` allowed versions of `loki/magento2-admin-components` without the UI component form support that the CMS page form needs. Native WYSIWYG, Page Builder, media gallery, widget and variable authoring is only available from version 1.5.

## Decision
Require `loki/magento2-admin-components:^1.5`.

## Consequences
- Backward compatibility: installations pinned to an older Loki Admin Components can not install this module version.
- Behavior: the CMS page form uses the native Magento content editors.

## Upgrade notes
Update `loki/magento2-admin-components` together with this module.
