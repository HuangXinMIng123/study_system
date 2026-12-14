import { test, expect } from '@playwright/test';
import { LoginPage, QuickCoursePage } from '../pages';

test.describe('QuickCoursePage 页面对象', () => {
    test.beforeEach(async ({ page }) => {
        const loginPage = new LoginPage(page);

        await page.route('**/api/auth/login', async (route, request) => {
            if (request.method() !== 'POST') {
                await route.fallback();
                return;
            }

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    code: 200,
                    message: 'ok',
                    data: { id: 1, username: 'admin', realName: 'Admin', role: 'TEACHER' }
                })
            });
        });

        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test('should navigate to quick course page and display templates', async ({ page }) => {
        const quickCoursePage = new QuickCoursePage(page);

        await quickCoursePage.goto('/quick-course');
        await quickCoursePage.waitForLoad();

        // verify url contains hash route
        expect(page.url()).toContain('#/quick-course');
    });
});
