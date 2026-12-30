# Require the Loki Admin Components release with the native editor

- Date: 2026-12-30
- Status: Accepted
- Supersedes: 2026-12-29-ui-adapter-dependency-floor.md

## Context

The previous decision raised the floor of `loki/magento2-admin-components` to
1.3.0 for the UI-component adapters, and held back a stable release of this
module until a published version provided the native Magento editor. Version
1.5.0 provides it: the content field uses Magento's own WYSIWYG component with
the media gallery, Insert Widget, Insert Variable and, when enabled, Page
Builder.

## Decision

Require `^1.5` of `loki/magento2-admin-components`. The module no longer
describes the content field as a plain TinyMCE editor. A block with empty
content could not be saved with 1.5.0 and 1.6.0 (the editor reported an optional
empty field as invalid); that is fixed in the shared module, so the floor of a
stable release of this module must be the first published version containing
that fix.

## Consequences

- Backward compatibility: installations using Loki Admin Components older than
  1.5.0 must upgrade the shared dependency.
- Templates and layout: none changed in this module.
- Behavior: the Loki block form offers the same editor tools as the core form.
  Stored HTML, directives and Page Builder markup stay byte-identical when only
  other fields are changed.

## Upgrade notes

Run `composer update loki/magento2-admin-components` together with this module.
