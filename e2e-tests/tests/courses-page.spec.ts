import { test, expect } from '@playwright/test';
import { CoursesPage } from '../pages/CoursesPage';
import { LoginPage } from '../pages/LoginPage';

/**
 * 课程管理页面对象测试
 * 
 * 验证CoursesPage页面对象的基本功能:
 * - 页面导航
 * - 课程列表获取
 * - 课程筛选和搜索
 * 
 * 验证需求: 3.1, 3.2, 3.3, 3.4, 3.5
 */
test.describe('CoursesPage Page Object', () => {
    let coursesPage: CoursesPage;
    let loginPage: LoginPage;

    test.beforeEach(async ({ page }) => {
        coursesPage = new CoursesPage(page);
        loginPage = new LoginPage(page);

        // 登录系统
        await loginPage.goto('/login');
        await loginPage.login('admin', 'admin123');

        // 等待登录完成
        await page.waitForURL('**/#/dashboard', { timeout: 10000 });

        // 导航到课程管理页面
        await coursesPage.goto('/courses');
        await coursesPage.waitForCoursesLoad();
    });

    test('should navigate to courses page', async ({ page }) => {
        // 验证页面URL
        expect(page.url()).toContain('#/courses');

        // 验证页面标题存在
        const titleVisible = await coursesPage.isVisible('h1:has-text("课程管理")');
        expect(titleVisible).toBe(true);
    });

    test('should get courses list', async () => {
        // 获取课程列表
        const courses = await coursesPage.getCourses();

        // 验证返回的是数组
        expect(Array.isArray(courses)).toBe(true);

        // 如果有课程，验证课程数据结构
        if (courses.length > 0) {
            const firstCourse = courses[0];
            expect(firstCourse).toHaveProperty('id');
            expect(firstCourse).toHaveProperty('name');
            expect(firstCourse).toHaveProperty('semester');
            expect(firstCourse).toHaveProperty('status');
            expect(firstCourse).toHaveProperty('studentCount');
        }
    });

    test('should filter courses by status', async () => {
        // 筛选进行中的课程
        await coursesPage.filterByStatus('active');
        const activeCourses = await coursesPage.getCourses();

        // 验证所有课程状态为active
        activeCourses.forEach(course => {
            expect(course.status).toBe('active');
        });

        // 切换到全部课程
        await coursesPage.filterByStatus('all');
        const allCourses = await coursesPage.getCourses();

        // 验证全部课程数量 >= 进行中的课程数量
        expect(allCourses.length).toBeGreaterThanOrEqual(activeCourses.length);
    });

    test('should search courses', async () => {
        // 获取所有课程
        const allCourses = await coursesPage.getCourses();

        if (allCourses.length > 0) {
            // 使用第一个课程的名称进行搜索
            const searchTerm = allCourses[0].name.substring(0, 3);
            await coursesPage.searchCourses(searchTerm);

            // 获取搜索结果
            const searchResults = await coursesPage.getCourses();

            // 验证搜索结果包含搜索关键词
            searchResults.forEach(course => {
                expect(course.name.toLowerCase()).toContain(searchTerm.toLowerCase());
            });
        }
    });

    test('should get course count', async () => {
        // 获取课程数量
        const count = await coursesPage.getCourseCount();

        // 验证数量是非负整数
        expect(count).toBeGreaterThanOrEqual(0);
        expect(Number.isInteger(count)).toBe(true);

        // 验证数量与课程列表长度一致
        const courses = await coursesPage.getCourses();
        expect(count).toBe(courses.length);
    });

    test('should check if courses list is empty', async () => {
        // 检查课程列表是否为空
        const isEmpty = await coursesPage.isEmpty();

        // 验证isEmpty结果与课程数量一致
        const count = await coursesPage.getCourseCount();
        expect(isEmpty).toBe(count === 0);
    });
});
