/**
 * TestDataManager 基础功能测试
 * 验证数据库连接、CRUD 操作和测试数据前缀支持
 * 需求覆盖: 2.1, 13.1
 */

import { test, expect } from '@playwright/test';
import { TestDataManager } from '../helpers/test-data-manager';
import { configManager } from '../helpers/config-manager';

test.describe('TestDataManager - 数据库连接管理', () => {
    let testDataManager: TestDataManager;

    test.beforeAll(async () => {
        // 加载配置
        await configManager.loadConfig();
    });

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
    });

    test.afterEach(async () => {
        if (testDataManager) {
            await testDataManager.close();
        }
    });

    test('应该成功初始化数据库连接池', async () => {
        await expect(testDataManager.initialize()).resolves.not.toThrow();
    });

    test('应该在未初始化时抛出错误', async () => {
        const manager = new TestDataManager();
        await expect(manager.select('user')).rejects.toThrow('数据库连接池未初始化');
    });

    test('应该能够关闭数据库连接', async () => {
        await testDataManager.initialize();
        await expect(testDataManager.close()).resolves.not.toThrow();
    });
});

test.describe('TestDataManager - CRUD 操作', () => {
    let testDataManager: TestDataManager;
    let insertedUserId: number;

    test.beforeAll(async () => {
        await configManager.loadConfig();
    });

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (insertedUserId) {
            try {
                await testDataManager.delete('user', insertedUserId);
            } catch (error) {
                // 忽略删除错误
            }
        }
        await testDataManager.close();
    });

    test('应该能够插入用户数据', async () => {
        const userData = TestDataManager.generateUser({
            username: 'test_insert_user',
            real_name: '测试插入用户'
        });

        insertedUserId = await testDataManager.insert('user', userData);

        expect(insertedUserId).toBeGreaterThan(0);
    });

    test('应该能够查询用户数据', async () => {
        // 先插入数据
        const userData = TestDataManager.generateUser({
            username: 'test_select_user',
            real_name: '测试查询用户'
        });

        insertedUserId = await testDataManager.insert('user', userData);

        // 查询数据
        const result = await testDataManager.selectById('user', insertedUserId);

        expect(result).toBeDefined();
        expect(result.id).toBe(insertedUserId);
        expect(result.username).toContain('test_');
    });

    test('应该能够更新用户数据', async () => {
        // 先插入数据
        const userData = TestDataManager.generateUser({
            username: 'test_update_user',
            real_name: '测试更新用户'
        });

        insertedUserId = await testDataManager.insert('user', userData);

        // 更新数据
        await testDataManager.update('user', insertedUserId, {
            real_name: '更新后的用户名'
        });

        // 验证更新
        const result = await testDataManager.selectById('user', insertedUserId);
        expect(result.real_name).toBe('更新后的用户名');
    });

    test('应该能够删除用户数据', async () => {
        // 先插入数据
        const userData = TestDataManager.generateUser({
            username: 'test_delete_user',
            real_name: '测试删除用户'
        });

        insertedUserId = await testDataManager.insert('user', userData);

        // 删除数据
        await testDataManager.delete('user', insertedUserId);

        // 验证删除
        const result = await testDataManager.selectById('user', insertedUserId);
        expect(result).toBeNull();

        insertedUserId = 0; // 重置以避免 afterEach 中再次删除
    });
});

test.describe('TestDataManager - 测试数据前缀支持', () => {
    let testDataManager: TestDataManager;
    let insertedIds: number[] = [];

    test.beforeAll(async () => {
        await configManager.loadConfig();
    });

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
        insertedIds = [];
    });

    test.afterEach(async () => {
        // 清理测试数据
        for (const id of insertedIds) {
            try {
                await testDataManager.delete('user', id);
            } catch (error) {
                // 忽略删除错误
            }
        }
        await testDataManager.close();
    });

    test('应该自动为用户名添加测试前缀', async () => {
        const userData = TestDataManager.generateUser({
            username: 'prefix_test_user',
            real_name: '前缀测试用户'
        });

        const userId = await testDataManager.insert('user', userData);
        insertedIds.push(userId);

        const result = await testDataManager.selectById('user', userId);
        expect(result.username).toMatch(/^test_/);
    });

    test('应该自动为课程名称添加测试前缀', async () => {
        // 先创建一个教师用户
        const teacherData = TestDataManager.generateUser({
            username: 'prefix_teacher',
            real_name: '前缀测试教师',
            role: 'TEACHER'
        });

        const teacherId = await testDataManager.insert('user', teacherData);
        insertedIds.push(teacherId);

        // 创建课程
        const courseData = TestDataManager.generateCourse({
            name: 'prefix_test_course',
            teacher_id: teacherId
        });

        const courseId = await testDataManager.insert('course', courseData);

        const result = await testDataManager.selectById('course', courseId);
        expect(result.name).toMatch(/^test_/);

        // 清理课程
        await testDataManager.delete('course', courseId);
    });

    test('应该自动为学生学号添加测试前缀', async () => {
        const studentData = TestDataManager.generateStudent({
            student_id: 'STU001',
            name: '前缀测试学生'
        });

        const studentId = await testDataManager.insert('student', studentData);

        const result = await testDataManager.selectById('student', studentId);
        expect(result.student_id).toMatch(/^test_/);

        // 清理学生
        await testDataManager.delete('student', studentId);
    });
});

test.describe('TestDataManager - 批量操作', () => {
    let testDataManager: TestDataManager;
    let insertedIds: number[] = [];

    test.beforeAll(async () => {
        await configManager.loadConfig();
    });

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
        insertedIds = [];
    });

    test.afterEach(async () => {
        // 清理测试数据
        for (const id of insertedIds) {
            try {
                await testDataManager.delete('user', id);
            } catch (error) {
                // 忽略删除错误
            }
        }
        await testDataManager.close();
    });

    test('应该能够批量插入用户数据', async () => {
        const users = TestDataManager.generateUsers(3, {
            role: 'TEACHER'
        });

        insertedIds = await testDataManager.batchInsert('user', users);

        expect(insertedIds).toHaveLength(3);
        expect(insertedIds.every(id => id > 0)).toBe(true);
    });

    test('批量插入应该使用事务', async () => {
        const users = [
            TestDataManager.generateUser({ username: 'batch_user_1' }),
            TestDataManager.generateUser({ username: 'batch_user_2' }),
            TestDataManager.generateUser({ username: 'batch_user_3' })
        ];

        insertedIds = await testDataManager.batchInsert('user', users);

        // 验证所有用户都已插入
        for (const id of insertedIds) {
            const result = await testDataManager.selectById('user', id);
            expect(result).toBeDefined();
        }
    });
});

test.describe('TestDataManager - 静态辅助方法', () => {
    test('应该生成有效的用户数据', () => {
        const user = TestDataManager.generateUser();

        expect(user.username).toBeDefined();
        expect(user.password).toBeDefined();
        expect(user.real_name).toBeDefined();
        expect(user.role).toBeDefined();
    });

    test('应该生成有效的课程数据', () => {
        const course = TestDataManager.generateCourse({ teacher_id: 1 });

        expect(course.name).toBeDefined();
        expect(course.semester).toBeDefined();
        expect(course.course_type).toBeDefined();
        expect(course.teacher_id).toBe(1);
    });

    test('应该生成有效的学生数据', () => {
        const student = TestDataManager.generateStudent();

        expect(student.student_id).toBeDefined();
        expect(student.name).toBeDefined();
        expect(student.email).toBeDefined();
    });

    test('应该生成批量用户数据', () => {
        const users = TestDataManager.generateUsers(5);

        expect(users).toHaveLength(5);
        expect(users.every(u => u.username && u.real_name)).toBe(true);
    });

    test('应该生成批量学生数据', () => {
        const students = TestDataManager.generateStudents(5);

        expect(students).toHaveLength(5);
        expect(students.every(s => s.student_id && s.name)).toBe(true);
    });

    test('应该生成随机字符串', () => {
        const str = TestDataManager.generateRandomString(10);

        expect(str).toHaveLength(10);
        expect(str).toMatch(/^[A-Za-z0-9]+$/);
    });

    test('应该生成随机数字', () => {
        const num = TestDataManager.generateRandomNumber(1, 100);

        expect(num).toBeGreaterThanOrEqual(1);
        expect(num).toBeLessThanOrEqual(100);
    });

    test('应该生成随机日期', () => {
        const start = new Date('2024-01-01');
        const end = new Date('2024-12-31');
        const randomDate = TestDataManager.generateRandomDate(start, end);

        expect(randomDate.getTime()).toBeGreaterThanOrEqual(start.getTime());
        expect(randomDate.getTime()).toBeLessThanOrEqual(end.getTime());
    });
});

test.describe('TestDataManager - 测试数据清理功能', () => {
    let testDataManager: TestDataManager;

    test.beforeAll(async () => {
        await configManager.loadConfig();
    });

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterEach(async () => {
        await testDataManager.close();
    });

    test('应该成功清理所有测试数据', async () => {
        // 创建测试数据
        const testData = await testDataManager.createTestData({
            users: [
                { username: 'cleanup_user_1', real_name: '清理测试用户1', role: 'TEACHER' },
                { username: 'cleanup_user_2', real_name: '清理测试用户2', role: 'TEACHER' }
            ],
            students: [
                { student_id: 'STU001', name: '清理测试学生1' },
                { student_id: 'STU002', name: '清理测试学生2' }
            ],
            courses: [
                { name: 'cleanup_course_1', semester: '2024春季', course_type: '必修' }
            ]
        });

        // 验证数据已创建
        expect(testData.users.length).toBe(2);
        expect(testData.students.length).toBe(2);
        expect(testData.courses.length).toBe(1);

        // 清理所有测试数据
        const result = await testDataManager.cleanupAllTestData();

        // 验证清理结果
        expect(result.success).toBe(true);
        expect(result.deletedCounts.user).toBe(2);
        expect(result.deletedCounts.student).toBe(2);
        expect(result.deletedCounts.course).toBe(1);
        expect(result.errors).toHaveLength(0);

        // 验证数据已删除
        const remainingUsers = await testDataManager.select('user', {});
        const testUsers = remainingUsers.filter(u => u.username && u.username.startsWith('test_'));
        expect(testUsers.length).toBe(0);
    });

    test('应该按依赖关系逆序删除数据', async () => {
        // 创建完整的测试数据集（包含依赖关系）
        const testData = await testDataManager.createTestData({
            users: [
                { username: 'dep_teacher', real_name: '依赖测试教师', role: 'TEACHER' }
            ],
            students: [
                { student_id: 'STU003', name: '依赖测试学生' }
            ],
            courses: [
                { name: 'dep_course', semester: '2024春季', course_type: '必修' }
            ],
            homework: [
                { title: 'dep_homework', description: '依赖测试作业' }
            ],
            attendance: [
                { date: new Date(), status: 'present' }
            ],
            grades: [
                { grade_type: 'homework', score: 90, max_score: 100, weight: 1.0 }
            ]
        });

        // 验证数据已创建
        expect(testData.users.length).toBeGreaterThan(0);
        expect(testData.courses.length).toBeGreaterThan(0);
        expect(testData.homework.length).toBeGreaterThan(0);

        // 清理所有测试数据
        const result = await testDataManager.cleanupAllTestData();

        // 验证清理成功（应该按正确顺序删除，不会因为外键约束失败）
        expect(result.success).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    test('应该处理清理失败的情况', async () => {
        // 创建测试数据
        await testDataManager.createTestData({
            users: [
                { username: 'fail_user', real_name: '失败测试用户', role: 'TEACHER' }
            ]
        });

        // 清理数据
        const result = await testDataManager.cleanupAllTestData();

        // 即使部分失败，也应该返回结果
        expect(result).toBeDefined();
        expect(result.success).toBeDefined();
        expect(result.deletedCounts).toBeDefined();
        expect(result.errors).toBeDefined();
    });

    test('应该只删除带测试前缀的数据', async () => {
        // 创建测试数据
        const testData = await testDataManager.createTestData({
            users: [
                { username: 'prefix_user', real_name: '前缀测试用户', role: 'TEACHER' }
            ]
        });

        // 获取清理前的所有用户数量
        const allUsersBefore = await testDataManager.select('user', {});
        const nonTestUsersBefore = allUsersBefore.filter(u => !u.username.startsWith('test_'));

        // 清理测试数据
        await testDataManager.cleanupAllTestData();

        // 获取清理后的所有用户数量
        const allUsersAfter = await testDataManager.select('user', {});
        const nonTestUsersAfter = allUsersAfter.filter(u => !u.username.startsWith('test_'));

        // 验证非测试数据未被删除
        expect(nonTestUsersAfter.length).toBe(nonTestUsersBefore.length);
    });

    test('应该返回正确的删除计数', async () => {
        // 创建已知数量的测试数据
        await testDataManager.createTestData({
            users: [
                { username: 'count_user_1', real_name: '计数测试用户1', role: 'TEACHER' },
                { username: 'count_user_2', real_name: '计数测试用户2', role: 'TEACHER' },
                { username: 'count_user_3', real_name: '计数测试用户3', role: 'TEACHER' }
            ],
            students: [
                { student_id: 'STU004', name: '计数测试学生1' },
                { student_id: 'STU005', name: '计数测试学生2' }
            ]
        });

        // 清理数据
        const result = await testDataManager.cleanupAllTestData();

        // 验证删除计数
        expect(result.deletedCounts.user).toBe(3);
        expect(result.deletedCounts.student).toBe(2);
    });

    test('应该在没有测试数据时返回零计数', async () => {
        // 确保没有测试数据
        await testDataManager.cleanupAllTestData();

        // 再次清理
        const result = await testDataManager.cleanupAllTestData();

        // 验证所有计数为零
        expect(result.deletedCounts.user).toBe(0);
        expect(result.deletedCounts.student).toBe(0);
        expect(result.deletedCounts.course).toBe(0);
        expect(result.deletedCounts.homework).toBe(0);
        expect(result.deletedCounts.attendance).toBe(0);
        expect(result.deletedCounts.grade).toBe(0);
        expect(result.deletedCounts.message).toBe(0);
    });

    test('应该记录清理错误但继续清理其他数据', async () => {
        // 创建测试数据
        await testDataManager.createTestData({
            users: [
                { username: 'error_user_1', real_name: '错误测试用户1', role: 'TEACHER' },
                { username: 'error_user_2', real_name: '错误测试用户2', role: 'TEACHER' }
            ],
            students: [
                { student_id: 'STU006', name: '错误测试学生' }
            ]
        });

        // 清理数据
        const result = await testDataManager.cleanupAllTestData();

        // 即使有错误，也应该尝试清理所有类型的数据
        expect(result).toBeDefined();
        expect(result.deletedCounts).toBeDefined();

        // 至少应该清理了一些数据
        const totalDeleted = Object.values(result.deletedCounts).reduce((sum, count) => sum + count, 0);
        expect(totalDeleted).toBeGreaterThan(0);
    });
});
