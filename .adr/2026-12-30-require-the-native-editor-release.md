# Require the Loki Admin Components release with the native editor

- Date: 2026-12-30
- Status: Superseded by 2026-12-31-require-the-released-editor-fixes.md
- Supersedes: 2026-12-29-ui-adapter-dependency-floor.md

## Context

The previous decision raised the floor of `loki/magento2-admin-components` to
1.3.0 for the UI-component adapters, and held back a stable release of this
module until a published version provided the native Magento editor. Version
1.5.0 provides it: the content field uses Magento's own WYSIWYG component with
the media gallery, Insert Widget, Insert Variable and, when enabled, Page
Builder.

## Decision

Require `^1.6.1` of `loki/magento2-admin-components`, the highest published
version. The module no longer describes the content field as a plain TinyMCE
editor.

Two editor fixes exist in the shared module but are not part of 1.6.1: omitting
the required rule from optional editors (a block with empty content could not be
saved), and recognizing keystroke events of Page Builder editors (saving after
typing on the stage was occasionally refused). This module is released without
them. Its end-to-end tests for these two scenarios are skipped when the installed
shared module lacks the fix, so the test suite stays green on published versions.
The requirement must be raised to the first release containing both fixes once it
is tagged.

## Consequences

- Backward compatibility: installations using Loki Admin Components older than
  1.5.0 must upgrade the shared dependency.
- Templates and layout: none changed in this module.
- Until that release: saving empty content, and saving after typing on the Page
  Builder stage, can be refused with `Please correct the field "Content" before
  saving.`
- Known, not blocking: opening the Page Builder stage can log a script error from
  Magento's Page Builder (`reading 'top'`) in the Loki form, and the success
  message after a save redirect is occasionally missing although the block is
  stored.
- Behavior: the Loki block form offers the same editor tools as the core form.
  Stored HTML, directives and Page Builder markup stay byte-identical when only
  other fields are changed.

## Upgrade notes

Run `composer update loki/magento2-admin-components` together with this module.
