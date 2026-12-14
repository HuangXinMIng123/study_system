/**
 * 数据一致性验证器属性测试
 * 
 * Feature: real-data-e2e-testing
 * Property 5: UI-数据库数据一致性
 * 验证：需求 6.4, 7.4, 8.4, 9.2, 11.2
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager, DataConsistencyValidator } from '../helpers';
import { configManager } from '../helpers/config-manager';

test.describe('Property 5: UI-数据库数据一致性', () => {
    let testDataManager: TestDataManager;

    test.beforeAll(async () => {
        // 初始化配置管理器
        await configManager.loadConfig();

        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterAll(async () => {
        // 关闭数据库连接
        if (testDataManager) {
            await testDataManager.close();
        }
    });

    test('Property 5.1: 用户数据一致性 - 对于任何用户记录，UI 显示的字段应该与数据库记录完全匹配', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 3, maxLength: 20 }),
                    real_name: fc.string({ minLength: 2, maxLength: 50 }),
                    role: fc.constantFrom('TEACHER', 'STUDENT', 'ADMIN'),
                    email: fc.emailAddress(),
                    phone: fc.string({ minLength: 11, maxLength: 11 }).map(s => '138' + s.substring(0, 8)),
                    status: fc.constantFrom('ACTIVE', 'INACTIVE')
                }),
                async (userData) => {
                    // 创建测试用户
                    const userId = await testDataManager.insert('user', {
                        ...userData,
                        password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH'
                    });

                    try {
                        // 从数据库查询用户
                        const dbUser = await testDataManager.selectById('user', userId);

                        // 模拟 UI 数据（应该与数据库数据匹配）
                        const uiUser = {
                            username: dbUser.username,
                            real_name: dbUser.real_name,
                            role: dbUser.role,
                            email: dbUser.email,
                            phone: dbUser.phone,
                            status: dbUser.status
                        };

                        // 创建验证器（不使用 Playwright，因为这是单元测试）
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证数据一致性
                        const result = await validator.validateRecord(uiUser, 'user', userId);

                        // 断言：数据应该一致
                        expect(result.isConsistent).toBe(true);
                        expect(result.differences).toHaveLength(0);
                    } finally {
                        // 清理测试数据
                        await testDataManager.delete('user', userId);
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    test('Property 5.2: 课程数据一致性 - 对于任何课程记录，UI 显示的字段应该与数据库记录完全匹配', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    name: fc.string({ minLength: 3, maxLength: 50 }),
                    course_code: fc.string({ minLength: 4, maxLength: 10 }),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季'),
                    course_type: fc.constantFrom('必修', '选修', '实验'),
                    credit: fc.integer({ min: 1, max: 8 }),
                    total_hours: fc.integer({ min: 16, max: 128 }),
                    status: fc.constantFrom('PUBLISHED', 'DRAFT', 'ARCHIVED')
                }),
                async (courseData) => {
                    // 创建测试课程
                    const courseId = await testDataManager.insert('course', {
                        ...courseData,
                        teacher_id: 1
                    });

                    try {
                        // 从数据库查询课程
                        const dbCourse = await testDataManager.selectById('course', courseId);

                        // 模拟 UI 数据（应该与数据库数据匹配）
                        const uiCourse = {
                            name: dbCourse.name,
                            course_code: dbCourse.course_code,
                            semester: dbCourse.semester,
                            course_type: dbCourse.course_type,
                            credit: dbCourse.credit,
                            total_hours: dbCourse.total_hours,
                            status: dbCourse.status
                        };

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证数据一致性
                        const result = await validator.validateRecord(uiCourse, 'course', courseId);

                        // 断言：数据应该一致
                        expect(result.isConsistent).toBe(true);
                        expect(result.differences).toHaveLength(0);
                    } finally {
                        // 清理测试数据
                        await testDataManager.delete('course', courseId);
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    test('Property 5.3: 学生数据一致性 - 对于任何学生记录，UI 显示的字段应该与数据库记录完全匹配', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    student_id: fc.string({ minLength: 6, maxLength: 10 }),
                    name: fc.string({ minLength: 2, maxLength: 50 }),
                    email: fc.emailAddress(),
                    phone: fc.string({ minLength: 11, maxLength: 11 }).map(s => '139' + s.substring(0, 8)),
                    class_name: fc.string({ minLength: 3, maxLength: 20 }),
                    major: fc.string({ minLength: 3, maxLength: 30 }),
                    grade: fc.constantFrom('2021', '2022', '2023', '2024')
                }),
                async (studentData) => {
                    // 创建测试学生
                    const studentId = await testDataManager.insert('student', studentData);

                    try {
                        // 从数据库查询学生
                        const dbStudent = await testDataManager.selectById('student', studentId);

                        // 模拟 UI 数据（应该与数据库数据匹配）
                        const uiStudent = {
                            student_id: dbStudent.student_id,
                            name: dbStudent.name,
                            email: dbStudent.email,
                            phone: dbStudent.phone,
                            class_name: dbStudent.class_name,
                            major: dbStudent.major,
                            grade: dbStudent.grade
                        };

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证数据一致性
                        const result = await validator.validateRecord(uiStudent, 'student', studentId);

                        // 断言：数据应该一致
                        expect(result.isConsistent).toBe(true);
                        expect(result.differences).toHaveLength(0);
                    } finally {
                        // 清理测试数据
                        await testDataManager.delete('student', studentId);
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    test('Property 5.4: 作业数据一致性 - 对于任何作业记录，UI 显示的字段应该与数据库记录完全匹配', async () => {
        // 首先创建一个测试课程
        const courseId = await testDataManager.insert('course', {
            name: 'test_consistency_course',
            course_code: 'TEST001',
            teacher_id: 1,
            semester: '2024春季',
            course_type: '必修',
            status: 'PUBLISHED'
        });

        try {
            await fc.assert(
                fc.asyncProperty(
                    fc.record({
                        title: fc.string({ minLength: 3, maxLength: 50 }),
                        description: fc.string({ minLength: 10, maxLength: 200 }),
                        total_score: fc.integer({ min: 50, max: 150 }),
                        status: fc.constantFrom('PUBLISHED', 'DRAFT', 'CLOSED')
                    }),
                    async (homeworkData) => {
                        // 创建测试作业
                        const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
                        const homeworkId = await testDataManager.insert('homework', {
                            ...homeworkData,
                            course_id: courseId,
                            deadline: deadline.toISOString().split('T')[0]
                        });

                        try {
                            // 从数据库查询作业
                            const dbHomework = await testDataManager.selectById('homework', homeworkId);

                            // 模拟 UI 数据（应该与数据库数据匹配）
                            const uiHomework = {
                                title: dbHomework.title,
                                description: dbHomework.description,
                                deadline: dbHomework.deadline,
                                total_score: dbHomework.total_score,
                                status: dbHomework.status
                            };

                            // 创建验证器
                            const validator = new DataConsistencyValidator(testDataManager, null as any);

                            // 验证数据一致性
                            const result = await validator.validateRecord(uiHomework, 'homework', homeworkId);

                            // 断言：数据应该一致
                            expect(result.isConsistent).toBe(true);
                            expect(result.differences).toHaveLength(0);
                        } finally {
                            // 清理测试数据
                            await testDataManager.delete('homework', homeworkId);
                        }
                    }
                ),
                { numRuns: 20 }
            );
        } finally {
            // 清理测试课程
            await testDataManager.delete('course', courseId);
        }
    });

    test('Property 5.5: 数据不一致检测 - 当 UI 数据与数据库数据不一致时，验证器应该检测到差异', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    name: fc.string({ minLength: 3, maxLength: 50 }),
                    course_code: fc.string({ minLength: 4, maxLength: 10 }),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季'),
                    course_type: fc.constantFrom('必修', '选修', '实验'),
                    credit: fc.integer({ min: 1, max: 8 })
                }),
                fc.record({
                    name: fc.string({ minLength: 3, maxLength: 50 }),
                    credit: fc.integer({ min: 1, max: 8 })
                }),
                async (courseData, differentData) => {
                    // 确保数据不同
                    if (courseData.name === differentData.name && courseData.credit === differentData.credit) {
                        return; // 跳过相同的数据
                    }

                    // 创建测试课程
                    const courseId = await testDataManager.insert('course', {
                        ...courseData,
                        teacher_id: 1,
                        total_hours: 48,
                        status: 'PUBLISHED'
                    });

                    try {
                        // 从数据库查询课程
                        const dbCourse = await testDataManager.selectById('course', courseId);

                        // 模拟 UI 数据（故意与数据库数据不一致）
                        const uiCourse = {
                            name: differentData.name,
                            course_code: dbCourse.course_code,
                            semester: dbCourse.semester,
                            course_type: dbCourse.course_type,
                            credit: differentData.credit,
                            total_hours: dbCourse.total_hours,
                            status: dbCourse.status
                        };

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证数据一致性
                        const result = await validator.validateRecord(uiCourse, 'course', courseId);

                        // 断言：应该检测到不一致
                        expect(result.isConsistent).toBe(false);
                        expect(result.differences.length).toBeGreaterThan(0);

                        // 验证差异字段
                        const diffFields = result.differences.map(d => d.field);
                        if (courseData.name !== differentData.name) {
                            expect(diffFields).toContain('name');
                        }
                        if (courseData.credit !== differentData.credit) {
                            expect(diffFields).toContain('credit');
                        }
                    } finally {
                        // 清理测试数据
                        await testDataManager.delete('course', courseId);
                    }
                }
            ),
            { numRuns: 20 }
        );
    });
});
