import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';

/**
 * 课程管理功能测试（基础显示）
 * 覆盖 tasks.md: 7.1
 */

test.describe('课程管理功能测试', () => {
    test.beforeEach(async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test('7.1 should navigate to courses and show list container', async ({ page }) => {
        await page.goto('http://localhost:5173/#/courses');
        await expect(page.locator('h1:has-text("课程管理")')).toBeVisible({ timeout: 15000 });

        // create button exists
        await expect(page.locator('button:has-text("创建课程")')).toBeVisible();

        // list container exists (CoursesPage.ts uses .p-6.flex.flex-col.gap-6)
        const listExists = await page.locator('.p-6.flex.flex-col.gap-6').first().isVisible().catch(() => false);
        expect(listExists).toBe(true);
    });
});
