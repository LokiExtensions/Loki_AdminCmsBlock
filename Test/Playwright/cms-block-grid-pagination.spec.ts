import {expect, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {cleanupBlocks, createMarker, lokiGrid, lokiRowIds, lokiSearch, lokiUpdate, resetBookmarks, seedBlocks, waitForLokiGrid} from './helpers/cms';

test.describe('Loki CMS blocks grid pagination', () => {
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks();
        ids = seedBlocks(marker, Array.from({length: 7}, (_, index) => ({suffix: `page${index}`, active: true})));
        await adminLogin(page);
        await gotoMenuLink(page, 'loki_cms_block/index/index/');
        await waitForLokiGrid(page);
    });

    test.afterEach(() => {
        cleanupBlocks(marker);
        resetBookmarks();
    });

    test('next and previous page show every row exactly once', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator('.selectmenu-toggle').click();
        await lokiUpdate(page, () => lokiGrid(page).locator('button[data-limit="5"]').click());
        await expect(lokiGrid(page).locator('tbody tr.data-row')).toHaveCount(5);
        const firstPage = await lokiRowIds(page);

        await lokiUpdate(page, () => lokiGrid(page).getByTitle('Next Page').click());
        await expect(lokiGrid(page).locator('tbody tr.data-row')).toHaveCount(2);
        const secondPage = await lokiRowIds(page);
        expect([...firstPage, ...secondPage].sort()).toEqual([...ids].sort());
        await expect(lokiGrid(page).getByTitle('Next Page')).toBeDisabled();

        await lokiUpdate(page, () => lokiGrid(page).getByTitle('Previous Page').click());
        expect(await lokiRowIds(page)).toEqual(firstPage);
    });
});
