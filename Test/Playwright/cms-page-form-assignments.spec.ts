import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink, sql} from './helpers/admin';
import {cleanupPages, createMarker, getColumn, getPageStates, getStoreIds, lokiGrid, resetBookmarks, seedPages, waitForLokiForm, waitForLokiGrid} from './helpers/cms';
import {form, openFieldset, openLokiForm, saveLokiForm} from './helpers/form';

const duplicateError = /URL key.*already exists|URL that already exists/i;

function isoDate(offsetDays: number): string {
    return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}

test.describe('Loki CMS page assignments, design and server errors', () => {
    let marker = '';
    let ids: string[] = [];

    test.beforeEach(async ({page}) => {
        marker = createMarker();
        resetBookmarks();
        ids = seedPages(marker, [{suffix: 'alpha', active: true}, {suffix: 'beta', active: true}]);
        await adminLogin(page);
    });

    test.afterEach(() => {
        cleanupPages(marker);
        resetBookmarks();
    });

    function storeSelect(page: Page) {
        return form(page).locator('select[data-name="store_id"]');
    }

    test('a store view assignment is saved and shown again', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await openFieldset(page, 'Page in Websites');
        await storeSelect(page).selectOption(['1']);
        await saveLokiForm(page);

        expect(getStoreIds(ids[0])).toEqual(['1']);
        await openFieldset(page, 'Page in Websites');
        await expect(storeSelect(page)).toHaveValues(['1']);

        await storeSelect(page).selectOption(['0']);
        await saveLokiForm(page);
        expect(getStoreIds(ids[0])).toEqual(['0']);
    });

    test('the design layout is saved and applied on the storefront', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await openFieldset(page, 'Design');
        await form(page).locator('select[data-name="page_layout"]').selectOption('2columns-left');
        await saveLokiForm(page);

        expect(getColumn(ids[0], 'page_layout')).toBe('2columns-left');
        await page.goto(`/${marker}-alpha`);
        await expect(page.locator('body')).toHaveClass(/page-layout-2columns-left/);
    });

    test('a scheduled theme update is saved and applied within its date range', async ({page}) => {
        const from = isoDate(-2);
        const to = isoDate(2);
        await openLokiForm(page, marker, ids[0]);
        await openFieldset(page, 'Custom Design Update');
        await form(page).locator('[data-name="custom_theme_from"]').fill(from);
        await form(page).locator('[data-name="custom_theme_from"]').blur();
        await form(page).locator('[data-name="custom_theme_to"]').fill(to);
        await form(page).locator('[data-name="custom_theme_to"]').blur();
        const themeId = sql(`SELECT theme_id FROM theme WHERE area = 'frontend' AND theme_path = 'Magento/blank'`).split('\n').pop()!.trim();
        await form(page).locator('select[data-name="custom_theme"]').selectOption(themeId);
        await form(page).locator('select[data-name="custom_root_template"]').selectOption('2columns-right');
        await saveLokiForm(page);

        expect(getColumn(ids[0], 'custom_theme_from')).toBe(from);
        expect(getColumn(ids[0], 'custom_theme_to')).toBe(to);
        expect(getColumn(ids[0], 'custom_root_template')).toBe('2columns-right');
        await openFieldset(page, 'Custom Design Update');
        await expect(form(page).locator('[data-name="custom_theme_from"]')).toHaveValue(from);
        await expect(form(page).locator('[data-name="custom_theme_to"]')).toHaveValue(to);

        await page.goto(`/${marker}-alpha`);
        expect(await page.content()).toContain('/frontend/Magento/blank/');
    });

    test('saving an unrelated field keeps the scheduled design dates', async ({page}) => {
        const from = isoDate(-2);
        const to = isoDate(2);
        sql(`UPDATE cms_page SET custom_theme_from = '${from}', custom_theme_to = '${to}' WHERE page_id = ${ids[0]}`);

        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('input[data-name="title"]').fill(`${marker} retitled`);
        await saveLokiForm(page);

        expect(getColumn(ids[0], 'title')).toBe(`${marker} retitled`);
        expect(getColumn(ids[0], 'custom_theme_from')).toBe(from);
        expect(getColumn(ids[0], 'custom_theme_to')).toBe(to);
    });

    test('a duplicate identifier shows the server error and saves nothing', async ({page}) => {
        await openLokiForm(page, marker, ids[0]);
        await form(page).locator('input[data-name="title"]').fill(`${marker} retained`);
        await openFieldset(page, 'Search Engine Optimization');
        await form(page).locator('input[data-name="identifier"]').fill(`${marker}-beta`);
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText(duplicateError)).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/loki_cms_page/index/form/page_id/${ids[0]}/`));
        await waitForLokiForm(page);
        await expect(form(page).locator('input[data-name="title"]')).toHaveValue(`${marker} alpha`);
        await openFieldset(page, 'Search Engine Optimization');
        await expect(form(page).locator('input[data-name="identifier"]')).toHaveValue(`${marker}-alpha`);
        expect(getColumn(ids[0], 'title')).toBe(`${marker} alpha`);
        expect(getColumn(ids[0], 'identifier')).toBe(`${marker}-alpha`);
    });

    test('a duplicate identifier on a new page shows the server error and keeps the input', async ({page}) => {
        await gotoMenuLink(page, 'loki_cms_page/index/index/');
        await waitForLokiGrid(page);
        await lokiGrid(page).getByRole('button', {name: 'Add New Page'}).click();
        await waitForLokiForm(page);
        await form(page).locator('input[data-name="title"]').fill(`${marker} duplicate`);
        await openFieldset(page, 'Search Engine Optimization');
        await form(page).locator('input[data-name="identifier"]').fill(`${marker}-beta`);
        await form(page).getByRole('button', {name: 'Save', exact: true}).click();

        await expect(page.getByText(duplicateError)).toBeVisible();
        await expect(page).toHaveURL(/\/loki_cms_page\/index\/form\//);
        await waitForLokiForm(page);
        await expect(form(page).locator('input[data-name="title"]')).toHaveValue(`${marker} duplicate`);
        await openFieldset(page, 'Search Engine Optimization');
        await expect(form(page).locator('input[data-name="identifier"]')).toHaveValue(`${marker}-beta`);
        expect(Object.keys(getPageStates(marker))).toHaveLength(2);
    });
});
