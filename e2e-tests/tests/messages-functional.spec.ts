import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';

/**
 * 消息中心功能测试（mock API，保证可重复）
 * 覆盖 tasks.md: 11.1, 11.2, 11.3
 */

test.describe('消息中心功能测试（mock）', () => {
    test.beforeEach(async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test('11.1 should display messages list and tab filtering', async ({ page }) => {
        const allMessages = [
            { id: 'm1', sender: '系统', time: '10:30', content: '系统通知1', isRead: false, type: 'system', avatar: undefined },
            { id: 'm2', sender: '学生A', time: '09:15', content: '学生消息1', isRead: false, type: 'student', avatar: undefined },
            { id: 'm3', sender: '问答', time: '昨天 16:00', content: '问答消息1', isRead: true, type: 'qa', avatar: undefined }
        ];

        await page.route('**/api/messages**', async (route, request) => {
            const url = new URL(request.url());

            if (request.method() === 'GET' && url.pathname.endsWith('/api/messages')) {
                const type = url.searchParams.get('type');
                const filtered = type ? allMessages.filter(m => m.type === type) : allMessages;

                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: filtered })
                });
                return;
            }

            await route.fallback();
        });

        await page.route('**/api/messages/unread-count', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: { total: 2, system: 1, student: 1, qa: 0 }
                    })
                });
                return;
            }
            await route.fallback();
        });

        await page.goto('http://localhost:5173/#/messages');
        await expect(page.locator('h1:has-text("消息中心")')).toBeVisible({ timeout: 15000 });

        await expect(page.locator('p', { hasText: '系统通知1' })).toHaveCount(1);
        await expect(page.locator('p', { hasText: '学生消息1' })).toHaveCount(1);
        await expect(page.locator('p', { hasText: '问答消息1' })).toHaveCount(1);

        // switch to system
        await page.getByRole('button', { name: '系统通知' }).click();
        await expect(page.locator('p', { hasText: '系统通知1' })).toHaveCount(1);
        await expect(page.locator('p', { hasText: '学生消息1' })).toHaveCount(0);

        // switch to student
        await page.getByRole('button', { name: '学生消息' }).click();
        await expect(page.locator('p', { hasText: '学生消息1' })).toHaveCount(1);
        await expect(page.locator('p', { hasText: '系统通知1' })).toHaveCount(0);

        // switch to qa
        await page.locator('button:has-text("问答")').click();
        await expect(page.locator('p', { hasText: '问答消息1' })).toHaveCount(1);
    });

    test('11.2 should display unread count badges', async ({ page }) => {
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

        await page.route('**/api/messages/unread-count', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: { total: 5, system: 2, student: 2, qa: 1 }
                    })
                });
                return;
            }
            await route.fallback();
        });

        await page.goto('http://localhost:5173/#/messages');
        await expect(page.locator('h1:has-text("消息中心")')).toBeVisible({ timeout: 15000 });

        // badges only render when count > 0
        await expect(page.getByRole('button', { name: /^全部\s*5$/ })).toBeVisible();
        await expect(page.getByRole('button', { name: /^系统通知\s*2$/ })).toBeVisible();
        await expect(page.getByRole('button', { name: /^学生消息\s*2$/ })).toBeVisible();
        await expect(page.getByRole('button', { name: /^问答\s*1$/ })).toBeVisible();
    });

    test('11.3 should mark all as read and update unread counts', async ({ page }) => {
        let unread = { total: 2, system: 1, student: 1, qa: 0 };

        await page.route('**/api/messages**', async (route, request) => {
            const url = new URL(request.url());
            if (request.method() === 'GET' && url.pathname.endsWith('/api/messages')) {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: [
                            { id: 'm1', sender: '系统', time: '10:30', content: '系统通知1', isRead: unread.total === 0, type: 'system', avatar: undefined },
                            { id: 'm2', sender: '学生A', time: '09:15', content: '学生消息1', isRead: unread.total === 0, type: 'student', avatar: undefined }
                        ]
                    })
                });
                return;
            }

            if (request.method() === 'PUT' && url.pathname.endsWith('/api/messages/read-all')) {
                unread = { total: 0, system: 0, student: 0, qa: 0 };
                await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, message: 'ok', data: null }) });
                return;
            }

            await route.fallback();
        });

        await page.route('**/api/messages/unread-count', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: unread })
                });
                return;
            }
            await route.fallback();
        });

        await page.goto('http://localhost:5173/#/messages');
        await expect(page.locator('h1:has-text("消息中心")')).toBeVisible({ timeout: 15000 });

        // initially shows unread badge
        await expect(page.getByRole('button', { name: /^全部\s*2$/ })).toBeVisible();

        await page.getByRole('button', { name: /全部已读/ }).click();

        // after mark all, badges should disappear
        await expect(page.getByRole('button', { name: /^全部\s*2$/ })).toHaveCount(0);
    });
});
