# Require the Loki Admin Components release with the editor fixes

- Date: 2026-12-31
- Status: Accepted
- Supersedes: 2026-12-30-require-the-native-editor-release.md

## Context

The previous decision released this module without two editor fixes of the shared
module and skipped the two affected end-to-end tests. Version 1.7.0 of
`loki/magento2-admin-components` contains both fixes.

## Decision

Require `^1.7.0` of `loki/magento2-admin-components` and run all editor tests
unconditionally.

The test setup must not depend on the environment it runs in:

- `Test/Playwright/prepare-ci.sh` creates `pub/media/wysiwyg` and hands
  `pub/media` to the web server user, because a fresh installation has no such
  folder.
- The admin login helper blocks the remote Adobe analytics scripts, which report
  script errors unrelated to this module.
- Saving configuration from a test is verified against the stored value, not
  against the success message.
- `Test/Playwright/prepare-ci.sh` enables `dev/js/merge_files`. Without it,
  Magento Open Source 2.4.8 can load jQuery twice on an admin page, after which
  core editor tools such as Insert Variable no longer reach the field.

## Consequences

- Backward compatibility: installations using Loki Admin Components older than
  1.7.0 must upgrade the shared dependency.
- Templates and layout: none changed in this module.
- Saving a block with empty content, and saving after typing on the Page Builder
  stage, are supported.
- Known, not blocking: opening the Page Builder stage can log a script error from
  Magento's Page Builder (`reading 'top'`) in the Loki form. The tests ignore
  that one message.

## Upgrade notes

Run `composer update loki/magento2-admin-components` together with this module.
