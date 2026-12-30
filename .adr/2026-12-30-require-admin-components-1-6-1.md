# Require Loki Admin Components 1.6.1

- Date: 2026-12-30
- Status: Accepted

## Context
In Loki Admin Components 1.5.0 and 1.6.0, pressing Save in the CMS page form while the native content editor was still loading was rejected with the message "Please correct the field "Content" before saving.", and nothing was saved. Version 1.6.1 resolves the editor only after its Page Builder bridge is wired, so such a save goes through.

## Decision
Require `loki/magento2-admin-components:^1.6.1`. This supersedes the constraint `^1.5` of the earlier decision.

## Consequences
- Backward compatibility: installations pinned to an older Loki Admin Components can not install this module version.
- Behavior: a Save pressed while the editor is loading saves the page.

## Upgrade notes
Update `loki/magento2-admin-components` together with this module.
