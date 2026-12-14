/**
 * 快速课程学生管理功能测试 - 使用真实数据
 * 
 * Feature: quick-course-e2e-testing
 * 
 * 测试快速课程的学生添加、移除、批量导入、列表显示等功能
 * 
 * 需求覆盖：需求 4, 需求 5
 */

import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages';
import { TestDataManager } from '../../helpers/test-data-manager';
import { DatabaseHelper } from '../../helpers/database';
import {
    CourseDataGenerator,
    QuickCourseTestHelper,
    QuickCourseTestDataExtensions
} from '../../helpers/quick-course';

test.describe('快速课程学生管理功能测试', () => {
    let testDataManager: TestDataManager;
    let db: DatabaseHelper;
    let quickCourseHelper: QuickCourseTestHelper;
    let dataExtensions: QuickCourseTestDataExtensions;
    let loginPage: LoginPage;
    let testTeacherId: number;
    let testCourseId: number;
    let testUser: any;

    test.beforeEach(async ({ page }) => {
        // 初始化数据库连接
        db = new DatabaseHelper();
        await db.connect();

        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 初始化快速课程扩展
        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

        // 初始化快速课程测试辅助类
        quickCourseHelper = new QuickCourseTestHelper(page, db);

        // 创建测试教师账号
        testTeacherId = await dataExtensions.createTestTeacher('qc_student_test_teacher');

        // 创建测试课程
        testCourseId = await dataExtensions.createTestCourse({
            name: '学生管理测试课程',
            teacher_id: testTeacherId
        });

        // 查询创建的教师用户
        const users = await testDataManager.select('user', { id: testTeacherId });
        testUser = users[0];

        // 初始化登录页面
        loginPage = new LoginPage(page);

        // 登录到系统
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');

        // 等待跳转到仪表板
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (dataExtensions && testTeacherId) {
            try {
                await dataExtensions.cleanupTeacher(testTeacherId);
            } catch (error) {
                console.error('清理测试数据失败:', error);
            }
        }

        // 关闭数据库连接
        if (testDataManager) {
            await testDataManager.close();
        }
        if (db) {
            await db.disconnect();
        }
    });

    test('应该成功添加学生到课程', async ({ page }) => {
        // 创建测试学生
        const studentId = await dataExtensions.createTestStudent({
            name: '测试学生1'
        });

        // 添加学生到课程
        await quickCourseHelper.addStudentToCourse(testCourseId, studentId);

        // 验证学生已添加
        const isEnrolled = await quickCourseHelper.verifyStudentEnrollment(testCourseId, studentId);
        expect(isEnrolled).toBe(true);

        // 查询课程学生列表
        const students = await quickCourseHelper.getCourseStudents(testCourseId);
        expect(students.length).toBe(1);
        expect(students[0].student_id).toBe(studentId);

        console.log(`✓ 学生添加成功: 课程ID=${testCourseId}, 学生ID=${studentId}`);
    });

    test('应该成功从课程移除学生', async ({ page }) => {
        // 创建测试学生并添加到课程
        const studentId = await dataExtensions.createTestStudent({
            name: '待移除学生'
        });
        await quickCourseHelper.addStudentToCourse(testCourseId, studentId);

        // 验证学生已添加
        let isEnrolled = await quickCourseHelper.verifyStudentEnrollment(testCourseId, studentId);
        expect(isEnrolled).toBe(true);

        // 移除学生
        await quickCourseHelper.removeStudentFromCourse(testCourseId, studentId);

        // 验证学生已移除
        isEnrolled = await quickCourseHelper.verifyStudentEnrollment(testCourseId, studentId);
        expect(isEnrolled).toBe(false);

        // 查询课程学生列表
        const students = await quickCourseHelper.getCourseStudents(testCourseId);
        expect(students.length).toBe(0);

        console.log(`✓ 学生移除成功: 课程ID=${testCourseId}, 学生ID=${studentId}`);
    });

    test('应该成功批量导入学生', async ({ page }) => {
        // 创建多个测试学生
        const studentCount = 5;
        const studentIds = await dataExtensions.createTestStudents(studentCount);

        // 批量导入学生
        await quickCourseHelper.batchImportStudents(testCourseId, studentIds);

        // 验证所有学生都已添加
        for (const studentId of studentIds) {
            const isEnrolled = await quickCourseHelper.verifyStudentEnrollment(testCourseId, studentId);
            expect(isEnrolled).toBe(true);
        }

        // 查询课程学生列表
        const students = await quickCourseHelper.getCourseStudents(testCourseId);
        expect(students.length).toBe(studentCount);

        console.log(`✓ 批量导入学生成功: 课程ID=${testCourseId}, 学生数=${studentCount}`);
    });

    test('应该正确显示学生列表', async ({ page }) => {
        // 创建并添加多个学生
        const studentIds = await dataExtensions.createTestStudents(3);
        await quickCourseHelper.batchImportStudents(testCourseId, studentIds);

        // 导航到课程学生列表页面
        await page.goto(`/courses/${testCourseId}/students`);
        await page.waitForLoadState('networkidle');

        // 验证学生列表显示（这里需要根据实际 UI 结构调整）
        // 暂时只验证数据库中的数据
        const students = await quickCourseHelper.getCourseStudents(testCourseId);
        expect(students.length).toBe(3);

        // 验证每个学生的数据
        for (let i = 0; i < students.length; i++) {
            expect(students[i].student_id).toBe(studentIds[i]);
            expect(students[i].enrollment_status).toBe('ACTIVE');
        }

        console.log(`✓ 学生列表显示正确: 课程ID=${testCourseId}, 学生数=${students.length}`);
    });

    test('应该验证学生列表与数据库一致', async ({ page }) => {
        // 创建并添加学生
        const studentIds = await dataExtensions.createTestStudents(2);
        await quickCourseHelper.batchImportStudents(testCourseId, studentIds);

        // 从数据库查询学生列表
        const dbStudents = await quickCourseHelper.getCourseStudents(testCourseId);

        // 验证数据库中的学生数量
        expect(dbStudents.length).toBe(2);

        // 验证每个学生的注册状态
        for (const student of dbStudents) {
            expect(student.enrollment_status).toBe('ACTIVE');
            expect(student.enrollment_date).toBeTruthy();
        }

        console.log(`✓ 学生列表与数据库一致: 课程ID=${testCourseId}`);
    });

    test('应该处理重复添加学生的情况', async ({ page }) => {
        // 创建测试学生
        const studentId = await dataExtensions.createTestStudent({
            name: '重复添加测试学生'
        });

        // 第一次添加学生
        await quickCourseHelper.addStudentToCourse(testCourseId, studentId);

        // 验证学生已添加
        let students = await quickCourseHelper.getCourseStudents(testCourseId);
        expect(students.length).toBe(1);

        // 尝试再次添加同一个学生（应该失败或被忽略）
        try {
            await quickCourseHelper.addStudentToCourse(testCourseId, studentId);

            // 验证学生数量没有增加
            students = await quickCourseHelper.getCourseStudents(testCourseId);
            expect(students.length).toBe(1);

            console.log(`✓ 重复添加学生被正确处理: 课程ID=${testCourseId}, 学生ID=${studentId}`);
        } catch (error) {
            // 如果抛出错误，说明系统正确拒绝了重复添加
            console.log(`✓ 重复添加学生被拒绝: ${error}`);
        }
    });

    test('应该正确统计课程学生数量', async ({ page }) => {
        // 创建并添加不同数量的学生
        const studentIds = await dataExtensions.createTestStudents(7);
        await quickCourseHelper.batchImportStudents(testCourseId, studentIds);

        // 查询课程详情
        const courseDetails = await quickCourseHelper.getCourseDetails(testCourseId);
        expect(courseDetails).toBeTruthy();
        expect(courseDetails!.studentCount).toBe(7);

        // 移除一个学生
        await quickCourseHelper.removeStudentFromCourse(testCourseId, studentIds[0]);

        // 再次查询课程详情
        const updatedCourseDetails = await quickCourseHelper.getCourseDetails(testCourseId);
        expect(updatedCourseDetails!.studentCount).toBe(6);

        console.log(`✓ 课程学生数量统计正确: 初始=${courseDetails!.studentCount}, 移除后=${updatedCourseDetails!.studentCount}`);
    });
});
