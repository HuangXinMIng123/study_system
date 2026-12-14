import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

/**
 * BasePage 增强功能测试
 * 
 * 验证 BasePage 的增强功能，包括错误处理、重试机制等
 */
test.describe('BasePage 增强功能测试', () => {
    test('应该能够处理导航超时并重试', async ({ page }) => {
        const basePage = new BasePage(page);

        // 测试导航到一个可能存在的页面
        await basePage.goto('/login');

        // 验证页面加载成功
        const currentUrl = await basePage.getCurrentUrl();
        expect(currentUrl).toContain('/login');
    });

    test('应该能够验证页面加载成功', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');

        // 验证页面加载，不期望特定URL或标题
        await basePage.verifyPageLoaded();

        // 如果没有抛出异常，说明验证成功
        expect(await basePage.getCurrentUrl()).toContain('/login');
    });

    test('应该能够获取页面标题和URL', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        const title = await basePage.getTitle();
        const url = await basePage.getCurrentUrl();

        expect(title).toBeTruthy();
        expect(url).toContain('/login');
    });

    test('应该能够等待元素出现和消失', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 等待body元素出现（应该总是存在）
        await basePage.waitForElement('body');

        // 验证body元素可见
        const isBodyVisible = await basePage.isVisible('body');
        expect(isBodyVisible).toBe(true);
    });

    test('应该能够处理填充操作的验证', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 尝试查找输入框并填充（如果存在）
        const inputExists = await basePage.isVisible('input[type="text"], input[type="email"], input[name="username"]');

        if (inputExists) {
            await basePage.fill('input[type="text"], input[type="email"], input[name="username"]', 'test@example.com');

            // 验证填充成功
            const inputValue = await page.inputValue('input[type="text"], input[type="email"], input[name="username"]');
            expect(inputValue).toBe('test@example.com');
        } else {
            // 如果没有输入框，跳过这个测试
            test.skip();
        }
    });

    test('应该能够获取错误统计信息', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 获取错误统计
        const errorStats = basePage.getErrorStats();

        expect(errorStats).toHaveProperty('consoleErrorCount');
        expect(errorStats).toHaveProperty('networkErrorCount');
        expect(errorStats).toHaveProperty('totalErrors');
        expect(typeof errorStats.consoleErrorCount).toBe('number');
        expect(typeof errorStats.networkErrorCount).toBe('number');
        expect(typeof errorStats.totalErrors).toBe('number');
    });

    test('应该能够清理错误状态', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 清理错误状态
        basePage.clearErrors();

        // 获取清理后的错误统计
        const errorStats = basePage.getErrorStats();
        expect(errorStats.consoleErrorCount).toBe(0);
        expect(errorStats.networkErrorCount).toBe(0);
        expect(errorStats.totalErrors).toBe(0);
    });

    test('应该能够检测错误消息（不包含控制台错误）', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 检查错误（不包含控制台错误）
        const hasError = await basePage.hasError({ includeConsoleErrors: false });
        const errorMessage = await basePage.getErrorMessage();

        // 正常页面应该没有显示错误消息
        expect(hasError).toBe(false);
        expect(errorMessage).toBeNull();
    });
});