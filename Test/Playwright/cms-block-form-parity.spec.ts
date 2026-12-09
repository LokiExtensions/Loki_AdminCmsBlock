import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink, sql} from './helpers/admin';
import {cleanupBlocks, createMarker, getBlockStates, lokiGrid, lokiSearch, resetBookmarks, seedBlocks, waitForLokiForm, waitForLokiGrid} from './helpers/cms';

test.describe.configure({mode: 'serial'});

async function openLokiForm(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_cms_block/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_cms_block/index/form/block_id/${id}/`));
    await waitForLokiForm(page);
    await expect(page.locator('.loki-form input[data-name="title"]')).not.toHaveValue('');
}

function form(page: Page) {
    return page.locator('.loki-form');
}

function fieldsetTitle(page: Page, label: string) {
    return form(page).locator('.fieldset-wrapper-title').filter({has: page.getByText(label, {exact: true})});
}

async function openFieldset(page: Page, label: string): Promise<void> {
    const title = fieldsetTitle(page, label);
    if (await title.getAttribute('aria-expanded') !== 'true') {
        await title.click();
    }
    await expect(title).toHaveAttribute('aria-expanded', 'true');
}

test.describe('Loki CMS block form has parity with the core cms_block_form', () => {
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks();
        ids = seedBlocks(marker, [{suffix: 'alpha', active: true}]);
        await adminLogin(page);
    });

    test.afterEach(() => {
        cleanupBlocks(marker);
        resetBookmarks();
    });

    test('the form shows the values of the core data provider', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await expect(form(page).locator('input[data-name="title"]')).toHaveValue(`${marker} alpha`);
        await expect(form(page).locator('input[data-name="identifier"]')).toHaveValue(`${marker}-alpha`);
        await expect(form(page).locator('select[data-name="store_id"] option:checked')).toHaveText(['All Store Views']);
        await expect(form(page).getByRole('button', {name: 'Delete Block'})).toBeVisible();
    });

    test('"Save" posts to cms/block/save and returns to the Loki form', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('input[data-name="title"]').fill(`${marker} saved`);
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('You saved the block.')).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/loki_cms_block/index/form/block_id/${ids[0]}/`));
        expect(getBlockStates(marker)[ids[0]].title).toBe(`${marker} saved`);
        await expect(form(page).locator('input[data-name="title"]')).toHaveValue(`${marker} saved`);
    });

    test('"Save & Close" disables the page and returns to the Loki grid', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('.admin__actions-switch-label').first().click();
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Close', {exact: true}).click();

        await expect(page.getByText('You saved the block.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_block\/index\/index\//);
        expect(getBlockStates(marker)[ids[0]].active).toBe('0');
    });

    test('"Save & Duplicate" creates a copy via the core controller', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Duplicate', {exact: true}).click();

        await expect(page.getByText('You duplicated the block.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_block\/index\/form\/block_id\/\d+\//);
        const rows = sql(`SELECT block_id FROM cms_block WHERE title = '${marker} alpha'`).split('\n').filter(row => /^\d+$/.test(row));
        expect(rows).toHaveLength(2);
    });

    test('a new block is saved via the "Add New Page" button', async ({page}) => {
        await gotoMenuLink(page, 'loki_cms_block/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Add New Block'}).click();
        await expect(page).toHaveURL(/\/loki_cms_block\/index\/form\//);
        await waitForLokiForm(page);

        await form(page).locator('input[data-name="title"]').fill(`${marker} new`);
        await form(page).locator('input[data-name="identifier"]').fill(`${marker}-new`);
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Close', {exact: true}).click();

        await expect(page.getByText('You saved the block.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_block\/index\/index\//);
        const states = Object.values(getBlockStates(marker));
        expect(states.map(state => state.title)).toContain(`${marker} new`);
    });

    test('a required field blocks saving', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('input[data-name="title"]').fill('');
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page).toHaveURL(new RegExp(`/loki_cms_block/index/form/block_id/${ids[0]}/`));
        expect(await form(page).locator('input[data-name="title"]').evaluate(input => (input as HTMLInputElement).validity.valueMissing)).toBe(true);
        expect(getBlockStates(marker)[ids[0]].title).toBe(`${marker} alpha`);
    });

    test('the block form has no collapsible fieldsets, like the core form', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await expect(form(page).locator('[aria-expanded]')).toHaveCount(0);
        await expect(form(page).locator('select[data-name="store_id"]')).toBeVisible();
    });

    test('"Delete Block" posts to cms/block/delete after confirmation', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        page.once('dialog', dialog => dialog.accept());
        await form(page).getByRole('button', {name: 'Delete Block'}).click();

        await expect(page.getByText('You deleted the block.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_block\/index\/index\//);
        expect(getBlockStates(marker)).toEqual({});
    });
});
