%title: Protect block changes
%status: complete
---

**As a** store owner,
**I want** only authorized administrators to change CMS blocks,
**So that** storefront content cannot be changed by others.

## Acceptance Criteria

### when-the-role-lacks-the-block-permission
**Given** an administrator without the CMS block permission
**When** a save, delete, inline edit or mass delete request is sent
**Then** it is rejected and nothing changes.

Tests: `testRestrictedRoleCannotSave`, `testRestrictedRoleCannotDelete`,
`testRestrictedRoleCannotInlineEdit`, `testRestrictedRoleCannotMassDelete`

### when-the-form-key-is-invalid
**Given** a request with an invalid form key
**When** it is sent
**Then** nothing changes.

Tests: `testInvalidFormKeyCannotSave`, `testInvalidFormKeyCannotDelete`,
`testInvalidFormKeyCannotInlineEdit`, `testInvalidFormKeyCannotMassDelete`

### when-the-role-has-the-block-permission
**Given** an administrator with the CMS block permission
**When** the same requests are sent
**Then** the change is applied to the selected blocks only.

Tests: `testHtmlAndDirectivesSurviveTitleOnlySave` (save), `testAllowedRoleCanDelete`, `testAllowedRoleCanInlineEdit`, `testAllowedRoleCanMassDelete`
