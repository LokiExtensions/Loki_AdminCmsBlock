%title: Keep block content intact
%status: complete
---

**As a** content administrator,
**I want** stored content to stay unchanged when I edit other fields,
**So that** directives and layouts keep working on the storefront.

## Acceptance Criteria

### when-only-the-title-is-changed
**Given** a block with HTML, directives, a media directive, Page Builder markup, Unicode, entities or comments
**When** I change only the title and save
**Then** the stored content is byte-identical.

Tests: `a title-only save keeps the HTML and directives byte-identical`,
`a title-only save keeps the media directive byte-identical`,
`a title-only save keeps the Page Builder markup byte-identical`,
`testHtmlAndDirectivesSurviveTitleOnlySave`, `testPageBuilderMarkupSurvivesTitleOnlySave`,
`testStoredContentSurvivesTitleOnlySave`

The byte-identical browser tests run with Page Builder disabled. With Page
Builder enabled, the Loki form behaves like the core form: saving regenerates
Page Builder style IDs and can wrap other HTML in a Page Builder element. The
Page Builder tests then compare the markup without those style IDs.

### when-duplicating
**Given** a block with such content
**When** I choose Save & Duplicate
**Then** the copy contains byte-identical content.

Tests: `"Save & Duplicate" keeps the HTML and directives byte-identical in the copy`,
`"Save & Duplicate" keeps the media directive byte-identical in the copy`,
`"Save & Duplicate" keeps the Page Builder markup byte-identical in the copy`
