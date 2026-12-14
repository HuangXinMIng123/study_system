/**
 * 简单验证测试 - 不需要数据库连接
 * 用于验证测试框架是否正常工作
 */

import { test, expect } from '@playwright/test';

test.describe('简单验证测试', () => {
    test('应该能够运行基本测试', () => {
        expect(1 + 1).toBe(2);
    });

    test('应该能够访问环境变量', () => {
        const baseUrl = process.env.BASE_URL || 'http://localhost:5173';
        expect(baseUrl).toBeDefined();
        expect(baseUrl).toContain('localhost');
    });

    test('应该能够导入 TestDataManager 类', () => {
        const { TestDataManager } = require('../helpers/test-data-manager');
        expect(TestDataManager).toBeDefined();
        expect(typeof TestDataManager.generateUser).toBe('function');
    });

    test('应该能够生成测试用户数据', () => {
        const { TestDataManager } = require('../helpers/test-data-manager');
        const user = TestDataManager.generateUser();
        expect(user).toBeDefined();
        expect(user.username).toBeDefined();
        expect(user.password).toBeDefined();
    });
});
