%title: Use the Magento editor tools
%status: pending
---

**As a** content administrator,
**I want to** use the Magento editor tools in the Loki form,
**So that** I do not have to switch to the core form.

These scenarios depend on a shared editor integration in Loki Admin Components
that is not yet published. None of them is implemented or tested.

## Acceptance Criteria

### when-inserting-an-existing-image
**Given** an image in the media gallery
**When** I insert it into the content
**Then** the content contains its media directive.

### when-uploading-an-image
**Given** the media gallery opened from the editor
**When** I upload an image
**Then** I can insert it into the content.

### when-inserting-a-widget
**Given** an open block
**When** I complete Insert Widget
**Then** the content contains the widget directive.

### when-inserting-a-variable
**Given** an open block
**When** I complete Insert Variable
**Then** the content contains the variable directive.

### when-editing-with-page-builder
**Given** Page Builder is enabled
**When** I edit the content and save
**Then** the stored content is the Page Builder result.
