# Declare the save and delete ACL resources in the CMS block layouts

- Date: 2026-12-29
- Status: Accepted

## Context

Loki Admin Components authorizes saving and deleting through the block
arguments `save_acl_resource` and `delete_acl_resource`. Versions that do not
fall back to `acl_resource` hide Add New Block, inline editing, the Delete mass
action and the form's Save and Delete buttons when these arguments are missing.

## Decision

Set both arguments to `Magento_Cms::block` in the grid and form layouts, the
resource the core CMS block controllers require.

## Consequences

- Backward compatibility: none broken. Versions with the fallback behave the same.
- Templates and layout: `view/adminhtml/layout/loki_cms_block_index_index.xml`
  and `loki_cms_block_index_form.xml` gain two block arguments.
- Behavior: the actions stay available to roles with `Magento_Cms::block`.
