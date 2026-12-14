import { test, expect } from '@playwright/test';
import { LoginPage, QuickCoursePage } from '../pages';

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

function randString(rng: () => number, len: number): string {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -_';
    let out = '';
    for (let i = 0; i < len; i++) {
        out += chars[randInt(rng, 0, chars.length - 1)];
    }
    return out;
}

/**
 * 快速建课边界属性测试（按现有表单实现）
 * 覆盖 tasks.md: 8.5
 */

test.describe('快速建课属性测试（表单边界）', () => {
    test.beforeEach(async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test('8.5 property: required fields gate the next step across boundary inputs', async ({ page }) => {
        const rng = mulberry32(20260303);

        const quickCoursePage = new QuickCoursePage(page);
        await quickCoursePage.goto('/quick-course');
        await quickCoursePage.waitForLoad();
        await quickCoursePage.selectTemplateByName('理论课模板');

        const nextBtn = page.locator('button:has-text("下一步")');
        await expect(nextBtn).toBeVisible({ timeout: 15000 });

        const cases = 20;
        for (let i = 0; i < cases; i++) {
            const nameLen = randPick(rng, [0, 1, 2, 10, 50, 200]);
            const semesterLen = randPick(rng, [0, 1, 2, 8, 20]);
            const hours = randPick(rng, ['', '0', '-1', '1', '32', '99999', 'abc']);

            const name = nameLen === 0 ? '' : randString(rng, nameLen);
            const semester = semesterLen === 0 ? '' : `2024春季${randString(rng, Math.max(0, semesterLen - 4))}`;

            await quickCoursePage.fillCourseInfo({
                name,
                semester,
                hours,
                credit: randPick(rng, ['', '0', '0.5', '2', '-1', 'abc'])
            });

            // UI gating for "下一步" is simple non-empty checks:
            // disabled={!courseData.name || !courseData.semester || !courseData.hours}
            // It does not validate numeric ranges/patterns until click-time validation.
            const hoursStr = String(hours);
            const isNumeric = (v: string): boolean => /^-?\d+(\.\d+)?$/.test(v.trim());
            const requiredOk = Boolean(name) && Boolean(semester) && isNumeric(hoursStr) && hoursStr.trim() !== '';

            if (requiredOk) {
                await expect(nextBtn).toBeEnabled();
            } else {
                await expect(nextBtn).toBeDisabled();
            }
        }
    });
});
