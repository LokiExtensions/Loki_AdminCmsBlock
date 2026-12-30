import {magento, sql} from './admin';

export function overrideConfig(path: string, value: string): () => void {
    const previous = sql(`SELECT CONCAT('value:', value) FROM core_config_data WHERE scope = 'default' AND scope_id = 0 AND path = '${path}'`)
        .split('\n').find(row => row.startsWith('value:'))?.slice(6).trim();
    const restore = () => {
        sql(previous === undefined
            ? `DELETE FROM core_config_data WHERE scope = 'default' AND scope_id = 0 AND path = '${path}'`
            : `UPDATE core_config_data SET value = '${previous}' WHERE scope = 'default' AND scope_id = 0 AND path = '${path}'`);
        magento('bin/magento', 'cache:clean', 'config', 'full_page', 'block_html');
    };

    try {
        sql(`INSERT INTO core_config_data (scope, scope_id, path, value) VALUES ('default', 0, '${path}', '${value}') ON DUPLICATE KEY UPDATE value = '${value}'`);
        magento('bin/magento', 'cache:clean', 'config', 'full_page', 'block_html');
    } catch (error) {
        restore();
        throw error;
    }

    return restore;
}
