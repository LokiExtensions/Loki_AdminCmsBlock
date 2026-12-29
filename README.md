# Loki_AdminCmsBlock

**A drop-in alternative for the CMS Blocks grid and form in the Magento 2 Admin Panel (**Content > Blocks (Loki)**), built with [Loki Admin Components](https://github.com/LokiExtensions/Loki_AdminComponents) instead of the KnockoutJS-based UI components.**

The grid is driven by the core UI component `cms_block_listing`: columns, filters, keyword search, sorting, paging, the Delete mass action, inline editing, row actions and toolbar buttons come from that listing. The Loki grid shares its bookmarks (current state and saved views) with the core grid, and posts its mass actions and inline edits to the original core controllers.

Editing a block (**Edit** in the grid, or **Add New Block**) opens a Loki form driven by the core UI component `cms_block_form`. Its fields, defaults and buttons (Back, Delete Block, Save, Save & Duplicate, Save & Close) come from that form, and saving or deleting posts to the original core controllers (`cms/block/save`, `cms/block/delete`). Afterwards, you return to the Loki pages.

## Installation
```bash
composer require loki/magento2-admin-cms-block
bin/magento module:enable Loki_AdminCmsBlock
```

## Permissions
The grid and form require the ACL resource `Magento_Cms::block`, like the core pages.

## Compatibility

Loki Admin Components 1.3.0 is the minimum for the UI-component-backed grid,
form and URL rewriting used here. Versions 1.2.0 and 1.2.1 do not provide
those adapters.

The `^1.3` requirement only covers those adapters. It does not provide Magento
editor parity: media gallery and upload, Insert Widget, Insert Variable and Page
Builder editing are not available in the Loki form with the currently published
versions of Loki Admin Components. The content field uses a plain TinyMCE editor
without Magento's editor plugins.

## Stable release requirement

This module must not get a stable release before both of these are done:

1. Loki Admin Components publishes a version with the shared Magento editor
   integration.
2. The `loki/magento2-admin-components` constraint in this module is raised to
   that published version, and the pending editor scenarios in `stories/` are
   verified against it.
