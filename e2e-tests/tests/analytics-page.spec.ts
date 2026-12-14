import { test, expect } from '@playwright/test';
import { LoginPage, AnalyticsPage } from '../pages';

test.describe('AnalyticsPage 页面对象', () => {
    test.beforeEach(async ({ page }) => {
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

        const loginPage = new LoginPage(page);
        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test('should navigate to analytics page and show charts', async ({ page }) => {
        await page.route('**/api/statistics/overview', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: {
                            averageScore: 88.5,
                            passRate: 96.0,
                            homeworkSubmissionRate: 90.0,
                            interactionCount: 123,
                            trends: {
                                averageScore: '+1.0',
                                passRate: '+0.5',
                                homeworkSubmissionRate: '=',
                                interactionCount: '+3'
                            }
                        }
                    })
                });
                return;
            }
            await route.fallback();
        });

        await page.route('**/api/statistics/radar', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: [
                            { subject: '代数', classAverage: 100, targetLevel: 110, fullMark: 150 },
                            { subject: '几何', classAverage: 90, targetLevel: 100, fullMark: 150 }
                        ]
                    })
                });
                return;
            }
            await route.fallback();
        });

        await page.route('**/api/statistics/score-distribution', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: [
                            { range: '80-90', count: 12 },
                            { range: '90-100', count: 8 }
                        ]
                    })
                });
                return;
            }
            await route.fallback();
        });

        await page.route('**/api/statistics/weak-points', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: [
                            { topic: '二次函数', scoreRate: 45, trend: '↓ 5%', studentCount: '24人' }
                        ]
                    })
                });
                return;
            }
            await route.fallback();
        });

        const analyticsPage = new AnalyticsPage(page);
        await analyticsPage.goto('/analytics');
        await analyticsPage.waitForLoad();

        expect(page.url()).toContain('#/analytics');
        expect(await analyticsPage.verifyChartsPresent()).toBe(true);
    });
});
