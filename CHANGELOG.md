# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 31 December 2026
### Added
- CMS blocks grid and form (Content > Blocks (Loki)) driven by the core `cms_block_listing` and `cms_block_form` components, posting to the core save, delete, inline edit and mass delete controllers
- The content field uses the native Magento editor, including media gallery, widgets, variables and Page Builder

### Changed
- Requires `loki/magento2-admin-components` `^1.6.1`

### Fixed
- Save and delete actions are now guarded by explicit ACL resources
- Declared the missing dependency on `Magento_Backend`

### Known limitations
- Saving a block with empty content, and saving after typing on the Page Builder stage, need the next Loki Admin Components release (after 1.6.1)
