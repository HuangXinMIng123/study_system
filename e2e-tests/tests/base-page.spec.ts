import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

/**
 * BasePage 基类功能测试
 * 
 * 验证 BasePage 提供的通用方法是否正常工作
 */
test.describe('BasePage 基类功能测试', () => {
    test('应该能够导航到指定路径', async ({ page }) => {
        const basePage = new BasePage(page);

        // 导航到登录页面
        await basePage.goto('/login');

        // 验证URL包含login
        expect(page.url()).toContain('/login');
    });

    test('应该能够等待页面加载完成', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 如果没有抛出异常，说明等待成功
        expect(page.url()).toContain('/login');
    });

    test('应该能够检查元素是否可见', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 检查页面上是否有可见元素（例如body标签）
        const isBodyVisible = await basePage.isVisible('body');
        expect(isBodyVisible).toBe(true);

        // 检查不存在的元素
        const isNonExistentVisible = await basePage.isVisible('.non-existent-element-12345');
        expect(isNonExistentVisible).toBe(false);
    });

    test('应该能够获取元素文本', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 尝试获取页面标题或其他文本元素
        // 这个测试可能需要根据实际页面结构调整
        const bodyText = await basePage.getText('body');
        expect(bodyText).toBeTruthy();
    });

    test('应该能够检测错误消息', async ({ page }) => {
        const basePage = new BasePage(page);

        await basePage.goto('/login');
        await basePage.waitForLoad();

        // 初始状态应该没有错误
        const hasError = await basePage.hasError();
        const errorMessage = await basePage.getErrorMessage();

        // 如果页面正常加载，应该没有错误
        // 注意：这个断言可能需要根据实际情况调整
        expect(hasError).toBe(false);
        expect(errorMessage).toBeNull();
    });
});
