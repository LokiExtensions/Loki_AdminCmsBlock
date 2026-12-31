import {expect, Page} from '@playwright/test';
import {execFileSync} from 'node:child_process';

export const adminPath = process.env.MAGENTO_BACKEND_FRONTNAME || process.env.ADMIN_PATH || 'admin';

export const adminUsername = process.env.MAGENTO_ADMIN_USER || process.env.ADMIN_USER || 'admin@loki-checkout.com';

export async function adminLogin(page: Page): Promise<void> {
    const password = process.env.MAGENTO_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'P@ssw0rd1234';
    // Adobe usage analytics loads remote scripts that report their own errors.
    // Blocked through CDP, because page.route() disables the HTTP cache.
    const session = await page.context().newCDPSession(page);
    await session.send('Network.enable');
    await session.send('Network.setBlockedURLs', {urls: ['*aptrinsic.com/*', '*adobedtm.com/*']});
    await page.goto(`/${adminPath}/`);
    await page.locator('input[name="login[username]"]').fill(adminUsername);
    await page.locator('input[name="login[password]"]').fill(password);
    await page.getByRole('button', {name: /sign in/i}).click();
    await expect(page.getByRole('heading', {name: 'Dashboard', exact: true})).toBeVisible();
}

export function magento(...args: string[]): string {
    const root = process.env.MAGENTO_ROOT || '/tmp/magento';
    const phpContainer = process.env.PHP_CONTAINER;
    return (phpContainer
        ? execFileSync('docker', ['exec', '-w', root, phpContainer, ...args], {encoding: 'utf8'})
        : execFileSync(args[0], args.slice(1), {cwd: root, encoding: 'utf8'})
    ).trimEnd();
}

export function sql(query: string): string {
    return magento('magerun2', '--skip-root-check', '--no-interaction', 'db:query', query);
}

export async function gotoMenuLink(page: Page, routePart: string): Promise<void> {
    const href = await page.locator(`a[href*="/${routePart}"]`).first().getAttribute('href');
    expect(href).toBeTruthy();
    await page.goto(href!);
}
