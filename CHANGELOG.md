# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 30 December 2026
### Added
- CMS pages grid at Content > Pages (Loki), built on the core `cms_page_listing`: columns, filters, keyword search, sorting, paging, mass actions (Delete, Disable, Enable), inline editing and row actions. Bookmarks and saved views are shared with the core grid.
- CMS page form for editing and adding pages, built on the core `cms_page_form`, with its fields, collapsible fieldsets and buttons (Back, Delete Page, Save, Save & Duplicate, Save & Close). Saving and deleting post to the core `cms/page` controllers.
- Content editing with the native Magento tools: WYSIWYG, Page Builder, media gallery, widgets and variables. Existing HTML, directives and Page Builder markup are stored unchanged when other fields are saved.
- Requires `loki/magento2-admin-components` 1.6.1 or higher.
