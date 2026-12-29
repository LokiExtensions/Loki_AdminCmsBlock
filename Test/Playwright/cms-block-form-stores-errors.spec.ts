import {expect, test} from '@playwright/test';
import {adminLogin} from './helpers/admin';
import {cleanupBlocks, createMarker, resetBookmarks} from './helpers/cms';
import {getStoredBlock, openBlockForm, seedContentBlock, waitForEditor} from './helpers/content';

test.describe.configure({mode: 'serial'});

test.describe('Loki CMS block form stores and save errors', () => {
    let marker = '';

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks();
        await adminLogin(page);
    });

    test.afterEach(() => {
        cleanupBlocks(marker);
        resetBookmarks();
    });

    test('several store views can be assigned to a block', async ({page}) => {
        const id = seedContentBlock(`${marker}-stores`, `${marker} stores`, '<p>Stores</p>');
        await openBlockForm(page, marker, id);
        await waitForEditor(page);
        await page.locator('.loki-form select[data-name="store_id"]').selectOption(['1', '2']);
        await page.locator('.loki-form').getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('You saved the block.')).toBeVisible();
        expect(getStoredBlock(marker, id).stores).toEqual(['1', '2']);
        await expect(page.locator('.loki-form select[data-name="store_id"]')).toHaveValues(['1', '2']);
    });

    test('an identifier conflict is reported and keeps the submitted input', async ({page}) => {
        seedContentBlock(`${marker}-taken`, `${marker} taken`, '<p>Taken</p>');
        const id = seedContentBlock(`${marker}-own`, `${marker} own`, '<p>Own</p>');
        await openBlockForm(page, marker, id);
        await waitForEditor(page);
        await page.locator('.loki-form input[data-name="title"]').fill(`${marker} unsaved`);
        await page.locator('.loki-form input[data-name="identifier"]').fill(`${marker}-taken`);
        await page.locator('.loki-form').getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('A block identifier with the same properties already exists')).toBeVisible();
        const block = getStoredBlock(marker, id);
        expect(block.identifier).toBe(`${marker}-own`);
        expect(block.title).toBe(`${marker} own`);
        await expect(page.locator('.loki-form input[data-name="title"]')).toHaveValue(`${marker} unsaved`);
        await expect(page.locator('.loki-form input[data-name="identifier"]')).toHaveValue(`${marker}-taken`);
    });
});
