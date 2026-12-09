import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink, sql} from './helpers/admin';
import {cleanupPages, createMarker, getPageStates, lokiGrid, lokiSearch, resetBookmarks, seedPages, waitForLokiForm, waitForLokiGrid} from './helpers/cms';

test.describe.configure({mode: 'serial'});

async function openLokiForm(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_cms_page/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_cms_page/index/form/page_id/${id}/`));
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

test.describe('Loki CMS page form has parity with the core cms_page_form', () => {
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks();
        ids = seedPages(marker, [{suffix: 'alpha', active: true}]);
        await adminLogin(page);
    });

    test.afterEach(() => {
        cleanupPages(marker);
        resetBookmarks();
    });

    test('the form shows the values of the core data provider', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await expect(form(page).locator('input[data-name="title"]')).toHaveValue(`${marker} alpha`);
        await openFieldset(page, 'Search Engine Optimization');
        await expect(form(page).locator('input[data-name="identifier"]')).toHaveValue(`${marker}-alpha`);
        await expect(form(page).locator('select[data-name="page_layout"]')).toHaveValue('1column');
        await expect(form(page).locator('select[data-name="store_id"] option:checked')).toHaveText(['All Store Views']);
        await expect(form(page).getByRole('button', {name: 'Delete Page'})).toBeVisible();
    });

    test('"Save" posts to cms/page/save and returns to the Loki form', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('input[data-name="title"]').fill(`${marker} saved`);
        await openFieldset(page, 'Search Engine Optimization');
        await form(page).locator('input[data-name="meta_title"]').fill(`${marker} meta`);
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText('You saved the page.')).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/loki_cms_page/index/form/page_id/${ids[0]}/`));
        expect(getPageStates(marker)[ids[0]].title).toBe(`${marker} saved`);
        expect(sql(`SELECT meta_title FROM cms_page WHERE page_id = ${ids[0]}`)).toContain(`${marker} meta`);
        await expect(form(page).locator('input[data-name="title"]')).toHaveValue(`${marker} saved`);
    });

    test('"Save & Close" disables the page and returns to the Loki grid', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('.admin__actions-switch-label').first().click();
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Close', {exact: true}).click();

        await expect(page.getByText('You saved the page.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_page\/index\/index\//);
        expect(getPageStates(marker)[ids[0]].active).toBe('0');
    });

    test('"Save & Duplicate" creates a copy via the core controller', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Duplicate', {exact: true}).click();

        await expect(page.getByText('You duplicated the page.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_page\/index\/form\/page_id\/\d+\//);
        const rows = sql(`SELECT page_id FROM cms_page WHERE title = '${marker} alpha'`).split('\n').filter(row => /^\d+$/.test(row));
        expect(rows).toHaveLength(2);
    });

    test('a new page is saved via the "Add New Page" button', async ({page}) => {
        await gotoMenuLink(page, 'loki_cms_page/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Add New Page'}).click();
        await expect(page).toHaveURL(/\/loki_cms_page\/index\/form\//);
        await waitForLokiForm(page);

        await form(page).locator('input[data-name="title"]').fill(`${marker} new`);
        await openFieldset(page, 'Search Engine Optimization');
        await form(page).locator('input[data-name="identifier"]').fill(`${marker}-new`);
        await form(page).locator('.action-toggle').click();
        await form(page).getByText('Save & Close', {exact: true}).click();

        await expect(page.getByText('You saved the page.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_page\/index\/index\//);
        const states = Object.values(getPageStates(marker));
        expect(states.map(state => state.title)).toContain(`${marker} new`);
    });

    test('a required field blocks saving', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('input[data-name="title"]').fill('');
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page).toHaveURL(new RegExp(`/loki_cms_page/index/form/page_id/${ids[0]}/`));
        expect(await form(page).locator('input[data-name="title"]').evaluate(input => (input as HTMLInputElement).validity.valueMissing)).toBe(true);
        expect(getPageStates(marker)[ids[0]].title).toBe(`${marker} alpha`);
    });

    test('collapsible fieldsets start closed like in the core form', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        for (const label of ['Content', 'Search Engine Optimization', 'Page in Websites', 'Design', 'Custom Design Update']) {
            await expect(fieldsetTitle(page, label)).toHaveAttribute('aria-expanded', 'false');
        }
        await expect(form(page).locator('input[data-name="meta_title"]')).toBeHidden();
        await openFieldset(page, 'Search Engine Optimization');
        await expect(form(page).locator('input[data-name="meta_title"]')).toBeVisible();
    });

    test('a required field in a closed fieldset opens that fieldset', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await openFieldset(page, 'Page in Websites');
        await form(page).locator('select[data-name="store_id"]').selectOption([]);
        await fieldsetTitle(page, 'Page in Websites').click();
        await expect(form(page).locator('select[data-name="store_id"]')).toBeHidden();

        await form(page).getByRole('button', {name: 'Save', exact: true}).click();
        await expect(form(page).locator('select[data-name="store_id"]')).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/loki_cms_page/index/form/page_id/${ids[0]}/`));
        expect(getPageStates(marker)[ids[0]].title).toBe(`${marker} alpha`);
    });

    test('"Delete Page" posts to cms/page/delete after confirmation', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        page.once('dialog', dialog => dialog.accept());
        await form(page).getByRole('button', {name: 'Delete Page'}).click();

        await expect(page.getByText('The page has been deleted.')).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_page\/index\/index\//);
        expect(getPageStates(marker)).toEqual({});
    });
});
