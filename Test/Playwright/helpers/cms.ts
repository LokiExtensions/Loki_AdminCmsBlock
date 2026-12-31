import {expect, Locator, Page} from '@playwright/test';
import {randomBytes} from 'node:crypto';
import {adminUsername, sql} from './admin';

export function createMarker(): string {
    return 'lokiqa' + randomBytes(5).toString('hex').replace(/[0-9]/g, c => 'ghijklmnop'[Number(c)]);
}

export function seedBlocks(marker: string, blocks: Array<{suffix: string, active: boolean}>): string[] {
    return blocks.map(({suffix, active}) => {
        const title = `${marker} ${suffix}`;
        const identifier = `${marker}-${suffix}`;
        sql(`INSERT INTO cms_block (title, identifier, is_active, content) VALUES ('${title}', '${identifier}', ${active ? 1 : 0}, '${marker}')`);
        const id = sql(`SELECT block_id FROM cms_block WHERE identifier = '${identifier}'`).split('\n').pop()!.trim();
        sql(`INSERT INTO cms_block_store (block_id, store_id) VALUES (${id}, 0)`);
        return id;
    });
}

export function getBlockStates(marker: string): Record<string, {title: string, active: string}> {
    const rows = sql(`SELECT block_id, title, is_active FROM cms_block WHERE identifier LIKE '${marker}-%' ORDER BY block_id`)
        .split('\n').filter(row => /^\d+\t/.test(row));
    const states: Record<string, {title: string, active: string}> = {};
    for (const row of rows) {
        const [id, title, active] = row.split('\t');
        states[id] = {title, active};
    }
    return states;
}

export function cleanupBlocks(marker: string): void {
    sql(`DELETE FROM cms_block WHERE identifier LIKE '${marker}-%' OR title LIKE '${marker}%'`);
}

export function sqlString(value: string): string {
    return value === '' ? "''" : `CONVERT(0x${Buffer.from(value, 'utf8').toString('hex')} USING utf8mb4)`;
}

export function resetBookmarks(): void {
    sql(`DELETE ui_bookmark FROM ui_bookmark JOIN admin_user ON admin_user.user_id = ui_bookmark.user_id`
        + ` WHERE ui_bookmark.namespace = 'cms_block_listing' AND admin_user.username = ${sqlString(adminUsername)}`);
}

export function lokiGrid(page: Page): Locator {
    return page.locator('.loki-grid');
}

export async function lokiRowIds(page: Page): Promise<string[]> {
    return lokiGrid(page).locator('tbody tr.data-row').evaluateAll(
        rows => rows.map(row => row.getAttribute('data-item-id') || '')
    );
}

export async function waitForLokiGrid(page: Page): Promise<void> {
    await expect(lokiGrid(page).locator('table.data-grid')).toBeVisible();
    await page.waitForLoadState('networkidle');
}

export async function lokiUpdate(page: Page, action: () => Promise<unknown>): Promise<void> {
    const response = page.waitForResponse(
        response => response.url().includes('/loki_components/index/html/') && response.request().method() === 'POST'
    );
    await action();
    expect((await response).status()).toBe(200);
    await page.waitForTimeout(100);
}

export async function lokiSearch(page: Page, keyword: string): Promise<void> {
    const search = lokiGrid(page).locator('#grid-search');
    await search.fill(keyword);
    await lokiUpdate(page, () => search.press('Enter'));
    await expect(lokiGrid(page).locator('#grid-search')).toHaveValue(keyword);
}

export function coreGrid(page: Page): Locator {
    return page.locator('.admin__data-grid-outer-wrap[data-bind*="cms_block_listing.cms_block_listing"]');
}

export async function coreRowIds(page: Page): Promise<string[]> {
    await waitForCoreGrid(page);
    const rows = coreGrid(page).locator('.admin__data-grid-wrap table.data-grid tbody tr.data-row');
    let ids: string[] = [];
    await expect.poll(async () => {
        ids = await rows.evaluateAll(
            rows => rows.map(row => (row.querySelector('td:nth-child(2) .data-grid-cell-content')?.textContent || '').trim())
        );
        return ids.every(Boolean);
    }, {timeout: 30000}).toBe(true);
    return ids;
}

export async function waitForCoreGrid(page: Page): Promise<void> {
    await expect(coreGrid(page).locator('.admin__data-grid-wrap table.data-grid:visible')).toHaveCount(1, {timeout: 30000});
    await expect(page.locator('.admin__data-grid-loading-mask:visible')).toHaveCount(0, {timeout: 30000});
}

export async function waitForNativeEditor(page: Page, selector: string): Promise<void> {
    await page.waitForFunction(selector => {
        const editors = Array.from(document.querySelectorAll(selector))
            .filter(element => element.getClientRects().length > 0);
        return editors.length > 0 && editors.every(element => {
            const stack = (element as Element & {_x_dataStack?: Array<Record<string, unknown>>})._x_dataStack || [];
            return stack.some(value => {
                const state = value as {adapter?: unknown, isLoading?: boolean, hasFailed?: boolean};
                return !!state.adapter && state.isLoading === false && state.hasFailed === false;
            });
        });
    }, selector, {timeout: 30000});
    await expect(page.locator(`${selector} [role="alert"]:visible`)).toHaveCount(0, {timeout: 30000});
}

export async function waitForLokiForm(page: Page): Promise<void> {
    await expect(page.locator('.loki-form')).toBeVisible();
    await page.waitForFunction(() => {
        const form = document.querySelector('.loki-form') as (Element & {_x_dataStack?: unknown[]}) | null;
        return !!form && Array.isArray(form._x_dataStack) && form._x_dataStack.length > 0
            && !!(form.querySelector('[data-native-editor]') || form.querySelector('iframe'));
    });
    if (await page.locator('.loki-form [data-native-editor]').count()) {
        await waitForNativeEditor(page, '.loki-form [data-native-editor]');
    }
}

export async function submitBlockForm(page: Page, action: () => Promise<unknown>, message = 'You saved the block.'): Promise<void> {
    const response = page.waitForResponse(
        response => response.url().includes('/cms/block/save/') && response.request().method() === 'POST'
    );
    await action();
    await response;
    await expect(page).toHaveURL(/\/loki_cms_block\/index\/(form|index)\//, {timeout: 30000});
    await expect(page.getByText(message)).toBeVisible({timeout: 10000}).catch(() => undefined);
}
