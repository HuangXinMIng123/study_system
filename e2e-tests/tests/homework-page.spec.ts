import { test, expect } from '@playwright/test';
import { LoginPage, HomeworkPage } from '../pages';

test.describe('HomeworkPage 页面对象', () => {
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

        await page.route('**/api/courses**', async (route, request) => {
            const url = request.url();
            const { pathname } = new URL(url);
            if (request.method() === 'GET' && pathname.endsWith('/api/courses')) {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: [
                            {
                                id: 1,
                                name: '作业测试课程',
                                semester: '2024春季',
                                courseType: '必修',
                                credit: 4,
                                totalHours: 64,
                                status: 'active',
                                studentCount: 40,
                                createTime: new Date().toISOString(),
                                updateTime: new Date().toISOString()
                            }
                        ]
                    })
                });
                return;
            }
            await route.fallback();
        });

        await page.route('**/api/homework/**', async (route, request) => {
            const url = request.url();
            const { pathname } = new URL(url);
            if (request.method() === 'GET' && pathname.includes('/api/homework/course/')) {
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

    test('should navigate to homework page', async ({ page }) => {
        const homeworkPage = new HomeworkPage(page);
        await homeworkPage.goto('/homework');
        await homeworkPage.waitForLoad();

        expect(page.url()).toContain('#/homework');
    });

    test('should get homework list (may be empty)', async ({ page }) => {
        const homeworkPage = new HomeworkPage(page);
        await homeworkPage.goto('/homework');
        await homeworkPage.waitForLoad();

        const list = await homeworkPage.getHomeworkList();
        expect(Array.isArray(list)).toBe(true);
    });
});
