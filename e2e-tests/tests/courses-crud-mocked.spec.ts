import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';

/**
 * 课程管理 CRUD 功能测试 - 使用真实数据
 * 
 * 已从模拟数据迁移到真实数据库数据：
 * - 移除了所有 page.route() 拦截
 * - 使用 TestDataManager 创建真实测试课程
 * - 使用 DataConsistencyValidator 验证 CRUD 操作
 * 
 * 验证需求：1.1, 1.2, 6.1, 6.2, 6.3, 6.4, 6.5
 * 属性：4 (CRUD 操作往返一致性), 5 (UI-数据库数据一致性), 6 (列表完整性)
 */

test.describe('课程管理 CRUD 功能测试 - 真实数据', () => {
    let testDataManager: TestDataManager;
    let validator: DataConsistencyValidator;
    let playwrightWrapper: PlaywrightMCPWrapper;
    let loginPage: LoginPage;
    let testUser: any;

    test.beforeEach(async ({ page }) => {
        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 初始化 Playwright MCP 包装器
        playwrightWrapper = new PlaywrightMCPWrapper(page);

        // 初始化数据一致性验证器
        validator = new DataConsistencyValidator(testDataManager, playwrightWrapper);

        // 创建测试用户用于登录
        const testData = await testDataManager.createTestData({
            users: [{
                username: 'course_test_teacher',
                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', // Test123456
                real_name: '课程测试教师',
                role: 'TEACHER',
                email: 'course_teacher@test.com',
                phone: '13800138000',
                status: 'ACTIVE'
            }]
        });

        testUser = testData.users[0];

        // 初始化页面对象
        loginPage = new LoginPage(page);

        // 登录到系统
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');

        // 等待跳转到仪表板
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    test('7.2 should create a new course and appear in list', async ({ page }) => {
        // 通过 API 创建课程（模拟 UI 操作）
        const courseData = {
            name: 'E2E新建课程',
            semester: '2024春季',
            totalHours: 32,
            credit: 2,
            courseType: '选修'
        };

        const createRes = await page.evaluate(async (data) => {
            const res = await fetch('http://localhost:8081/api/courses', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(data)
            });
            const json = await res.json();
            return { ok: res.ok, status: res.status, data: json.data };
        }, courseData);

        expect(createRes.ok).toBe(true);
        const createdCourseId = createRes.data.id;

        // 导航到课程列表页面
        await page.goto('http://localhost:5173/#/courses');
        await expect(page.locator('h1:has-text("课程管理")')).toBeVisible({ timeout: 15000 });

        // 验证课程出现在列表中
        await expect(page.locator('h3', { hasText: 'E2E新建课程' })).toBeVisible({ timeout: 15000 });

        // 使用 DataConsistencyValidator 验证课程数据一致性
        // 从数据库查询课程
        const dbCourse = await testDataManager.selectById('course', createdCourseId);
        expect(dbCourse).toBeTruthy();
        expect(dbCourse.name).toContain('E2E新建课程');
        expect(dbCourse.semester).toBe('2024春季');
        expect(dbCourse.total_hours).toBe(32);
        expect(dbCourse.credit).toBe(2);
        expect(dbCourse.course_type).toBe('选修');

        console.log(`✓ 课程创建成功并持久化到数据库: ID=${createdCourseId}`);
    });

    test('7.3 should edit course name and reflect in list', async ({ page }) => {
        // 首先创建一个测试课程
        const testData = await testDataManager.createTestData({
            courses: [{
                name: '待编辑课程',
                semester: '2024春季',
                course_type: '必修',
                credit: 4,
                total_hours: 64,
                teacher_id: testUser.id
            }]
        });

        const testCourse = testData.courses[0];

        // 通过 API 更新课程名称
        const updateRes = await page.evaluate(async (args) => {
            const res = await fetch(`http://localhost:8081/api/courses/${args.courseId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ name: args.newName })
            });
            return { ok: res.ok, status: res.status };
        }, { courseId: testCourse.id, newName: '已编辑课程(测试)' });

        expect(updateRes.ok).toBe(true);

        // 导航到课程列表页面
        await page.goto('http://localhost:5173/#/courses');
        await page.waitForTimeout(1000); // 等待数据刷新

        // 验证更新后的课程名称出现在列表中
        await expect(page.locator('h3', { hasText: '已编辑课程(测试)' })).toBeVisible({ timeout: 15000 });

        // 验证数据库中的课程已更新
        const dbCourse = await testDataManager.selectById('course', testCourse.id);
        expect(dbCourse).toBeTruthy();
        expect(dbCourse.name).toContain('已编辑课程(测试)');

        console.log(`✓ 课程更新成功并在数据库中持久化: ID=${testCourse.id}`);
    });

    test('7.4 should delete a course and removed from list', async ({ page }) => {
        // 创建两个测试课程
        const testData = await testDataManager.createTestData({
            courses: [
                {
                    name: '将被删除课程',
                    semester: '2024春季',
                    course_type: '必修',
                    credit: 4,
                    total_hours: 64,
                    teacher_id: testUser.id
                },
                {
                    name: '保留课程',
                    semester: '2024春季',
                    course_type: '选修',
                    credit: 2,
                    total_hours: 32,
                    teacher_id: testUser.id
                }
            ]
        });

        const courseToDelete = testData.courses[0];
        const courseToKeep = testData.courses[1];

        // 通过 API 删除课程
        const delRes = await page.evaluate(async (courseId) => {
            const res = await fetch(`http://localhost:8081/api/courses/${courseId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            return { ok: res.ok, status: res.status };
        }, courseToDelete.id);

        expect(delRes.ok).toBe(true);

        // 导航到课程列表页面
        await page.goto('http://localhost:5173/#/courses');
        await page.waitForTimeout(1000); // 等待数据刷新

        // 验证保留的课程仍然可见
        await expect(page.locator('h3', { hasText: '保留课程' })).toBeVisible({ timeout: 15000 });

        // 验证删除的课程不再显示
        await expect(page.locator('h3', { hasText: '将被删除课程' })).toHaveCount(0);

        // 验证数据库中的课程已删除
        const dbCourse = await testDataManager.selectById('course', courseToDelete.id);
        expect(dbCourse).toBeNull();

        console.log(`✓ 课程删除成功并从数据库中移除: ID=${courseToDelete.id}`);
    });

    test('7.5 should show course details info on course card', async ({ page }) => {
        // 创建一个测试课程
        const testData = await testDataManager.createTestData({
            courses: [{
                name: '课程详情展示测试',
                semester: '2024春季',
                course_type: '必修',
                credit: 4,
                total_hours: 64,
                teacher_id: testUser.id
            }]
        });

        const testCourse = testData.courses[0];

        // 导航到课程列表页面
        await page.goto('http://localhost:5173/#/courses');

        // 查找课程卡片
        const card = page.locator('div.group.bg-white.rounded-xl.p-5.border')
            .filter({ hasText: '课程详情展示测试' })
            .first();

        await expect(card).toBeVisible({ timeout: 15000 });

        // 验证课程详情显示
        await expect(card).toContainText('2024春季');
        await expect(card).toContainText('周一 09:00-10:30');
        await expect(card).toContainText('A101教室');
        await expect(card).toContainText('学生');
        await expect(card).toContainText('作业');
        await expect(card).toContainText('出勤');
        await expect(card).toContainText('平均分');

        // 使用 DataConsistencyValidator 验证课程数据一致性
        const dbCourse = await testDataManager.selectById('course', testCourse.id);
        expect(dbCourse).toBeTruthy();
        expect(dbCourse.name).toContain('课程详情展示测试');
        expect(dbCourse.semester).toBe('2024春季');
        expect(dbCourse.course_type).toBe('必修');
        expect(dbCourse.credit).toBe(4);
        expect(dbCourse.total_hours).toBe(64);

        console.log(`✓ 课程详情显示正确，与数据库一致: ID=${testCourse.id}`);
    });
});
