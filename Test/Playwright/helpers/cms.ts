import {expect, Locator, Page} from '@playwright/test';
import {randomBytes} from 'node:crypto';
import {adminUsername, sql} from './admin';

export function createMarker(): string {
    return 'lokiqa' + randomBytes(5).toString('hex').replace(/[0-9]/g, c => 'ghijklmnop'[Number(c)]);
}

export function seedPages(marker: string, pages: Array<{suffix: string, active: boolean}>): string[] {
    return pages.map(({suffix, active}) => {
        const title = `${marker} ${suffix}`;
        const identifier = `${marker}-${suffix}`;
        sql(`INSERT INTO cms_page (title, identifier, is_active, page_layout, content) VALUES ('${title}', '${identifier}', ${active ? 1 : 0}, '1column', '${marker}')`);
        const id = sql(`SELECT page_id FROM cms_page WHERE identifier = '${identifier}'`).split('\n').pop()!.trim();
        sql(`INSERT INTO cms_page_store (page_id, store_id) VALUES (${id}, 0)`);
        sql(`INSERT INTO url_rewrite (entity_type, entity_id, request_path, target_path, store_id) VALUES ('cms-page', ${id}, '${identifier}', 'cms/page/view/page_id/${id}', 1)`);
        return id;
    });
}

export function getPageStates(marker: string): Record<string, {title: string, active: string}> {
    const rows = sql(`SELECT page_id, title, is_active FROM cms_page WHERE identifier LIKE '${marker}-%' ORDER BY page_id`)
        .split('\n').filter(row => /^\d+\t/.test(row));
    const states: Record<string, {title: string, active: string}> = {};
    for (const row of rows) {
        const [id, title, active] = row.split('\t');
        states[id] = {title, active};
    }
    return states;
}

export function hex(value: string): string {
    return Buffer.from(value, 'utf8').toString('hex');
}

export function setContent(id: string, content: string): void {
    sql(`UPDATE cms_page SET content = UNHEX('${hex(content)}') WHERE page_id = ${id}`);
}

export function getColumn(id: string, column: string): string {
    const value = sql(`SELECT CONCAT('hex:', HEX(IFNULL(${column}, ''))) FROM cms_page WHERE page_id = ${id}`)
        .split('\n').find(row => row.startsWith('hex:'))!.slice(4).trim();
    return Buffer.from(value, 'hex').toString('utf8');
}

export function getStoreIds(id: string): string[] {
    return sql(`SELECT store_id FROM cms_page_store WHERE page_id = ${id} ORDER BY store_id`)
        .split('\n').map(row => row.trim()).filter(row => /^\d+$/.test(row));
}

export function cleanupPages(marker: string): void {
    sql(`DELETE FROM url_rewrite WHERE request_path LIKE '${marker}-%'`);
    sql(`DELETE FROM cms_page WHERE identifier LIKE '${marker}-%' OR title LIKE '${marker}%'`);
}

export function resetBookmarks(): void {
    const username = adminUsername.replace(/\\/g, '\\\\').replace(/'/g, "''");
    sql(`DELETE b FROM ui_bookmark b INNER JOIN admin_user u ON u.user_id = b.user_id WHERE b.namespace = 'cms_page_listing' AND u.username = '${username}'`);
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
    return page.locator('.admin__data-grid-outer-wrap[data-bind*="cms_page_listing.cms_page_listing"]');
}

export async function coreRowIds(page: Page): Promise<string[]> {
    await waitForCoreGrid(page);
    const grid = coreGrid(page).locator('.admin__data-grid-wrap table.data-grid');
    return grid.locator('tbody tr.data-row').evaluateAll(
        rows => rows.map(row => (row.querySelector('td:nth-child(2) .data-grid-cell-content')?.textContent || '').trim())
    );
}

export async function waitForCoreGrid(page: Page): Promise<void> {
    await expect(coreGrid(page).locator('.admin__data-grid-wrap table.data-grid:visible')).toHaveCount(1, {timeout: 30000});
    await expect(page.locator('.admin__data-grid-loading-mask:visible')).toHaveCount(0, {timeout: 30000});
}

export async function waitForLokiForm(page: Page): Promise<void> {
    await expect(page.locator('.loki-form')).toBeVisible();
    await page.waitForFunction(() => {
        const form = document.querySelector('.loki-form') as (Element & {_x_dataStack?: unknown[]}) | null;
        return !!form && Array.isArray(form._x_dataStack) && form._x_dataStack.length > 0;
    });
    await expect(page.locator('.loki-form [data-native-editor] [role="status"]')).toBeHidden({timeout: 30000});
}
