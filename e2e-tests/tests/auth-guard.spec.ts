import { test, expect } from '@playwright/test';

/**
 * 未认证访问控制测试
 * 覆盖 tasks.md: 5.5
 */

test.describe('访问控制测试', () => {
    test('5.5 should redirect to login when visiting protected page without auth', async ({ page }) => {
        // ensure no auth state
        await page.addInitScript(() => {
            localStorage.removeItem('teacher_token');
            localStorage.removeItem('teacher_info');
        });

        await page.goto('http://localhost:5173/#/courses');
        await expect(page).toHaveURL(/#\/login/, { timeout: 30000 });
        await expect(page.locator('button:has-text("登录")')).toBeVisible({ timeout: 30000 });

        expect(page.url()).toContain('#/login');
    });
});
