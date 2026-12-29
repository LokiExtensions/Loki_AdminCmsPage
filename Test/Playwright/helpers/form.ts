import {expect, Locator, Page} from '@playwright/test';
import {gotoMenuLink} from './admin';
import {lokiGrid, lokiSearch, waitForLokiForm, waitForLokiGrid} from './cms';

export function form(page: Page): Locator {
    return page.locator('.loki-form');
}

export function fieldsetTitle(page: Page, label: string): Locator {
    return form(page).locator('.fieldset-wrapper-title').filter({has: page.getByText(label, {exact: true})});
}

export async function openFieldset(page: Page, label: string): Promise<void> {
    const title = fieldsetTitle(page, label);
    if (await title.getAttribute('aria-expanded') !== 'true') {
        await title.click();
    }
    await expect(title).toHaveAttribute('aria-expanded', 'true');
}

export async function openLokiForm(page: Page, marker: string, id: string): Promise<void> {
    await gotoMenuLink(page, 'loki_cms_page/index/index/');
    await waitForLokiGrid(page);
    await lokiSearch(page, marker);
    await lokiGrid(page).locator(`tr[data-item-id="${id}"] [data-action="edit"] a`).click();
    await expect(page).toHaveURL(new RegExp(`/loki_cms_page/index/form/page_id/${id}/`));
    await waitForLokiForm(page);
    await expect(form(page).locator('input[data-name="title"]')).not.toHaveValue('');
}

export async function saveLokiForm(page: Page): Promise<void> {
    await form(page).getByRole('button', {name: 'Save', exact: true}).click();
    await expect(page.getByText('You saved the page.')).toBeVisible();
    await waitForLokiForm(page);
}
