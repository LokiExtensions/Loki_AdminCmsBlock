import {expect, test} from '@playwright/test';
import {adminLogin} from './helpers/admin';
import {cleanupBlocks, createMarker, resetBookmarks} from './helpers/cms';
import {getStoredBlock, getStoredBlocks, openBlockForm, seedContentBlock, setPageBuilder} from './helpers/content';

test.describe.configure({mode: 'serial'});

const contents: Record<string, string> = {
    'HTML and directives': '<section class="promo"><h2>Café &amp; tea</h2><p title="A &quot;quote&quot;">'
        + '{{config path="general/store_information/name"}}<a href="{{store url=\'sale\'}}">Sale</a></p></section>',
    'media directive': '<p><img src="{{media url=wysiwyg/banner.jpg}}" alt="Banner"></p>',
    'Page Builder markup': '<style>#html-body [data-pb-style=AB12]{display:flex;flex-direction:column}</style>'
        + '<div data-content-type="row" data-appearance="contained" data-element="main">'
        + '<div data-enable-parallax="0" data-background-images="{}" data-pb-style="AB12">'
        + '<div data-content-type="text" data-appearance="default" data-element="main">'
        + '<p>Page Builder text</p></div></div></div>',
};

test.describe('Loki CMS block form keeps stored content', () => {
    let marker = '';

    test.beforeAll(() => setPageBuilder(false));
    test.afterAll(() => setPageBuilder(true));

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks();
        await adminLogin(page);
    });

    test.afterEach(() => {
        cleanupBlocks(marker);
        resetBookmarks();
    });

    for (const [name, content] of Object.entries(contents)) {
        test(`a title-only save keeps the ${name} byte-identical`, async ({page}) => {
            const id = seedContentBlock(`${marker}-content`, `${marker} content`, content);
            await openBlockForm(page, marker, id);
            await page.locator('.loki-form input[data-name="title"]').fill(`${marker} renamed`);
            await page.locator('.loki-form').getByRole('button', {name: 'Save', exact: true}).click();

            await expect(page.getByText('You saved the block.')).toBeVisible({timeout: 30000});
            const block = getStoredBlock(marker, id);
            expect(block.title).toBe(`${marker} renamed`);
            expect(block.content).toBe(content);
        });

        test(`"Save & Duplicate" keeps the ${name} byte-identical in the copy`, async ({page}) => {
            const id = seedContentBlock(`${marker}-content`, `${marker} content`, content);
            await openBlockForm(page, marker, id);
            await page.locator('.loki-form .action-toggle').click();
            await page.locator('.loki-form').getByText('Save & Duplicate', {exact: true}).click();

            await expect(page.getByText('You duplicated the block.')).toBeVisible({timeout: 30000});
            const blocks = getStoredBlocks(marker);
            expect(blocks).toHaveLength(2);
            expect(blocks.map(block => block.content)).toEqual([content, content]);
        });
    }
});
