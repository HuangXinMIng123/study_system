/**
 * 数据库连接验证测试
 * 
 * 验证数据库连接和基本操作
 * 需求覆盖: 16.1, 16.2
 */

import { test, expect } from '@playwright/test';
import { DatabaseHelper } from '../../helpers/database';
import { configManager } from '../../helpers/config-manager';

test.describe('数据库连接', () => {
    let dbHelper: DatabaseHelper;

    test.beforeAll(async () => {
        // 加载配置
        await configManager.loadConfig();

        // 创建数据库助手
        dbHelper = new DatabaseHelper();
    });

    test.afterAll(async () => {
        // 关闭数据库连接
        if (dbHelper) {
            await dbHelper.disconnect();
        }
    });

    test('应该成功连接到数据库', async () => {
        // 尝试连接
        await expect(dbHelper.connect()).resolves.not.toThrow();
    });

    test('应该能够执行简单查询', async () => {
        await dbHelper.connect();

        // 执行简单查询
        const result = await dbHelper.query('SELECT 1 as test');

        // 验证结果
        expect(result.rows).toBeDefined();
        expect(result.rows.length).toBeGreaterThan(0);
        expect(result.rows[0].test).toBe(1);
    });

    test('应该能够查询数据库版本', async () => {
        await dbHelper.connect();

        // 查询数据库版本
        const result = await dbHelper.query('SELECT VERSION() as version');

        // 验证结果
        expect(result.rows).toBeDefined();
        expect(result.rows.length).toBeGreaterThan(0);
        expect(result.rows[0].version).toBeTruthy();
        console.log(`数据库版本: ${result.rows[0].version}`);
    });

    test('应该能够查询当前数据库', async () => {
        await dbHelper.connect();

        // 查询当前数据库
        const result = await dbHelper.query('SELECT DATABASE() as db_name');

        // 验证结果
        expect(result.rows).toBeDefined();
        expect(result.rows.length).toBeGreaterThan(0);
        expect(result.rows[0].db_name).toBeTruthy();
        console.log(`当前数据库: ${result.rows[0].db_name}`);
    });

    test('应该能够列出数据库表', async () => {
        await dbHelper.connect();

        // 查询所有表
        const result = await dbHelper.query('SHOW TABLES');

        // 验证结果
        expect(result.rows).toBeDefined();
        console.log(`数据库表数量: ${result.rows.length}`);

        // 如果有表，打印前几个
        if (result.rows.length > 0) {
            const tableNames = result.rows.slice(0, 5).map(row => Object.values(row)[0]);
            console.log(`示例表: ${tableNames.join(', ')}`);
        }
    });

    test('应该能够处理查询错误', async () => {
        await dbHelper.connect();

        // 执行无效查询
        await expect(
            dbHelper.query('SELECT * FROM non_existent_table')
        ).rejects.toThrow();
    });

    test('应该能够使用连接池', async () => {
        await dbHelper.connect();

        // 执行多个并发查询
        const queries = Array.from({ length: 5 }, (_, i) =>
            dbHelper.query(`SELECT ${i} as num`)
        );

        const results = await Promise.all(queries);

        // 验证所有查询都成功
        expect(results).toHaveLength(5);
        results.forEach((result, i) => {
            expect(result.rows[0].num).toBe(i);
        });
    });
});
