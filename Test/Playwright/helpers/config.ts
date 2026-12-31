import {expect, Page} from '@playwright/test';
import {gotoMenuLink, sql} from './admin';

const path = 'cms/pagebuilder/enabled';

export function storedValue(): string | undefined {
    return sql(`SELECT CONCAT('value:', value) FROM core_config_data WHERE scope = 'default' AND scope_id = 0 AND path = '${path}'`)
        .split('\n').find(row => row.startsWith('value:'))?.slice(6).trim();
}

export async function savePageBuilder(page: Page, value: string | undefined): Promise<void> {
    const stored = storedValue();
    await gotoMenuLink(page, 'admin/system_config/');
    await gotoMenuLink(page, 'admin/system_config/edit/section/cms/');
    // Magento binds the Save button and the "Turn Off" confirmation after the page has loaded
    await page.waitForLoadState('networkidle');

    const select = page.locator('#cms_pagebuilder_enabled');
    if (!await select.isVisible()) {
        await page.locator('#cms_pagebuilder-head').click();
    }
    await expect(select).toBeVisible();

    const inherit = page.locator('#cms_pagebuilder_enabled_inherit');
    const inheritable = await inherit.count() > 0;
    if (value === undefined && inheritable) {
        await inherit.check();
    } else {
        if (inheritable && await inherit.isChecked()) {
            await inherit.uncheck();
        }
        await select.selectOption(value ?? '1');
    }

    if (value === '0' && stored !== '0') {
        const dialog = page.locator('.modal-popup._show');
        await dialog.getByRole('button', {name: 'Turn Off'}).click();
        await expect(dialog).toBeHidden();
    }

    // The success message is not reliably shown, so verify what was stored
    await Promise.all([
        page.waitForEvent('load', {timeout: 60000}),
        page.locator('#save').click(),
    ]);
    const expected = value === undefined && inheritable ? undefined : value ?? '1';
    await expect.poll(storedValue, {timeout: 45000}).toBe(expected);
}

export async function overridePageBuilder(page: Page, value: string): Promise<() => Promise<void>> {
    const previous = storedValue();
    await savePageBuilder(page, value);

    return () => savePageBuilder(page, previous);
}
