%title: Edit a CMS block
%status: complete
---

**As a** content administrator,
**I want to** create, change and delete CMS blocks in the Loki form,
**So that** I can maintain storefront content.

## Acceptance Criteria

### when-opening-a-block
**Given** an existing block
**When** I open it
**Then** the form shows its stored values and a Delete Block button.

Tests: `the form shows the values of the core data provider`,
`testFormRendersTheFieldsAndButtonsOfCmsBlockForm`

### when-saving
**Given** a changed block
**When** I choose Save, Save & Close or Save & Duplicate
**Then** the change is stored and I stay in the Loki pages.

Tests: `"Save" posts to cms/block/save and returns to the Loki form`,
`"Save & Close" disables the page and returns to the Loki grid`,
`"Save & Duplicate" creates a copy via the core controller`,
`testDuplicatePreservesContentAndStoresButDisablesTheCopy`

### when-adding-a-block
**Given** the grid
**When** I add a new block and save it
**Then** the block exists.

Tests: `a new block is saved via the "Add New Page" button`, `testNewBlockFormHasNoDeleteButton`

A block with empty content is saved, like in the core form. This needs a
Loki Admin Components release that does not apply a required rule to optional
editor fields (not in 1.6.1 or older; the test is skipped until a release
contains the fix, and with 1.6.1 saving empty content is refused). Test: `a new block without content is
saved, like in the core form`, `testContentFieldReceivesTheMagentoWysiwygConfiguration`

### when-a-required-field-is-empty
**Given** an open block
**When** I clear the title and save
**Then** nothing is stored.

Test: `a required field blocks saving`

### when-deleting
**Given** an open block
**When** I confirm Delete Block
**Then** the block is removed.

Test: `"Delete Block" posts to cms/block/delete after confirmation`

### when-the-block-does-not-exist
**Given** an unknown block ID
**When** I open its form
**Then** I return to the grid with a message.

Test: `testMissingBlockRedirectsToTheGrid`

### when-assigning-store-views
**Given** an open block
**When** I select one or more store views and save
**Then** exactly those store views are assigned.

Tests: `several store views can be assigned to a block`,
`testStoreSpecificAssignmentPersistsAndRejectsAnIdentifierUsedInThatStore`

### when-the-identifier-is-already-used
**Given** another block with the same identifier for the same store views
**When** I save
**Then** an error is shown, nothing is stored and my input is still in the form.

Tests: `an identifier conflict is reported and keeps the submitted input`,
`testConflictingIdentifierKeepsSubmittedDataInTheLokiForm`
