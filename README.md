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

Loki Admin Components 1.5 provides the UI-component-backed grid, form and URL
rewriting used here, and the native Magento editor. Saving a block with empty
content needs a later release that fixes optional editor fields; use that
release or newer.

## Editor

The content field uses the native Magento editor of Loki Admin Components, with
the toolbar configured by the core `cms_block_form`: source editing, media
gallery (Insert Image), Insert Widget and Insert Variable. When Page Builder is
enabled, it edits the content on its stage, like the core form.

Without Page Builder, directives and HTML are kept byte-identical when you save
without changing the content. With Page Builder enabled the form behaves like the
core form: saving regenerates Page Builder style IDs.

See `stories/use-magento-editor-tools.md` for the scenarios that are verified
and those that are not covered.
