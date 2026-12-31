# Loki_AdminCmsBlock

<!-- badges.specs.start -->
<div class="github-specs-badges">

![Magento version](https://img.shields.io/badge/Magento-2.4.6%20%7C%202.4.9-orange)
![PHP version](https://img.shields.io/badge/PHP-8.2%E2%80%938.5-777BB4)
![License](https://img.shields.io/badge/License-OSL--3.0-blue)
![Latest Version](https://img.shields.io/packagist/v/loki/magento2-admin-cms-block)

</div>
<!-- badges.specs.end -->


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

Requires Loki Admin Components 1.6.1 or newer, which provides the
UI-component-backed grid, form and URL rewriting used here, and the native
Magento editor.

Two editor fixes are not yet part of a released Loki Admin Components version
(1.6.1 is the latest at the time of writing):

- saving a block with empty content: with 1.6.1 the editor rejects the empty
  optional field with `Please correct the field "Content" before saving.`;
- saving after typing text on the Page Builder stage: with 1.6.1 the save is
  occasionally refused with the same message.

Both are fixed in the next Loki Admin Components release. Use that release or
newer; the version requirement of this module should be raised to it once it is
tagged. The Playwright tests for these two scenarios are skipped automatically
when the installed Loki Admin Components lacks the fix.

Known, not blocking: opening the Page Builder stage can log
`Cannot read properties of undefined (reading 'top')` from Magento's Page Builder
in the Loki form (the stage still works), and the success message after a save
is occasionally not shown although the block is stored.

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

## Current status

<!-- badges.test.start -->
<div class="github-pipeline-badges">

![Static Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsBlock/static-tests.yml?label=static-tests)
![Unit Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsBlock/unit-tests.yml?label=unit-tests)
![Integration Tests](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsBlock/integration-tests.yml?label=integration-tests)
![Playwright](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsBlock/playwright.yml?label=playwright)
![DI Compilation](https://img.shields.io/github/actions/workflow/status/LokiExtensions/Loki_AdminCmsBlock/compile.yml?label=compile)

</div>
<!-- badges.test.end -->
