import {Browser, expect, Page, test, TestInfo} from '@playwright/test';
import {adminLogin, gotoMenuLink, magento} from './helpers/admin';
import {cleanupBlocks, createMarker, lokiSearch, resetBookmarks, waitForLokiGrid} from './helpers/cms';
import {savePageBuilder, storedValue} from './helpers/config';
import {getStoredBlock, openBlockForm, seedContentBlock} from './helpers/content';

test.describe.configure({timeout: 120000, retries: 0});

const directives = '<p>Widget {{widget type="Magento\\Catalog\\Block\\Product\\Widget\\NewWidget" display_type="all_products" products_count="5" template="product/widget/new/content/new_grid.phtml"}}</p>'
    + '<p>Variable {{config path="general/store_information/name"}} {{customVar code=example}}</p>'
    + '<p><img src="{{media url=wysiwyg/banner.jpg}}" alt="Banner"></p>';

const pageBuilderContent = '<style>#html-body [data-pb-style=I43XOCN]{display:flex;flex-direction:column}</style>'
    + '<div data-content-type="row" data-appearance="contained" data-element="main">'
    + '<div data-enable-parallax="0" data-parallax-speed="0.5" data-background-images="{}" data-video-fallback-src="" data-element="inner" data-pb-style="I43XOCN">'
    + '<div data-content-type="text" data-appearance="default" data-element="main"><p>Existing Page Builder text</p></div></div></div>';

const withoutStyleIds = (content: string) => content.replace(/(data-pb-style="?)[A-Z0-9]+/g, '$1ID');

const editor = (page: Page) => page.locator('[data-native-editor]');
const modal = (page: Page) => page.locator('.modal-slide._show, .modal-popup._show').last();

async function open(page: Page, marker: string, content: string): Promise<string> {
    const id = seedContentBlock(`${marker}-editor`, `${marker} editor`, content);
    await openBlockForm(page, marker, id);
    return id;
}

async function expectLoadedEditor(page: Page): Promise<void> {
    await expect(editor(page).getByText('Loading editor...')).toBeHidden({timeout: 45000});
    await expect(editor(page).getByText('The editor could not be loaded.')).toHaveCount(0);
}

async function save(page: Page): Promise<void> {
    await page.locator('.loki-form').getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the block.')).toBeVisible({timeout: 45000});
}

async function openStage(page: Page): Promise<void> {
    // Page Builder throws when its button is used before it has finished loading
    await page.waitForLoadState('networkidle');
    const stage = page.locator('div.pagebuilder-stage-wrapper.stage-is-active.stage-full-screen');
    await expect(async () => {
        if (!await stage.isVisible()) {
            await editor(page).getByRole('button', {name: 'Edit with Page Builder'}).click();
        }
        await expect(stage).toBeVisible({timeout: 10000});
    }).toPass({timeout: 60000});
    await expect(page.locator('div.pagebuilder-stage-loading')).toBeHidden({timeout: 45000});
}

async function showSource(page: Page) {
    await expect(editor(page).getByRole('application')).toBeVisible({timeout: 30000});
    await editor(page).getByRole('button', {name: 'Show / Hide Editor'}).click();
    const source = editor(page).locator('textarea').first();
    await expect(source).toBeVisible({timeout: 15000});
    return source;
}

let previousPageBuilder: string | undefined;

async function withConfigPage(browser: Browser, testInfo: TestInfo, action: (page: Page) => Promise<void>): Promise<void> {
    const page = await browser.newPage(testInfo.project.use);
    try {
        await adminLogin(page);
        await action(page);
    } finally {
        await page.close();
    }
}

async function setPageBuilder(browser: Browser, testInfo: TestInfo, value: string): Promise<void> {
    testInfo.setTimeout(120000);
    previousPageBuilder = storedValue();
    await withConfigPage(browser, testInfo, page => savePageBuilder(page, value));
}

async function resetPageBuilder({browser}: {browser: Browser}, testInfo: TestInfo): Promise<void> {
    testInfo.setTimeout(120000);
    await withConfigPage(browser, testInfo, page => savePageBuilder(page, previousPageBuilder));
}

let marker = '';
let errors: string[] = [];

test.beforeEach(async ({page}) => {
    marker = createMarker();
    errors = [];
    page.on('pageerror', error => errors.push(error.message));
    resetBookmarks();
    await adminLogin(page);
});

test.afterEach(() => {
    cleanupBlocks(marker);
    resetBookmarks();
});

test.describe('Native editor with Page Builder', () => {
    test.beforeAll(({browser}, testInfo) => setPageBuilder(browser, testInfo, '1'));
    test.afterAll(resetPageBuilder);

    test('saving while the editor is still loading never stores a half-loaded editor', async ({page}) => {
        const id = seedContentBlock(`${marker}-early`, `${marker} early`, pageBuilderContent);
        await gotoMenuLink(page, 'loki_cms_block/index/index/');
        await waitForLokiGrid(page);
        await lokiSearch(page, marker);
        await page.locator(`.loki-grid tr[data-item-id="${id}"] [data-action="edit"] a`).click();
        await expect(page.locator('.loki-form input[data-name="title"]')).toHaveValue(`${marker} early`);
        await page.locator('.loki-form input[data-name="title"]').fill(`${marker} renamed`);
        await page.locator('.loki-form').getByRole('button', {name: 'Save', exact: true}).click();

        const rejected = page.getByText('Please correct the field "Content" before saving.');
        await expect(async () => {
            expect(await rejected.isVisible() || getStoredBlock(marker, id).title === `${marker} renamed`).toBe(true);
        }).toPass({timeout: 45000});
        if (await rejected.isVisible()) {
            expect(getStoredBlock(marker, id).title).toBe(`${marker} early`);
            await expectLoadedEditor(page);
            await save(page);
        }
        const block = getStoredBlock(marker, id);
        expect(block.title).toBe(`${marker} renamed`);
        expect(withoutStyleIds(block.content)).toBe(withoutStyleIds(pageBuilderContent));
    });

    test('the editor loads without script errors and offers Page Builder', async ({page}) => {
        await open(page, marker, '<p>Plain</p>');
        await expectLoadedEditor(page);
        await expect(editor(page).getByRole('button', {name: 'Edit with Page Builder'})).toBeVisible();
        expect(errors).toEqual([]);
    });

    test('a title-only save keeps directives and Page Builder markup', async ({page}) => {
        const content = pageBuilderContent;
        const id = await open(page, marker, content);
        await expectLoadedEditor(page);
        await page.locator('.loki-form input[data-name="title"]').fill(`${marker} renamed`);
        await save(page);
        expect(getStoredBlock(marker, id).title).toBe(`${marker} renamed`);
        expect(withoutStyleIds(getStoredBlock(marker, id).content)).toBe(withoutStyleIds(content));
    });

    test('existing Page Builder content opens on the stage and survives saving', async ({page}) => {
        const id = await open(page, marker, pageBuilderContent);
        await expectLoadedEditor(page);
        await openStage(page);
        await expect(page.locator('.pagebuilder-stage').getByText('Existing Page Builder text')).toBeVisible({timeout: 45000});
        const closeFullScreen = page.locator('.pagebuilder-header [title="Close Full Screen"]');
        if (await closeFullScreen.isVisible()) {
            await closeFullScreen.click();
        }
        await save(page);
        const content = getStoredBlock(marker, id).content;
        expect(content).toContain('data-content-type="row"');
        expect(content).toContain('data-content-type="text"');
        expect(content).toContain('Existing Page Builder text');
        expect(errors.filter(message => !message.includes("reading 'top'"))).toEqual([]);
    });

    test('text edited on the Page Builder stage is saved', async ({page}) => {
        const id = await open(page, marker, pageBuilderContent);
        await expectLoadedEditor(page);
        await openStage(page);
        const inline = page.locator('.pagebuilder-stage-wrapper.stage-full-screen [data-content-type="text"] .inline-wysiwyg').first();
        await inline.click();
        await expect(inline).toHaveClass(/mce-edit-focus/, {timeout: 30000});
        await inline.press('End');
        await inline.pressSequentially(' edited');
        await expect(inline).toContainText('Existing Page Builder text edited');
        await page.waitForTimeout(3000);
        await page.locator('.pagebuilder-header .icon-pagebuilder-fullscreen-exit').click();
        await save(page);
        expect(getStoredBlock(marker, id).content).toContain('Existing Page Builder text edited');
        expect(errors.filter(message => !message.includes("reading 'top'"))).toEqual([]);
    });
});

test.describe('Native editor without Page Builder', () => {
    test.beforeAll(({browser}, testInfo) => setPageBuilder(browser, testInfo, '0'));
    test.afterAll(resetPageBuilder);

    test('the editor loads the native toolbar without script errors', async ({page}) => {
        await open(page, marker, '<p>Plain</p>');
        await expectLoadedEditor(page);
        await expect(editor(page).locator('iframe')).toBeVisible();
        await expect(editor(page).getByRole('button', {name: 'Show / Hide Editor'})).toBeVisible();
        expect(errors).toEqual([]);
    });

    test('a title-only save keeps the directives byte-identical', async ({page}) => {
        const id = await open(page, marker, directives);
        await expectLoadedEditor(page);
        await page.locator('.loki-form input[data-name="title"]').fill(`${marker} renamed`);
        await save(page);
        expect(getStoredBlock(marker, id).content).toBe(directives);
    });

    test('edited source is saved and shown again after reload', async ({page}) => {
        const id = await open(page, marker, '<p>Before</p>');
        await expectLoadedEditor(page);
        const source = await showSource(page);
        await source.fill(directives);
        await source.dispatchEvent('change');
        await save(page);
        expect(getStoredBlock(marker, id).content).toBe(directives);
        await page.reload();
        await expectLoadedEditor(page);
        const reloaded = await showSource(page);
        await expect.poll(async () => (await reloaded.inputValue()).replace(/>\s+</g, '><')).toBe(directives);
    });

    test('text typed in the visual editor is saved', async ({page}) => {
        const id = await open(page, marker, '<p>Before</p>');
        await expectLoadedEditor(page);
        const body = editor(page).frameLocator('iframe').locator('body');
        await body.click();
        await page.keyboard.press('Control+End');
        await page.keyboard.type(' typed');
        await save(page);
        expect(getStoredBlock(marker, id).content).toBe('<p>Before typed</p>');
    });

    test('Insert Variable adds a variable directive', async ({page}) => {
        const id = await open(page, marker, '<p>Before</p>');
        await expectLoadedEditor(page);
        const source = await showSource(page);
        await editor(page).getByRole('button', {name: 'Insert Variable...'}).click();
        await modal(page).locator('tbody tr.data-row input[type="radio"], tbody tr.data-row input[type="checkbox"]').first().check({timeout: 45000});
        await modal(page).getByRole('button', {name: 'Insert Variable'}).click();
        await expect(source).toHaveValue(/\{\{(config|customVar) /);
        await save(page);
        expect(getStoredBlock(marker, id).content).toMatch(/\{\{(config|customVar) /);
    });

    test('Insert Widget adds a widget directive', async ({page}) => {
        const id = await open(page, marker, '<p>Before</p>');
        await expectLoadedEditor(page);
        const source = await showSource(page);
        await editor(page).getByRole('button', {name: 'Insert Widget...'}).click();
        await modal(page).locator('select[name="widget_type"]').selectOption({label: 'Catalog New Products List'}, {timeout: 45000});
        await expect(modal(page).locator('[name="parameters[products_count]"]')).toBeVisible({timeout: 45000});
        await modal(page).getByRole('button', {name: 'Insert Widget'}).click();
        await expect(source).toHaveValue(/\{\{widget type=/, {timeout: 45000});
        await save(page);
        expect(getStoredBlock(marker, id).content).toContain('{{widget type="Magento\\Catalog\\Block\\Product\\Widget\\NewWidget"');
    });

    test('an image uploaded in the media gallery appears in it', async ({page}) => {
        const name = createMarker();
        await open(page, marker, '<p>Before</p>');
        await expectLoadedEditor(page);
        await showSource(page);
        await editor(page).getByRole('button', {name: 'Insert Image...'}).click();
        await expect(modal(page).getByText('Upload Image').first()).toBeVisible({timeout: 45000});
        await expect(modal(page).getByText(/\d+ records? found/)).toBeVisible({timeout: 45000});
        await expect(modal(page).getByRole('treeitem', {name: 'wysiwyg'})).toHaveAttribute('aria-selected', 'true', {timeout: 45000});
        await modal(page).locator('input[type="file"]').first().setInputFiles({
            name: `${name}.png`,
            mimeType: 'image/png',
            buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
        });
        try {
            await expect(modal(page).locator(`img[src*="${name}"]`)).toBeVisible({timeout: 30000});
        } finally {
            magento('sh', '-c', `rm -f pub/media/wysiwyg/${name}.png`);
        }
    });

    test('Insert Image selects a gallery image and adds a media directive', async ({page}) => {
        const name = createMarker();
        magento('sh', '-c', `echo iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg== | base64 -d > pub/media/wysiwyg/${name}.png`);
        magento('php', 'bin/magento', 'media-gallery:sync');
        try {
            const id = await open(page, marker, '<p>Before</p>');
            await expectLoadedEditor(page);
            const source = await showSource(page);
            await editor(page).getByRole('button', {name: 'Insert Image...'}).click();
            await modal(page).locator(`img[src*="${name}"]`).click({timeout: 45000});
            await modal(page).getByRole('button', {name: 'Add Selected'}).click();
            await expect(source).toHaveValue(new RegExp(`\\{\\{media url=[^}]*${name}`), {timeout: 45000});
            await save(page);
            expect(getStoredBlock(marker, id).content).toContain(`wysiwyg/${name}.png`);
        } finally {
            magento('sh', '-c', `rm -f pub/media/wysiwyg/${name}.png`);
            magento('php', 'bin/magento', 'media-gallery:sync');
        }
    });
});
