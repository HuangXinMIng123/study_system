/**
 * 配置管理系统验证测试
 * 
 * 验证配置加载、验证和访问功能
 * 需求覆盖: 16.1, 16.2, 16.3, 16.4, 16.5
 */

import { test, expect } from '@playwright/test';
import { configManager } from '../../helpers/config-manager';

test.describe('配置管理系统', () => {
    test('应该成功加载配置', async () => {
        // 加载配置
        const config = await configManager.loadConfig();

        // 验证配置对象存在
        expect(config).toBeDefined();
        expect(config.database).toBeDefined();
        expect(config.application).toBeDefined();
        expect(config.testData).toBeDefined();
        expect(config.playwright).toBeDefined();
        expect(config.reporting).toBeDefined();
    });

    test('应该正确加载数据库配置', async () => {
        await configManager.loadConfig();
        const dbConfig = configManager.getDatabaseConfig();

        // 验证数据库配置
        expect(dbConfig.host).toBeTruthy();
        expect(dbConfig.port).toBeGreaterThan(0);
        expect(dbConfig.port).toBeLessThanOrEqual(65535);
        expect(dbConfig.database).toBeTruthy();
        expect(dbConfig.user).toBeTruthy();
        expect(dbConfig.password).toBeTruthy();
        expect(dbConfig.testDataPrefix).toBeTruthy();
    });

    test('应该正确加载应用 URL 配置', async () => {
        await configManager.loadConfig();
        const appURLs = configManager.getApplicationURLs();

        // 验证 URL 格式
        expect(appURLs.frontend).toMatch(/^https?:\/\/.+/);
        expect(appURLs.backend).toMatch(/^https?:\/\/.+/);
    });

    test('应该正确加载测试数据配置', async () => {
        await configManager.loadConfig();
        const testDataConfig = configManager.getTestDataConfig();

        // 验证测试数据配置
        expect(testDataConfig.prefix).toBeTruthy();
        expect(typeof testDataConfig.cleanupOnSuccess).toBe('boolean');
        expect(typeof testDataConfig.cleanupOnFailure).toBe('boolean');
        expect(['prefix', 'database', 'schema']).toContain(testDataConfig.isolationStrategy);
    });

    test('应该正确加载 Playwright 配置', async () => {
        await configManager.loadConfig();
        const playwrightConfig = configManager.getPlaywrightConfig();

        // 验证 Playwright 配置
        expect(typeof playwrightConfig.headless).toBe('boolean');
        expect(playwrightConfig.timeout).toBeGreaterThan(0);
        expect(playwrightConfig.retries).toBeGreaterThanOrEqual(0);
        expect(playwrightConfig.workers).toBeGreaterThan(0);
    });

    test('应该正确加载报告配置', async () => {
        await configManager.loadConfig();
        const reportingConfig = configManager.getReportingConfig();

        // 验证报告配置
        expect(reportingConfig.outputDir).toBeTruthy();
        expect(typeof reportingConfig.captureScreenshots).toBe('boolean');
        expect(typeof reportingConfig.captureTraces).toBe('boolean');
        expect(typeof reportingConfig.generateHTMLReport).toBe('boolean');
    });

    test('应该能够打印配置摘要', async () => {
        await configManager.loadConfig();

        // 这个测试只是确保方法不会抛出错误
        expect(() => {
            configManager.printConfigSummary();
        }).not.toThrow();
    });

    test('应该验证有效配置', async () => {
        const config = await configManager.loadConfig();
        const validation = configManager.validateConfig(config);

        // 验证结果应该是有效的
        expect(validation.isValid).toBe(true);
        expect(validation.errors).toHaveLength(0);
    });

    test('应该检测无效的数据库端口', async () => {
        const config = await configManager.loadConfig();

        // 修改为无效端口
        config.database.port = 99999;

        const validation = configManager.validateConfig(config);

        // 验证应该失败
        expect(validation.isValid).toBe(false);
        expect(validation.errors.length).toBeGreaterThan(0);
        expect(validation.errors.some(e => e.includes('端口'))).toBe(true);
    });

    test('应该检测缺失的必需配置', async () => {
        const config = await configManager.loadConfig();

        // 清空必需字段
        config.database.host = '';
        config.database.database = '';

        const validation = configManager.validateConfig(config);

        // 验证应该失败
        expect(validation.isValid).toBe(false);
        expect(validation.errors.length).toBeGreaterThanOrEqual(2);
    });

    test('应该检测无效的 URL 格式', async () => {
        const config = await configManager.loadConfig();

        // 设置无效 URL
        config.application.frontend = 'not-a-valid-url';

        const validation = configManager.validateConfig(config);

        // 验证应该失败
        expect(validation.isValid).toBe(false);
        expect(validation.errors.some(e => e.includes('URL'))).toBe(true);
    });
});
