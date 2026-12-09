import {expect, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {
    cleanupBlocks,
    coreGrid,
    coreRowIds,
    createMarker,
    getBlockStates,
    lokiGrid,
    lokiRowIds,
    lokiSearch,
    lokiUpdate,
    resetBookmarks,
    seedBlocks,
    waitForCoreGrid,
    waitForLokiGrid,
} from './helpers/cms';

test.describe.configure({mode: 'serial'});

test.describe('Loki CMS blocks grid has parity with the core cms_block_listing', () => {
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks();
        ids = seedBlocks(marker, [
            {suffix: 'alpha', active: true},
            {suffix: 'beta', active: false},
            {suffix: 'gamma', active: true},
        ]);

        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        test.info().annotations.push({type: 'marker', description: marker});
        await adminLogin(page);
        await gotoMenuLink(page, 'loki_cms_block/index/index/');
        await waitForLokiGrid(page);
        expect(errors).toEqual([]);
    });

    test.afterEach(() => {
        cleanupBlocks(marker);
        resetBookmarks();
    });

    test('keyword search shows the same rows as the core grid and is shared via the bookmark', async ({page}) => {
        await lokiSearch(page, marker);
        const lokiIds = await lokiRowIds(page);
        expect([...lokiIds].sort()).toEqual([...ids].sort());
        await expect(lokiGrid(page)).toContainText('3 records found');

        await gotoMenuLink(page, 'cms/block/');
        await waitForCoreGrid(page);
        await expect(coreGrid(page).locator('#fulltext').first()).toHaveValue(marker);
        expect(await coreRowIds(page)).toEqual(lokiIds);
    });

    test('a select filter shows the same rows as the core grid', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).getByRole('button', {name: 'Filters'}).click();
        await lokiGrid(page).locator('select[data-name="is_active"]').selectOption('0');
        await lokiUpdate(page, () => lokiGrid(page).locator('[data-action="grid-filter-apply"]').click());

        expect(await lokiRowIds(page)).toEqual([ids[1]]);
        await expect(lokiGrid(page).locator('[data-role="filter-list"]')).toContainText('Disabled');

        await gotoMenuLink(page, 'cms/block/');
        await waitForCoreGrid(page);
        expect(await coreRowIds(page)).toEqual([ids[1]]);
    });

    test('sorting a column is shared with the core grid', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiUpdate(page, () => lokiGrid(page).locator('th[data-column="title"]').click());
        await lokiUpdate(page, () => lokiGrid(page).locator('th[data-column="title"]').click());
        await expect(lokiGrid(page).locator('th[data-column="title"]')).toHaveClass(/_descend/);

        const lokiIds = await lokiRowIds(page);
        expect(lokiIds).toEqual([ids[2], ids[1], ids[0]]);

        await gotoMenuLink(page, 'cms/block/');
        await waitForCoreGrid(page);
        expect(await coreRowIds(page)).toEqual(lokiIds);
    });

    test('the mass action "Delete" posts selected ids to the core controller', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator(`input[data-row-id="${ids[0]}"]`).click();
        await lokiGrid(page).locator(`input[data-row-id="${ids[2]}"]`).click();
        await lokiGrid(page).getByRole('button', {name: 'Actions'}).click();
        page.once('dialog', dialog => dialog.accept());
        await lokiGrid(page).locator('[data-role="mass-actions"] li').filter({hasText: 'Delete'}).click();

        await expect(page.getByText('A total of 2 record(s) have been deleted.')).toBeVisible();
        await expect(page).toHaveURL(/loki_cms_block/);
        expect(Object.keys(getBlockStates(marker))).toEqual([ids[1]]);
    });

    test('select all with an excluded row posts the filters to the core controller', async ({page}) => {
        await lokiSearch(page, marker);
        await lokiGrid(page).locator('.action-multicheck-toggle').click();
        await lokiGrid(page).getByText('Select All', {exact: true}).click();
        await lokiGrid(page).locator(`input[data-row-id="${ids[0]}"]`).click();
        await lokiGrid(page).getByRole('button', {name: 'Actions'}).click();
        page.once('dialog', dialog => dialog.accept());
        await lokiGrid(page).locator('[data-role="mass-actions"] li').filter({hasText: 'Delete'}).click();

        await expect(page.getByText('A total of 2 record(s) have been deleted.')).toBeVisible();
        expect(Object.keys(getBlockStates(marker))).toEqual([ids[0]]);
    });

    test('inline editing a title is saved by the core controller', async ({page}) => {
        await lokiSearch(page, marker);
        const cell = lokiGrid(page).locator(`tr[data-item-id="${ids[0]}"] [data-column="title"]`);
        await cell.dblclick();
        await cell.locator('input').fill(`${marker} renamed`);
        await lokiUpdate(page, () => cell.getByRole('button', {name: 'Save'}).click());

        await expect.poll(() => getBlockStates(marker)[ids[0]].title).toBe(`${marker} renamed`);
        await expect(lokiGrid(page).locator(`tr[data-item-id="${ids[0]}"]`)).toContainText(`${marker} renamed`);
    });

    test('a saved view is available in the core grid', async ({page}) => {
        await lokiSearch(page, marker);
        const viewLabel = `View ${marker}`;
        await lokiGrid(page).locator('.admin__data-grid-action-bookmarks > button').click();
        await lokiGrid(page).getByText('Save View As...').click();
        await lokiGrid(page).locator('[x-ref="newViewLabel"]').fill(viewLabel);
        await lokiUpdate(page, () => lokiGrid(page).locator('[x-ref="newViewLabel"]').press('Enter'));
        await expect(lokiGrid(page).locator('[data-role="active-view"]')).toHaveText(viewLabel);

        await gotoMenuLink(page, 'cms/block/');
        await waitForCoreGrid(page);
        await expect(coreGrid(page).locator('.admin__data-grid-action-bookmarks .admin__action-dropdown-text').first()).toHaveText(viewLabel);
    });
});
