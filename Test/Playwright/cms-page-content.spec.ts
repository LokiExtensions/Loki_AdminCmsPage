import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink, sql} from './helpers/admin';
import {cleanupPages, createMarker, getColumn, lokiGrid, lokiSearch, resetBookmarks, seedPages, setContent, waitForLokiGrid} from './helpers/cms';
import {isPageBuilderInstalled, overrideConfig} from './helpers/config';
import {form, openContentEditor, openFieldset, openLokiForm, saveLokiForm} from './helpers/form';

let marker = '';
let ids: string[] = [];

function directiveContent(): string {
    return `<h2 class="${marker}-heading">Heading &amp; entity</h2>`
        + `<p><img src="{{media url="wysiwyg/${marker}.png"}}" alt="${marker} image"></p>`
        + `<p>Variable: {{customVar code=${marker}}}</p>`
        + `<p><a href="{{store url="contact"}}">${marker} contact</a></p>`
        + `<div>{{widget type="Magento\\Cms\\Block\\Widget\\Page\\Link" template="widget/link/link_block.phtml" page_id="${ids[1]}" anchor_text="${marker} widget"}}</div>`;
}

function pageBuilderContent(): string {
    return '<div data-content-type="row" data-appearance="contained" data-element="main">'
        + '<div data-enable-parallax="0" data-parallax-speed="0.5" data-background-images="{}" data-background-type="image" data-element="inner">'
        + '<div data-content-type="text" data-appearance="default" data-element="main">'
        + `<p>${marker} page builder text</p>`
        + '</div></div></div>';
}

function createVariable(): void {
    sql(`INSERT INTO variable (code, name) VALUES ('${marker}', '${marker}')`);
    sql(`INSERT INTO variable_value (variable_id, store_id, plain_value, html_value) SELECT variable_id, 0, '${marker} variable value', '<strong>${marker} variable value</strong>' FROM variable WHERE code = '${marker}'`);
}

async function editTitleAndSave(page: Page, openContent = false): Promise<void> {
    await openLokiForm(page, marker, ids[0]);
    if (openContent) {
        await openContentEditor(page);
    }
    await page.waitForLoadState('networkidle');
    await form(page).locator('input[data-name="title"]').fill(`${marker} retitled`);
    await saveLokiForm(page);
}

test.beforeEach(async ({page}) => {
    marker = createMarker();
    resetBookmarks();
    ids = seedPages(marker, [{suffix: 'alpha', active: true}, {suffix: 'target', active: true}]);
    createVariable();
    await adminLogin(page);
});

test.afterEach(() => {
    cleanupPages(marker);
    sql(`DELETE FROM variable WHERE code = '${marker}'`);
    resetBookmarks();
});

test.describe('CMS page content authoring', () => {
    test('saving without opening Content preserves HTML and directives', async ({page}) => {
        const content = directiveContent();
        setContent(ids[0], content);

        await editTitleAndSave(page);

        expect(getColumn(ids[0], 'title')).toBe(`${marker} retitled`);
        expect(getColumn(ids[0], 'content')).toBe(content);
    });

    test('the storefront renders the saved HTML and directives', async ({page}) => {
        setContent(ids[0], directiveContent());
        await editTitleAndSave(page, true);

        await page.goto(`/${marker}-alpha`);

        await expect(page.locator(`h2.${marker}-heading`)).toHaveText('Heading & entity');
        await expect(page.locator(`img[alt="${marker} image"]`)).toHaveAttribute('src', new RegExp(`/media/.*wysiwyg/${marker}\\.png`));
        await expect(page.getByText(`${marker} variable value`)).toBeVisible();
        await expect(page.getByRole('link', {name: `${marker} contact`})).toHaveAttribute('href', /\/contact/);
        await expect(page.getByRole('link', {name: `${marker} widget`})).toHaveAttribute('href', new RegExp(`${marker}-target`));
        expect(await page.locator('#maincontent').innerHTML()).not.toContain('{{');
    });

    test('saving without opening Content preserves Page Builder markup', async ({page}) => {
        test.skip(!isPageBuilderInstalled(), 'Magento_PageBuilder is not enabled');
        const content = pageBuilderContent();
        setContent(ids[0], content);

        await editTitleAndSave(page);

        expect(getColumn(ids[0], 'content')).toBe(content);
        await page.goto(`/${marker}-alpha`);
        await expect(page.locator('[data-content-type="row"] [data-content-type="text"]')).toHaveText(`${marker} page builder text`);
    });
});

test.describe('CMS page editor loading', () => {
    test('"Save" clicked while the editor is still loading saves the page', async ({page}) => {
        await page.route('**/Loki_AdminComponents/js/form/native-editor*.js', async route => {
            await new Promise(resolve => setTimeout(resolve, 5000));
            await route.continue();
        });
        await gotoMenuLink(page, 'loki_cms_page/index/index/');
        await waitForLokiGrid(page);
        await lokiSearch(page, marker);
        await lokiGrid(page).locator(`tr[data-item-id="${ids[0]}"] [data-action="edit"] a`).click();
        await expect(form(page).locator('input[data-name="title"]')).toHaveValue(`${marker} alpha`);
        await form(page).locator('input[data-name="title"]').fill(`${marker} early`);
        await openFieldset(page, 'Content');
        await expect(form(page).locator('[data-native-editor][data-name="content"]').getByRole('status')).toBeVisible();
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect.poll(() => getColumn(ids[0], 'title'), {timeout: 30000}).toBe(`${marker} early`);
        await expect(page).toHaveURL(new RegExp(`/loki_cms_page/index/form/page_id/${ids[0]}/`));
    });
});

test.describe('CMS page native WYSIWYG tools', () => {
    let restoreConfig: (() => void) | null = null;

    test.beforeEach(async ({page}) => {
        restoreConfig = isPageBuilderInstalled() ? overrideConfig('cms/pagebuilder/enabled', '0') : null;
        await openLokiForm(page, marker, ids[0]);
        await openContentEditor(page);
    });

    test.afterEach(() => {
        restoreConfig?.();
        restoreConfig = null;
    });

    for (const [button, dialog, dialogTitle] of [
        ['Insert Widget', '.modal-slide._show, .modal-popup._show', 'Insert Widget'],
        ['Insert Variable', '.modal-slide._show, .modal-popup._show', 'Insert Variable'],
        ['Insert/edit image', '.tox-dialog', 'Insert/Edit Image'],
    ]) {
        test(`the "${button}" toolbar button opens its dialog`, async ({page}) => {
            await form(page).locator('[data-native-editor][data-name="content"]').getByRole('button', {name: button, exact: true}).click();

            await expect(page.locator(dialog).first()).toContainText(dialogTitle, {timeout: 30000});
        });
    }

    test('content edited in the source view is saved unchanged', async ({page}) => {
        const editor = form(page).locator('[data-native-editor][data-name="content"]');
        const textarea = editor.locator('textarea').first();
        await expect(editor.getByRole('application')).toBeVisible({timeout: 30000});
        await editor.getByRole('button', {name: 'Show / Hide Editor'}).click();
        await expect(textarea).toBeVisible();
        const content = directiveContent();
        await textarea.fill(content);
        await textarea.blur();
        await saveLokiForm(page);

        expect(getColumn(ids[0], 'content')).toBe(content);
    });
});
