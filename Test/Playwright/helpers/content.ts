import {expect, Page} from '@playwright/test';
import {gotoMenuLink, magento, sql} from './admin';
import {lokiGrid, lokiSearch, sqlString, waitForLokiForm, waitForLokiGrid} from './cms';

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
    const nativeEditor = page.locator('.loki-form [data-native-editor]');
    await expect(page.locator('.loki-form [data-native-editor], .loki-form iframe').first()).toBeAttached({timeout: 30000});
    if (await nativeEditor.count()) {
        await expect(nativeEditor.getByText('Loading editor...')).toBeHidden({timeout: 45000});
        await expect(nativeEditor.getByText('The editor could not be loaded.')).toHaveCount(0);
        return;
    }
    const body = page.frameLocator('.loki-form iframe').locator('body');
    await expect.poll(() => body.evaluate(element => element.textContent!.trim() !== '' || !!element.querySelector('img'))).toBe(true);
}

export function setPageBuilder(enabled: boolean): void {
    const options = ['--skip-root-check', '--no-interaction'];
    magento('magerun2', ...options, 'config:store:set', 'cms/pagebuilder/enabled', enabled ? '1' : '0');
    magento('magerun2', ...options, 'cache:flush');
}
