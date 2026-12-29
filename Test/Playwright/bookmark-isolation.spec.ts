import {expect, test} from '@playwright/test';
import {adminUsername, sql} from './helpers/admin';
import {createMarker, resetBookmarks} from './helpers/cms';

function userId(username: string): string {
    return sql(`SELECT user_id FROM admin_user WHERE username = '${username}'`).split('\n').pop()!.trim();
}

function countBookmarks(id: string, identifier: string): string {
    return sql(`SELECT COUNT(*) FROM ui_bookmark WHERE user_id = ${id} AND namespace = 'cms_page_listing' AND identifier = '${identifier}'`)
        .split('\n').pop()!.trim();
}

test.describe('CMS grid test data isolation', () => {
    test('resetting bookmarks keeps the bookmarks of other admin users', () => {
        const marker = createMarker();
        sql(`INSERT INTO admin_user (firstname, lastname, email, username, password, is_active) VALUES ('Other', 'Admin', '${marker}@example.com', '${marker}', '!', 0)`);

        try {
            const otherId = userId(marker);
            const testAdminId = userId(adminUsername);
            for (const id of [otherId, testAdminId]) {
                sql(`INSERT INTO ui_bookmark (user_id, namespace, identifier, current, title, config) VALUES (${id}, 'cms_page_listing', '${marker}', 0, '${marker}', '{}')`);
            }

            resetBookmarks();

            expect(countBookmarks(otherId, marker)).toBe('1');
            expect(countBookmarks(testAdminId, marker)).toBe('0');
        } finally {
            sql(`DELETE FROM admin_user WHERE username = '${marker}'`);
        }
    });
});
