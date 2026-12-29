# Isolate browser test data

- Date: 2026-12-29
- Status: Accepted

## Context

The browser tests change grid bookmarks, pages, variables and configuration of a
running shop. Resetting all `cms_page_listing` bookmarks also removed the saved
views of other administrators.

## Decision

Bookmarks are only reset for the administrator the tests log in with. Pages and
variables carry a random marker per test and are removed by that marker.
Configuration overrides restore the previous value. A dedicated test
administrator and a disposable shop remain the recommended setup.

## Consequences

- Backward compatibility: none, only tests are affected.
- Behavior: saved grid views of other administrators are kept.
- The tests share one administrator and shop configuration, so they must run
  with a single worker.

## Upgrade notes

None.
