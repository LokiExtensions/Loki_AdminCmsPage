import {expect, test} from '@playwright/test';
import {adminLogin, gotoMenuLink} from './helpers/admin';

test('Loki CMS pages grid renders the rows of cms_page_listing', async ({page}) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await adminLogin(page);
    await gotoMenuLink(page, 'loki_cms_page/index/index/');
    await expect(page.locator('.loki-grid table.data-grid')).toBeVisible();
    await expect(page.locator('.loki-grid table.data-grid tbody tr.data-row').first()).toBeVisible();
    expect(errors).toEqual([]);
});
