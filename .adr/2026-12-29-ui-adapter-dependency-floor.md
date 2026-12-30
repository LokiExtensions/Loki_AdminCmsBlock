# Require the UI adapter dependency baseline

- Date: 2026-12-29
- Status: Superseded by 2026-12-30-require-the-native-editor-release.md

## Context

The CMS layouts configure `cms_block_listing` and `cms_block_form` through
`ui_component` and `ui_component_route`, rather than explicit providers.
The module also configures `Loki\AdminComponents\UiComponent\UiUrlRewriter`.
Loki Admin Components 1.2.0 and 1.2.1 lack these adapters, although the previous
Composer constraint admitted them.

## Decision

Require `loki/magento2-admin-components` at `^1.3`. Version 1.3.0 introduces
the provider selection, UI definition handlers and URL rewriting required by
this module.

## Consequences

- Backward compatibility: installations using 1.2.x must upgrade the shared
  dependency.
- This floor covers the existing grid and form adapters only. Editor features
  (media gallery and upload, widgets, variables, Page Builder) depend on a shared
  editor integration that is not part of any published version.
- Stable-release gate: no stable release of this module until that integration
  is published and the constraint is raised to the actual version containing it.
- No controller routes, database schema or public method signatures change.
