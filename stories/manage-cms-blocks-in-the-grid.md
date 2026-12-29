%title: Manage CMS blocks in the grid
%status: complete
---

**As a** content administrator,
**I want to** find and manage CMS blocks in the Loki grid,
**So that** I can maintain them like in the core grid.

## Acceptance Criteria

### when-searching-by-keyword
**Given** existing blocks
**When** I search for a keyword
**Then** I see the same rows as the core grid.

Test: `keyword search shows the same rows as the core grid and is shared via the bookmark`

### when-filtering-the-grid
**Given** enabled and disabled blocks
**When** I apply a select filter
**Then** only matching blocks are shown, as in the core grid.

Test: `a select filter narrows the rows like the core grid`

### when-sorting-a-column
**Given** several blocks
**When** I sort a column
**Then** the order matches the core grid.

Test: `sorting on a column matches the core grid order`

### when-paging-through-results
**Given** more blocks than fit on one page
**When** I go to the next and previous page
**Then** every block appears exactly once and the previous page is unchanged.

Test: `next and previous page show every row exactly once`

### when-mass-deleting
**Given** selected blocks
**When** I confirm the Delete mass action
**Then** only the selected blocks are deleted.

Tests: `the mass delete action posts the selection to the core controller`,
`select all with an excluded row posts the filters to the core controller`

### when-editing-a-title-inline
**Given** a block in the grid
**When** I change its title inline
**Then** the new title is stored.

Test: `inline editing a title is saved by the core controller`

### when-saving-a-view
**Given** a saved grid view
**When** I open the core grid
**Then** the view is available there.

Test: `a saved view is available in the core grid`
