import { test, expect } from '@playwright/test';

/**
 * 测试基础设施验证
 * 
 * 此测试文件用于验证测试环境配置是否正确
 */

test.describe('测试基础设施验证', () => {
    test('应该能够访问教师端系统', async ({ page }) => {
        // 尝试访问系统首页
        await page.goto('/');

        // 验证页面标题存在
        await expect(page).toHaveTitle(/.*/);

        // 验证页面加载成功
        expect(page.url()).toContain('localhost:5173');
    });

    test('应该能够捕获截图', async ({ page }) => {
        await page.goto('/');

        // 捕获截图以验证截图功能
        const screenshot = await page.screenshot();
        expect(screenshot).toBeTruthy();
        expect(screenshot.length).toBeGreaterThan(0);
    });

    test('应该能够获取页面内容', async ({ page }) => {
        await page.goto('/');

        // 获取页面内容
        const content = await page.content();
        expect(content).toBeTruthy();
        expect(content.length).toBeGreaterThan(0);
    });
});
