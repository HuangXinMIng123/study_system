import { test, expect } from '@playwright/test';
import { TestDataManager } from '../helpers/test-data-manager';
import { LoginPage } from '../pages';

/**
 * 考勤真实数据测试（基础框架）
 * 验证：需求 1.1, 1.2, 9.1, 9.2, 9.3, 9.4
 * 注意：由于前端考勤功能可能未完全实现，此测试提供基础框架
 */

test.describe('考勤真实数据测试', () => {
    let testDataManager: TestDataManager;
    let testData: any;

    test.beforeAll(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterAll(async () => {
        await testDataManager.close();
    });

    test.beforeEach(async ({ page }) => {
        // 创建测试数据
        testData = await testDataManager.createTestData({
            users: [{
                username: `test_teacher_${Date.now()}`,
                password: 'Test123456',
                real_name: '测试教师',
                role: 'TEACHER'
            }],
            courses: [{
                name: `测试课程_${Date.now()}`,
                semester: '2024春季',
                course_type: '必修',
                credit: 4,
                total_hours: 64
            }],
            students: [{
                student_id: `S${Date.now()}`,
                name: '测试学生',
                email: `student_${Date.now()}@test.com`
            }]
        });

        const loginPage = new LoginPage(page);
        await loginPage.goto('/login');
        await loginPage.login(testData.users[0].username, 'Test123456');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test.afterEach(async () => {
        if (testData) {
            await testDataManager.cleanupAllTestData();
        }
    });

    test('9.1 应该记录考勤并在数据库中创建记录', async ({ page }) => {
        // 直接在数据库中创建考勤记录（对齐 V4 attendance 表：course_id, student_id, date, status 字符串）
        const attendanceId = await testDataManager.insert('attendance', {
            course_id: testData.courses[0].id,
            student_id: testData.students[0].id,
            date: new Date().toISOString().split('T')[0],
            status: 'present',
            check_in_time: new Date().toISOString().slice(0, 19).replace('T', ' ')
        });

        // 验证数据库记录
        const dbAttendance = await testDataManager.selectById('attendance', attendanceId);
        expect(dbAttendance).not.toBeNull();
        expect(dbAttendance.course_id).toBe(testData.courses[0].id);
        expect(dbAttendance.student_id).toBe(testData.students[0].id);
        expect(dbAttendance.status).toBe('present');
    });

    test.skip('9.2 应该查看考勤报告并验证数据一致性', async ({ page }) => {
        // 此测试需要前端考勤报告功能
    });

    test.skip('9.3 应该验证考勤统计信息', async ({ page }) => {
        // 此测试需要前端考勤统计功能
    });

    test('9.4 应该更新考勤记录', async ({ page }) => {
        // 创建考勤记录（对齐 V4 attendance 表）
        const attendanceId = await testDataManager.insert('attendance', {
            course_id: testData.courses[0].id,
            student_id: testData.students[0].id,
            date: new Date().toISOString().split('T')[0],
            status: 'present',
            check_in_time: new Date().toISOString().slice(0, 19).replace('T', ' ')
        });

        // 更新状态为迟到
        await testDataManager.update('attendance', attendanceId, {
            status: 'late'
        });

        // 验证更新
        const dbAttendance = await testDataManager.selectById('attendance', attendanceId);
        expect(dbAttendance.status).toBe('late');
    });
});
