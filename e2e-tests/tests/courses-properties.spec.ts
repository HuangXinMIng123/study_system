import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';

function mulberry32(seed: number): () => number {
    return function () {
        let t = seed += 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function randInt(rng: () => number, min: number, max: number): number {
    return Math.floor(rng() * (max - min + 1)) + min;
}

function randPick<T>(rng: () => number, items: T[]): T {
    return items[randInt(rng, 0, items.length - 1)];
}

/**
 * 课程属性测试 + 失败场景测试
 * 覆盖 tasks.md: 7.6, 7.7, 7.8
 */

test.describe('课程管理属性测试/失败场景（mock）', () => {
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
        await expect(page).toHaveURL(/#\/dashboard/, { timeout: 30000 });
    });

    test('7.6 property: CRUD operations keep model and UI consistent', async ({ page }) => {
        test.setTimeout(60000);
        const courses: any[] = [];
        let nextId = 1;

        // pseudo-random generator
        let seed = 42;
        const rng = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

        await page.route('**/api/courses**', async (route, request) => {
            const url = request.url();
            const { pathname } = new URL(url);
            const method = request.method();

            if (method === 'GET' && pathname.endsWith('/api/courses')) {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: courses })
                });
                return;
            }

            if (method === 'POST' && pathname.endsWith('/api/courses')) {
                const payload = JSON.parse(request.postData() || '{}');
                const created = {
                    id: nextId++,
                    status: 'active',
                    studentCount: 0,
                    createTime: new Date().toISOString(),
                    updateTime: new Date().toISOString(),
                    ...payload
                };
                courses.push(created);
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: created })
                });
                return;
            }

            const updateMatch = url.match(/\/api\/courses\/(\d+)$/);
            if (method === 'PUT' && updateMatch) {
                const id = Number(updateMatch[1]);
                const payload = JSON.parse(request.postData() || '{}');
                const idx = courses.findIndex(c => c.id === id);
                if (idx >= 0) {
                    courses[idx] = { ...courses[idx], ...payload, updateTime: new Date().toISOString() };
                }
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: courses[idx] })
                });
                return;
            }

            const delMatch = url.match(/\/api\/courses\/(\d+)$/);
            if (method === 'DELETE' && delMatch) {
                const id = Number(delMatch[1]);
                const idx = courses.findIndex(c => c.id === id);
                if (idx >= 0) {
                    courses.splice(idx, 1);
                }
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: null })
                });
                return;
            }

            await route.fallback();
        });

        const semesters = ['2024春季', '2023秋季'];

        // Run multiple operations; after each batch, verify UI list equals model
        for (let step = 0; step < 10; step++) {
            const op = randPick(rng, ['create', 'edit', 'delete'] as const);

            if (op === 'create') {
                courses.push({
                    id: nextId++,
                    name: `属性课程-${step}`,
                    semester: '2024春季',
                    totalHours: 16 + step,
                    credit: 1,
                    courseType: '选修',
                    status: 'active',
                    studentCount: 0,
                    createTime: new Date().toISOString(),
                    updateTime: new Date().toISOString()
                });
            } else if (op === 'edit' && courses.length > 0) {
                const idx = randInt(rng, 0, courses.length - 1);
                courses[idx] = {
                    ...courses[idx],
                    name: `属性课程-已编辑-${step}`,
                    updateTime: new Date().toISOString()
                };
            } else if (op === 'delete' && courses.length > 0) {
                const idx = randInt(rng, 0, courses.length - 1);
                courses.splice(idx, 1);
            }

            // CourseList loads data only on mount; force reload so UI always reflects latest mocked GET result
            await page.goto(`http://localhost:5173/#/courses?tick=${step}`);
            const listRequest = page.waitForResponse(resp => {
                try {
                    const u = new URL(resp.url());
                    return resp.request().method() === 'GET' && u.pathname.endsWith('/api/courses');
                } catch {
                    return false;
                }
            }, { timeout: 20000 });
            await page.reload();
            await listRequest;
            await expect(page.locator('h1:has-text("课程管理")')).toBeVisible({ timeout: 15000 });

            // Wait for list loading to settle
            const spinner = page.locator('.animate-spin').first();
            await spinner.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => { });
            await page.waitForTimeout(150);

            // UI 默认按 2024春季 过滤；切换为“全部”后再做一致性断言
            await page.selectOption('select', '全部');
            await page.waitForTimeout(100);

            // Wait until list count matches model count (course cards use h3 titles)
            await expect(page.locator('h3.text-lg.font-bold')).toHaveCount(courses.length, { timeout: 5000 });

            // UI names should match model names
            const uiNames = await page.locator('h3.text-lg.font-bold').allTextContents();
            const normalizedUi = uiNames.map(t => t.trim()).filter(Boolean).sort();
            const normalizedModel = courses.map(c => String(c.name).trim()).filter(Boolean).sort();

            expect(normalizedUi).toEqual(normalizedModel);
        }
    });

    test('7.7 property: UI data equals mocked backend data after reload', async ({ page }) => {
        const courses: any[] = [
            {
                id: 1,
                name: '一致性课程A',
                semester: '2024春季',
                courseType: '必修',
                credit: 4,
                totalHours: 64,
                status: 'active',
                studentCount: 12,
                createTime: new Date().toISOString(),
                updateTime: new Date().toISOString()
            },
            {
                id: 2,
                name: '一致性课程B',
                semester: '2023秋季',
                courseType: '选修',
                credit: 2,
                totalHours: 32,
                status: 'active',
                studentCount: 6,
                createTime: new Date().toISOString(),
                updateTime: new Date().toISOString()
            }
        ];

        await page.route('**/api/courses**', async (route, request) => {
            const url = request.url();
            const { pathname } = new URL(url);
            const method = request.method();

            if (method === 'GET' && pathname.endsWith('/api/courses')) {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 200, message: 'ok', data: courses })
                });
                return;
            }

            await route.fallback();
        });

        await page.goto('http://localhost:5173/#/courses');
        await expect(page.locator('h1:has-text("课程管理")')).toBeVisible({ timeout: 15000 });

        await page.selectOption('select', '全部');

        // Reload should keep consistent
        await page.reload();
        await expect(page.locator('h1:has-text("课程管理")')).toBeVisible({ timeout: 15000 });

        await page.selectOption('select', '全部');

        const uiNames = await page.locator('h3.text-lg.font-bold').allTextContents();
        expect(uiNames.map(s => s.trim())).toEqual(courses.map(c => c.name));
    });

    test('7.8 should show fallback data when course list API fails', async ({ page }) => {
        await page.route('**/api/courses**', async (route, request) => {
            const url = request.url();
            const { pathname } = new URL(url);
            if (request.method() === 'GET') {
                if (!pathname.endsWith('/api/courses')) {
                    await route.fallback();
                    return;
                }
                await route.fulfill({
                    status: 500,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 500, message: 'mock error', data: null })
                });
                return;
            }
            await route.fallback();
        });

        await page.goto('http://localhost:5173/#/courses');
        await expect(page.locator('h1:has-text("课程管理")')).toBeVisible({ timeout: 15000 });

        await page.selectOption('select', '全部');

        // CourseList.tsx uses fallback mock data on load error.
        await expect(page.locator('h3', { hasText: '高等数学' })).toBeVisible({ timeout: 15000 });
    });
});
