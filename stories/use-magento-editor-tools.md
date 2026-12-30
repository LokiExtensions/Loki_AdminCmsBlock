%title: Use the Magento editor tools
%status: pending
---

**As a** content administrator,
**I want to** use the Magento editor tools in the Loki form,
**So that** I do not have to switch to the core form.

These scenarios use the native editor of Loki Admin Components (1.5.0 or later).
They were verified in a browser on Mage-OS with Page Builder enabled and
disabled, against Loki Admin Components 1.6.0 plus its unreleased fix for
saving optional empty editors. The story stays pending: editing text on the
Page Builder stage is not reliably saved yet.

## Acceptance Criteria

### when-editing-the-content
**Given** an open block and Page Builder disabled
**When** I edit the source or type in the editor and save
**Then** the change is stored and shown again.

Tests: `edited source is saved and shown again after reload`,
`text typed in the visual editor is saved`

### when-inserting-an-existing-image
**Given** an image in the media gallery
**When** I insert it into the content
**Then** the content contains its media directive.

Test: `Insert Image selects a gallery image and adds a media directive`

### when-uploading-an-image
**Given** the media gallery opened from the editor
**When** I upload an image
**Then** it appears in the gallery.

Test: `an image uploaded in the media gallery appears in it`

Inserting the uploaded image is the same step as inserting an existing one.

### when-inserting-a-widget
**Given** an open block
**When** I complete Insert Widget
**Then** the content contains the widget directive.

Test: `Insert Widget adds a widget directive`

### when-inserting-a-variable
**Given** an open block
**When** I complete Insert Variable
**Then** the content contains the variable directive.

Test: `Insert Variable adds a variable directive`

### when-editing-with-page-builder
**Given** Page Builder is enabled
**When** I open existing content, edit the text of a text element on the stage and save
**Then** the stored content contains the edit.

Opening existing Page Builder content and saving it unchanged is verified. Test:
`existing Page Builder content opens on the stage and survives saving`

Not met reliably: saving after editing text on the stage is sometimes refused
with `Please correct the field "Content" before saving.` (passed in about half of
the runs on 1.6.0). Test: `text edited on the Page Builder stage is saved`.
As in the core form, saving immediately after typing can also lose the last change.

### when-saving-while-the-editor-loads
**Given** a block with Page Builder content
**When** I change the title and save before the editor has loaded
**Then** either the block is saved with unchanged content, or I am asked to
correct the content and nothing is stored until the editor is ready.

Test: `saving while the editor is still loading never stores a half-loaded editor`

## Not covered

Page Builder content types other than text, dragging elements on the stage,
the Page Builder media and widget content types, and editing with other editor
providers than the Magento default.
