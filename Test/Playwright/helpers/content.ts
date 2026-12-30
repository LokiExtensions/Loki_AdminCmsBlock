import {expect, Page} from '@playwright/test';
import {gotoMenuLink, magento, sql} from './admin';
import {lokiGrid, lokiSearch, sqlString, waitForLokiForm, waitForLokiGrid, waitForNativeEditor} from './cms';

export type StoredBlock = {id: string, title: string, identifier: string, content: string, stores: string[]};

function dataRows(output: string): string[][] {
    return output.split('\n').filter(row => /^\d+(\t|$)/.test(row)).map(row => row.split('\t'));
}

export function getStoreViewIds(): string[] {
    return dataRows(sql('SELECT store_id FROM store WHERE store_id > 0 AND is_active = 1 ORDER BY store_id')).map(row => row[0]);
}

export function seedContentBlock(identifier: string, title: string, content: string): string {
    sql(`INSERT INTO cms_block (title, identifier, is_active, content)`
        + ` VALUES (${sqlString(title)}, ${sqlString(identifier)}, 1, ${sqlString(content)})`);
    const id = dataRows(sql(`SELECT MAX(block_id) FROM cms_block WHERE identifier = ${sqlString(identifier)}`))[0][0];
    sql(`INSERT INTO cms_block_store (block_id, store_id) VALUES (${id}, 0)`);
    return id;
}

export function getStoredBlocks(marker: string): StoredBlock[] {
    const rows = dataRows(sql(`SELECT block_id, HEX(title), HEX(identifier), HEX(content) FROM cms_block`
        + ` WHERE identifier LIKE '${marker}-%' ORDER BY block_id`));
    const decode = (hex: string) => Buffer.from(hex || '', 'hex').toString('utf8');
    return rows.map(([id, title, identifier, content]) => ({
        id,
        title: decode(title),
        identifier: decode(identifier),
        content: decode(content),
        stores: dataRows(sql(`SELECT store_id FROM cms_block_store WHERE block_id = ${id} ORDER BY store_id`)).map(row => row[0]),
    }));
}

export function getStoredBlock(marker: string, id: string): StoredBlock {
    const block = getStoredBlocks(marker).find(candidate => candidate.id === id);
    expect(block).toBeTruthy();
    return block!;
}

export async function openBlockForm(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_cms_block/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_cms_block/index/form/block_id/${id}/`));
    await waitForLokiForm(page);
    await expect(page.locator('.loki-form input[data-name="title"]')).not.toHaveValue('');
    await waitForEditor(page);
}

export async function waitForEditor(page: Page): Promise<void> {
    const editor = page.locator('.loki-form [data-native-editor][data-name="content"]');
    if (await editor.count()) {
        await waitForNativeEditor(page, '.loki-form [data-native-editor][data-name="content"]');
        await expect(editor.locator('[data-editor-target] > *').first()).toBeAttached({timeout: 30000});
        return;
    }

    await expect(page.locator('.loki-form iframe')).toBeVisible({timeout: 30000});
    const body = page.frameLocator('.loki-form iframe').locator('body');
    await expect.poll(() => body.evaluate(element => element.textContent!.trim() !== '' || !!element.querySelector('img'))).toBe(true);
}

export function setPageBuilder(enabled: boolean): void {
    const options = ['--skip-root-check', '--no-interaction'];
    magento('magerun2', ...options, 'config:store:set', 'cms/pagebuilder/enabled', enabled ? '1' : '0');
    magento('magerun2', ...options, 'cache:flush');
}

export async function openPageBuilderStage(page: Page): Promise<void> {
    const editor = page.locator('.loki-form [data-native-editor][data-name="content"]');
    const editButton = editor.locator('button[data-bind*="pageBuilderEditButtonClick"]');
    await expect(editButton).toBeVisible({timeout: 30000});
    await editButton.click();
    await expect(page.locator('div.pagebuilder-stage-wrapper.stage-is-active.stage-full-screen')).toBeVisible({timeout: 30000});
    await expect(page.locator('div.pagebuilder-stage-loading')).toBeHidden({timeout: 30000});
    await expect(page.locator('.pagebuilder-root-container').first()).toBeVisible({timeout: 30000});
}

export async function fillEditor(page: Page, content: string): Promise<void> {
    const editor = page.locator('.loki-form [data-native-editor][data-name="content"]');
    if (await editor.count()) {
        await waitForEditor(page);
        await expect(editor.getByRole('application')).toBeVisible({timeout: 30000});
        await editor.getByRole('button', {name: 'Show / Hide Editor'}).click();
        const textarea = editor.locator('textarea').first();
        await expect(textarea).toBeVisible();
        await textarea.fill(content);
        await textarea.blur();
        return;
    }

    await expect(page.locator('.loki-form iframe')).toBeVisible({timeout: 30000});
    await page.frameLocator('.loki-form iframe').locator('body').fill(content);
}
