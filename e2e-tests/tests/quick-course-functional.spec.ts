import { test, expect } from '@playwright/test';
import { LoginPage, QuickCoursePage } from '../pages';

/**
 * 快速建课功能测试（按现有 QuickCourseCreate 页面：模板选择→填写信息→确认创建）
 * 对应 tasks.md 8.x（原 PPT 上传/解析在当前 UI 不存在，因此改为模板建课链路覆盖）
 */

test.describe('快速建课功能测试（模板建课）', () => {
    test.beforeEach(async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test('8.1 should enter quick-course and select a template', async ({ page }) => {
        const quickCoursePage = new QuickCoursePage(page);
        await quickCoursePage.goto('/quick-course');
        await quickCoursePage.waitForLoad();

        // step 1
        await expect(page.locator('h2:has-text("选择课程模板")')).toBeVisible();

        await quickCoursePage.selectTemplateByName('理论课模板');

        // step 2
        await expect(page.locator('h2:has-text("填写课程信息")')).toBeVisible({ timeout: 15000 });
    });

    test('8.2 should validate required fields and prevent next step', async ({ page }) => {
        const quickCoursePage = new QuickCoursePage(page);
        await quickCoursePage.goto('/quick-course');
        await quickCoursePage.waitForLoad();

        await quickCoursePage.selectTemplateByName('实验课模板');
        await expect(page.locator('h2:has-text("填写课程信息")')).toBeVisible();

        // Next disabled until required fields filled
        await expect(page.locator('button:has-text("下一步")')).toBeDisabled();

        // Fill partial
        await quickCoursePage.fillCourseInfo({ name: '快速建课测试', semester: '', hours: 32, credit: 2 });
        await expect(page.locator('button:has-text("下一步")')).toBeDisabled();

        // Fill all required
        await quickCoursePage.fillCourseInfo({ name: '快速建课测试', semester: '2024春季', hours: 32, credit: 2 });
        await expect(page.locator('button:has-text("下一步")')).toBeEnabled();
    });

    test('8.3 should create course from template and show success modal', async ({ page }) => {
        // Mock template creation API
        await page.route('**/api/courses/from-template', async (route, request) => {
            if (request.method() === 'POST') {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        id: 999,
                        name: '快速建课测试-成功',
                        semester: '2024春季',
                        courseType: 'theory',
                        totalHours: 32,
                        credit: 2,
                        status: 'active',
                        createTime: new Date().toISOString(),
                        updateTime: new Date().toISOString()
                    })
                });
                return;
            }
            await route.fallback();
        });

        const quickCoursePage = new QuickCoursePage(page);
        await quickCoursePage.goto('/quick-course');
        await quickCoursePage.waitForLoad();

        await quickCoursePage.selectTemplateByName('理论课模板');
        await quickCoursePage.fillCourseInfo({ name: '快速建课测试-成功', semester: '2024春季', hours: 32, credit: 2 });
        await quickCoursePage.next();

        // step 3
        await expect(page.locator('h2:has-text("确认课程信息")')).toBeVisible({ timeout: 15000 });

        await quickCoursePage.createCourse();

        await expect(page.locator('text=课程创建成功')).toBeVisible({ timeout: 15000 });
        await expect(page.locator('text=课程ID: 999')).toBeVisible();

        // click "查看课程" -> should navigate to courses
        await quickCoursePage.closeSuccessModalAndGoToCourses();
        await expect(page).toHaveURL(/#\/courses/);
    });

    test('8.4 should show error message when create fails', async ({ page }) => {
        await page.route('**/api/courses/from-template', async (route, request) => {
            if (request.method() === 'POST') {
                await route.fulfill({
                    status: 500,
                    contentType: 'application/json',
                    body: JSON.stringify({ code: 500, message: 'mock error', data: null })
                });
                return;
            }
            await route.fallback();
        });

        const quickCoursePage = new QuickCoursePage(page);
        await quickCoursePage.goto('/quick-course');
        await quickCoursePage.waitForLoad();

        await quickCoursePage.selectTemplateByName('理论课模板');
        await quickCoursePage.fillCourseInfo({ name: '快速建课测试-失败', semester: '2024春季', hours: 32, credit: 2 });
        await quickCoursePage.next();

        // Failure path: click create and expect an error message (no success modal)
        await page.locator('button:has-text("创建课程")').click();

        // ErrorMessage component renders message, assert at least one error keyword visible
        const errorVisible = await page.locator('text=Create Course').isVisible().catch(() => false);
        const fallbackVisible = await page.locator('text=失败').isVisible().catch(() => false);
        expect(errorVisible || fallbackVisible).toBe(true);
    });
});
