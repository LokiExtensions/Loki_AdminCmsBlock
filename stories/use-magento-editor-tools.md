%title: Use the Magento editor tools
%status: pending
---

**As a** content administrator,
**I want to** use the Magento editor tools in the Loki form,
**So that** I do not have to switch to the core form.

These scenarios need the native editor integration of Loki Admin Components,
which is not yet released. They were verified against its unreleased commit
`99b276a` on Mage-OS 4.0.0. With released versions up to 1.4.0 they do not work.

The story stays pending while uploading an image fails.

## Acceptance Criteria

### when-editing-the-content
**Given** an open block and Page Builder disabled
**When** I edit the source or type in the editor and save
**Then** the change is stored and shown again.

Verified. Tests: `edited source is saved and shown again after reload`,
`text typed in the visual editor is saved`

### when-inserting-an-existing-image
**Given** an image in the media gallery
**When** I insert it into the content
**Then** the content contains its media directive.

Verified with Page Builder disabled. Test:
`Insert Image selects a gallery image and adds a media directive`

### when-uploading-an-image
**Given** the media gallery opened from the editor
**When** I upload an image
**Then** I can insert it into the content.

Not met: the upload is refused. Test: `an image uploaded in the media gallery appears in it`

### when-inserting-a-widget
**Given** an open block
**When** I complete Insert Widget
**Then** the content contains the widget directive.

Verified with Page Builder disabled. Test: `Insert Widget adds a widget directive`

### when-inserting-a-variable
**Given** an open block
**When** I complete Insert Variable
**Then** the content contains the variable directive.

Verified with Page Builder disabled. Test: `Insert Variable adds a variable directive`

### when-editing-with-page-builder
**Given** Page Builder is enabled
**When** I edit the content and save
**Then** the stored content is the Page Builder result.

Verified for editing the text of an existing text element. As in the core form,
saving immediately after typing can lose the last change. Tests:
`existing Page Builder content opens on the stage and survives saving`,
`text edited on the Page Builder stage is saved`
