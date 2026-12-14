import { test, expect } from '@playwright/test';
import { LoginPage, MessagesPage } from '../pages';

test.describe('MessagesPage 页面对象', () => {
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

        await page.route('**/api/messages/unread-count', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: { total: 0, system: 0, student: 0, qa: 0 } })
                });
                return;
            }
            await route.fallback();
        });

        await page.route('**/api/messages**', async (route, request) => {
            const url = new URL(request.url());
            if (request.method() === 'GET' && url.pathname.endsWith('/api/messages')) {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: [] })
                });
                return;
            }
            await route.fallback();
        });

        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test('should navigate to messages page', async ({ page }) => {
        const messagesPage = new MessagesPage(page);
        await messagesPage.goto('/messages');
        await messagesPage.waitForLoad();

        expect(page.url()).toContain('#/messages');
    });

    test('should switch tabs', async ({ page }) => {
        const messagesPage = new MessagesPage(page);
        await messagesPage.goto('/messages');
        await messagesPage.waitForLoad();

        await messagesPage.switchTab('system');
        await messagesPage.switchTab('student');
        await messagesPage.switchTab('qa');
        await messagesPage.switchTab('all');

        expect(page.url()).toContain('#/messages');
    });
});
