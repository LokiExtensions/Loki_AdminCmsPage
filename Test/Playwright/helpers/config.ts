import {magento, sql} from './admin';

export function isPageBuilderInstalled(): boolean {
    return magento('php', '-r', 'echo (int)!empty((include "app/etc/config.php")["modules"]["Magento_PageBuilder"]);').trim() === '1';
}

export function overrideConfig(path: string, value: string): () => void {
    const previous = sql(`SELECT CONCAT('value:', value) FROM core_config_data WHERE scope = 'default' AND scope_id = 0 AND path = '${path}'`)
        .split('\n').find(row => row.startsWith('value:'))?.slice(6).trim();
    sql(`INSERT INTO core_config_data (scope, scope_id, path, value) VALUES ('default', 0, '${path}', '${value}') ON DUPLICATE KEY UPDATE value = '${value}'`);
    magento('bin/magento', 'cache:clean', 'config', 'full_page', 'block_html');

    return () => {
        sql(previous === undefined
            ? `DELETE FROM core_config_data WHERE scope = 'default' AND scope_id = 0 AND path = '${path}'`
            : `UPDATE core_config_data SET value = '${previous}' WHERE scope = 'default' AND scope_id = 0 AND path = '${path}'`);
        magento('bin/magento', 'cache:clean', 'config', 'full_page', 'block_html');
    };
}
