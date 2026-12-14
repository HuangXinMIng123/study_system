import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';

/**
 * 数据分析功能测试（mock API，保证可重复）
 * 覆盖 tasks.md: 12.1, 12.2, 12.3
 */

test.describe('数据分析功能测试（mock）', () => {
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
        await expect(page).toHaveURL(/#\/dashboard/, { timeout: 30000 });
    });

    test('12.1 should show all charts sections', async ({ page }) => {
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

        await page.goto('http://localhost:5173/#/analytics');
        await expect(page.locator('h1:has-text("学情分析报告")')).toBeVisible({ timeout: 15000 });

        await expect(page.locator('h3:has-text("能力掌握雷达图")')).toBeVisible();
        await expect(page.locator('h3:has-text("成绩分布直方图")')).toBeVisible();
        await expect(page.locator('h3:has-text("薄弱知识点分析")')).toBeVisible();
    });

    test('12.2 should show overview metrics values', async ({ page }) => {
        await page.route('**/api/statistics/overview', async (route, request) => {
            if (request.method() === 'GET') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        code: 200,
                        message: 'ok',
                        data: {
                            averageScore: 77.7,
                            passRate: 95.5,
                            homeworkSubmissionRate: 66.6,
                            interactionCount: 999,
                            trends: {
                                averageScore: '+0.0',
                                passRate: '+0.0',
                                homeworkSubmissionRate: '=',
                                interactionCount: '+0'
                            }
                        }
                    })
                });
                return;
            }
            await route.fallback();
        });

        // other endpoints required but not used in this assertion
        await page.route('**/api/statistics/radar', async (route) => {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, message: 'ok', data: [] }) });
        });
        await page.route('**/api/statistics/score-distribution', async (route) => {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, message: 'ok', data: [] }) });
        });
        await page.route('**/api/statistics/weak-points', async (route) => {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, message: 'ok', data: [] }) });
        });

        await page.goto('http://localhost:5173/#/analytics');
        await expect(page.locator('h1:has-text("学情分析报告")')).toBeVisible({ timeout: 15000 });

        await expect(page.locator('text=平均分')).toBeVisible();
        await expect(page.locator('text=77.7')).toBeVisible();

        await expect(page.locator('text=及格率')).toBeVisible();
        await expect(page.locator('text=95.5%')).toBeVisible();

        await expect(page.locator('text=作业提交率')).toBeVisible();
        await expect(page.locator('text=66.6%')).toBeVisible();

        await expect(page.locator('text=师生互动')).toBeVisible();
        await expect(page.locator('text=999')).toBeVisible();
    });

    test('12.3 should show weak points table rows', async ({ page }) => {
        await page.route('**/api/statistics/overview', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    code: 200,
                    message: 'ok',
                    data: {
                        averageScore: 78.5,
                        passRate: 95.0,
                        homeworkSubmissionRate: 100.0,
                        interactionCount: 423,
                        trends: {
                            averageScore: '+3.0',
                            passRate: '+0.5',
                            homeworkSubmissionRate: '=',
                            interactionCount: '+12'
                        }
                    }
                })
            });
        });
        await page.route('**/api/statistics/radar', async (route) => {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, message: 'ok', data: [] }) });
        });
        await page.route('**/api/statistics/score-distribution', async (route) => {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, message: 'ok', data: [] }) });
        });
        await page.route('**/api/statistics/weak-points', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    code: 200,
                    message: 'ok',
                    data: [
                        { topic: '二次函数图像性质', scoreRate: 45, trend: '↓ 5%', studentCount: '24人' },
                        { topic: '三角恒等变换', scoreRate: 52, trend: '↑ 12%', studentCount: '18人' }
                    ]
                })
            });
        });

        await page.goto('http://localhost:5173/#/analytics');
        await expect(page.locator('h3:has-text("薄弱知识点分析")')).toBeVisible({ timeout: 15000 });

        await expect(page.locator('td', { hasText: '二次函数图像性质' })).toBeVisible();
        await expect(page.locator('td', { hasText: '三角恒等变换' })).toBeVisible();
    });
});
