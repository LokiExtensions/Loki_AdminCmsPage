import {expect, Page, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';
import {
    cleanupPages,
    coreGrid,
    coreRowIds,
    createMarker,
    getColumn,
    getPageStates,
    lokiGrid,
    lokiRowIds,
    lokiSearch,
    lokiUpdate,
    resetBookmarks,
    seedPages,
    waitForCoreGrid,
    waitForLokiGrid,
} from './helpers/cms';

let marker = '';
let ids: string[] = [];

async function openLokiGrid(page: Page): Promise<void> {
    await gotoMenuLink(page, 'loki_cms_page/index/index/');
    await waitForLokiGrid(page);
}

async function limitToFive(page: Page): Promise<void> {
    await lokiGrid(page).locator('.selectmenu-toggle').first().click();
    await lokiUpdate(page, () => lokiGrid(page).locator('button[data-limit="5"]').first().click());
    await expect.poll(() => lokiRowIds(page)).toHaveLength(5);
}

async function nextPage(page: Page): Promise<void> {
    await lokiUpdate(page, () => lokiGrid(page).getByTitle('Next Page').first().click());
}

async function previousPage(page: Page): Promise<void> {
    await lokiUpdate(page, () => lokiGrid(page).getByTitle('Previous Page').first().click());
}

function checkbox(page: Page, id: string) {
    return lokiGrid(page).locator(`input[data-row-id="${id}"]`);
}

async function massAction(page: Page, label: string): Promise<void> {
    await lokiGrid(page).getByRole('button', {name: 'Actions'}).click();
    await lokiGrid(page).locator('[data-role="mass-actions"] li').filter({hasText: label}).click();
}

function activeFlags(): string[] {
    const states = getPageStates(marker);
    return ids.map(id => states[id]?.active);
}

async function searchCoreGrid(page: Page): Promise<void> {
    const saved = page.waitForResponse(response => response.url().includes('/mui/bookmark/save')
        && (response.request().postData() || '').includes(marker));
    const search = coreGrid(page).locator('#fulltext').first();
    await search.fill(`${marker} page3`);
    await search.press('Enter');
    await saved;
    await waitForCoreGrid(page);
}

test.beforeEach(async ({page}) => {
    marker = createMarker();
    resetBookmarks();
    ids = seedPages(marker, Array.from({length: 8}, (_, index) => ({suffix: `page${index}`, active: index !== 1})));
    await adminLogin(page);
});

test.afterEach(() => {
    cleanupPages(marker);
    resetBookmarks();
});

test.describe('CMS grid pagination and columns', () => {
    test.beforeEach(async ({page}) => {
        await openLokiGrid(page);
        await lokiSearch(page, marker);
    });

    test('pages through the matching rows', async ({page}) => {
        await limitToFive(page);
        const first = await lokiRowIds(page);
        await expect(lokiGrid(page).getByTitle('Previous Page').first()).toBeDisabled();

        await nextPage(page);
        const second = await lokiRowIds(page);
        expect(second).toHaveLength(3);
        expect([...first, ...second].sort()).toEqual([...ids].sort());
        await expect(lokiGrid(page).getByTitle('Next Page').first()).toBeDisabled();

        await previousPage(page);
        expect(await lokiRowIds(page)).toEqual(first);
    });

    test('hiding and showing a column is shared with the core grid', async ({page}) => {
        const toggle = () => lokiGrid(page).locator('.admin__data-grid-action-columns > button').click();
        await toggle();
        await lokiUpdate(page, () => lokiGrid(page).locator('label[for="col-identifier"]').click());
        await expect(lokiGrid(page).locator('th[data-column="identifier"]')).toHaveCount(0);

        await gotoMenuLink(page, 'cms/page/');
        await waitForCoreGrid(page);
        await expect(coreGrid(page).locator('.admin__data-grid-wrap thead th').filter({hasText: 'URL Key'})).toBeHidden();

        await openLokiGrid(page);
        await toggle();
        await lokiUpdate(page, () => lokiGrid(page).locator('label[for="col-identifier"]').click());
        await expect(lokiGrid(page).locator('th[data-column="identifier"]')).toBeVisible();
    });
});

test.describe('CMS grid mass actions', () => {
    test.beforeEach(async ({page}) => {
        await openLokiGrid(page);
        await lokiSearch(page, marker);
    });

    test('"Enable" enables only the selected pages', async ({page}) => {
        await checkbox(page, ids[1]).click();
        await massAction(page, 'Enable');

        await expect(page.getByText('A total of 1 record(s) have been enabled.')).toBeVisible();
        expect(activeFlags()).toEqual(Array(8).fill('1'));
    });

    test('cancelling "Delete" keeps the pages, confirming removes them', async ({page}) => {
        await checkbox(page, ids[0]).click();
        await checkbox(page, ids[2]).click();

        const messages: string[] = [];
        page.once('dialog', dialog => {
            messages.push(dialog.message());
            return dialog.dismiss();
        });
        await massAction(page, 'Delete');
        await expect.poll(() => messages.length).toBe(1);
        expect(Object.keys(getPageStates(marker))).toHaveLength(8);
        await expect(checkbox(page, ids[0])).toBeChecked();

        page.once('dialog', dialog => dialog.accept());
        await massAction(page, 'Delete');
        await expect(page.getByText('A total of 2 record(s) have been deleted.')).toBeVisible();
        expect(Object.keys(getPageStates(marker)).sort()).toEqual(ids.filter(id => id !== ids[0] && id !== ids[2]).sort());
    });

    test('"Select All" keeps exclusions made on several pages', async ({page}) => {
        await limitToFive(page);
        const first = (await lokiRowIds(page)).find(id => id !== ids[1])!;
        await lokiGrid(page).locator('.action-multicheck-toggle').click();
        await lokiGrid(page).getByText('Select All', {exact: true}).click();
        await checkbox(page, first).click();

        await nextPage(page);
        const second = (await lokiRowIds(page)).find(id => id !== ids[1])!;
        await checkbox(page, second).click();

        await previousPage(page);
        await expect(checkbox(page, first)).not.toBeChecked();
        await massAction(page, 'Disable');

        await expect(page.getByText('A total of 6 record(s) have been disabled.')).toBeVisible();
        const states = getPageStates(marker);
        expect(ids.filter(id => states[id].active === '1').sort()).toEqual([first, second].sort());
    });
});

test.describe('CMS grid inline edit and core bookmarks', () => {
    test('a rejected inline edit reports the error and changes nothing', async ({page}) => {
        await openLokiGrid(page);
        await lokiSearch(page, marker);
        const cell = lokiGrid(page).locator(`tr[data-item-id="${ids[0]}"] [data-column="identifier"]`);
        await cell.dblclick();
        await cell.locator('input').fill(`${marker}-page2`);

        const dialog = page.waitForEvent('dialog');
        const click = cell.getByRole('button', {name: 'Save'}).click();
        const alert = await dialog;
        expect(alert.message()).toMatch(/URL key.*already exists|URL that already exists/i);
        await alert.accept();
        await click;

        await expect(cell.locator('input')).toHaveValue(`${marker}-page2`);
        expect(getColumn(ids[0], 'identifier')).toBe(`${marker}-page0`);
    });

    test('a core grid search is restored in the Loki grid', async ({page}) => {
        await gotoMenuLink(page, 'cms/page/');
        await waitForCoreGrid(page);
        await searchCoreGrid(page);
        const coreIds = await coreRowIds(page);
        expect(coreIds).toContain(ids[3]);

        await openLokiGrid(page);

        await expect(lokiGrid(page).locator('#grid-search')).toHaveValue(`${marker} page3`);
        expect(await lokiRowIds(page)).toEqual(coreIds);
    });

    test('a view saved in the core grid is available in the Loki grid', async ({page}) => {
        const viewLabel = `View ${marker}`;
        await gotoMenuLink(page, 'cms/page/');
        await waitForCoreGrid(page);
        await searchCoreGrid(page);
        const bookmarks = coreGrid(page).locator('.admin__data-grid-action-bookmarks:visible').first();
        await bookmarks.locator('button.admin__action-dropdown').click();
        await bookmarks.getByText('Save View As...').click();
        const saved = page.waitForResponse(response => response.url().includes('/mui/bookmark/save')
            && decodeURIComponent((response.request().postData() || '').replace(/\+/g, ' ')).includes(viewLabel));
        const input = bookmarks.locator('.action-dropdown-menu-item-edit input:visible');
        await input.fill(viewLabel);
        await input.press('Enter');
        await saved;

        await openLokiGrid(page);

        await expect(lokiGrid(page).locator('[data-role="active-view"]')).toHaveText(viewLabel);
    });
});
