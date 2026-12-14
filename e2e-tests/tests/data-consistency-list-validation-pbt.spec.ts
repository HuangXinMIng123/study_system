/**
 * 数据一致性验证器 - 列表验证属性测试
 * 
 * Feature: real-data-e2e-testing
 * Property 6: 列表完整性
 * 验证：需求 6.5, 7.5
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager, DataConsistencyValidator } from '../helpers';
import { configManager } from '../helpers/config-manager';

test.describe('Property 6: 列表完整性', () => {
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

    test('Property 6.1: 课程列表完整性 - UI 显示的课程列表应该包含数据库中所有符合条件的课程记录', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 10 }),
                fc.constantFrom('2024春季', '2024秋季', '2025春季'),
                async (courseCount, semester) => {
                    const createdCourseIds: number[] = [];

                    try {
                        // 创建多个测试课程
                        for (let i = 0; i < courseCount; i++) {
                            const courseId = await testDataManager.insert('course', {
                                name: `test_list_course_${i}_${Date.now()}`,
                                course_code: `TEST${String(i).padStart(3, '0')}`,
                                teacher_id: 1,
                                semester: semester,
                                course_type: '必修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            });
                            createdCourseIds.push(courseId);
                        }

                        // 从数据库查询课程（使用过滤条件）
                        const dbCourses = await testDataManager.getTestData('course', { semester });

                        // 模拟 UI 列表（应该包含所有数据库中的课程）
                        const uiCourses = dbCourses.map(course => ({
                            id: course.id,
                            name: course.name,
                            course_code: course.course_code,
                            semester: course.semester,
                            course_type: course.course_type,
                            credit: course.credit,
                            total_hours: course.total_hours,
                            status: course.status
                        }));

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证列表一致性
                        const result = await validator.validateList(uiCourses, 'course', { semester });

                        // 断言：列表应该一致
                        expect(result.isConsistent).toBe(true);
                        expect(result.missingInUI).toHaveLength(0);
                        expect(result.missingInDB).toHaveLength(0);
                        expect(result.matchedItems).toBe(result.totalItems);
                    } finally {
                        // 清理测试数据
                        for (const courseId of createdCourseIds) {
                            await testDataManager.delete('course', courseId);
                        }
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    test('Property 6.2: 学生列表完整性 - UI 显示的学生列表应该包含数据库中所有符合条件的学生记录', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 10 }),
                fc.constantFrom('2021', '2022', '2023', '2024'),
                async (studentCount, grade) => {
                    const createdStudentIds: number[] = [];

                    try {
                        // 创建多个测试学生
                        for (let i = 0; i < studentCount; i++) {
                            const studentId = await testDataManager.insert('student', {
                                student_id: `STU${Date.now()}${i}`,
                                name: `test_list_student_${i}`,
                                email: `student${i}@test.com`,
                                phone: `1390000${String(i).padStart(4, '0')}`,
                                class_name: '计算机1班',
                                major: '计算机科学与技术',
                                grade: grade
                            });
                            createdStudentIds.push(studentId);
                        }

                        // 从数据库查询学生（使用过滤条件）
                        const dbStudents = await testDataManager.getTestData('student', { grade });

                        // 模拟 UI 列表（应该包含所有数据库中的学生）
                        const uiStudents = dbStudents.map(student => ({
                            id: student.id,
                            student_id: student.student_id,
                            name: student.name,
                            email: student.email,
                            phone: student.phone,
                            class_name: student.class_name,
                            major: student.major,
                            grade: student.grade
                        }));

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证列表一致性
                        const result = await validator.validateList(uiStudents, 'student', { grade });

                        // 断言：列表应该一致
                        expect(result.isConsistent).toBe(true);
                        expect(result.missingInUI).toHaveLength(0);
                        expect(result.missingInDB).toHaveLength(0);
                        expect(result.matchedItems).toBe(result.totalItems);
                    } finally {
                        // 清理测试数据
                        for (const studentId of createdStudentIds) {
                            await testDataManager.delete('student', studentId);
                        }
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    test('Property 6.3: 列表缺失检测 - 当 UI 列表缺少数据库中的记录时，验证器应该检测到缺失', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 3, max: 8 }),
                fc.integer({ min: 1, max: 3 }),
                async (totalCount, missingCount) => {
                    const createdCourseIds: number[] = [];

                    try {
                        // 创建多个测试课程
                        for (let i = 0; i < totalCount; i++) {
                            const courseId = await testDataManager.insert('course', {
                                name: `test_missing_course_${i}_${Date.now()}`,
                                course_code: `MISS${String(i).padStart(3, '0')}`,
                                teacher_id: 1,
                                semester: '2024春季',
                                course_type: '必修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            });
                            createdCourseIds.push(courseId);
                        }

                        // 从数据库查询所有课程
                        const dbCourses = await testDataManager.getTestData('course', { semester: '2024春季' });

                        // 模拟 UI 列表（故意缺少一些记录）
                        const uiCourses = dbCourses
                            .slice(0, -missingCount)
                            .map(course => ({
                                id: course.id,
                                name: course.name,
                                course_code: course.course_code,
                                semester: course.semester,
                                course_type: course.course_type,
                                credit: course.credit,
                                total_hours: course.total_hours,
                                status: course.status
                            }));

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证列表一致性
                        const result = await validator.validateList(uiCourses, 'course', { semester: '2024春季' });

                        // 断言：应该检测到不一致
                        expect(result.isConsistent).toBe(false);
                        expect(result.missingInUI.length).toBeGreaterThanOrEqual(missingCount);
                    } finally {
                        // 清理测试数据
                        for (const courseId of createdCourseIds) {
                            await testDataManager.delete('course', courseId);
                        }
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    test('Property 6.4: 列表额外项检测 - 当 UI 列表包含数据库中不存在的记录时，验证器应该检测到额外项', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 6 }),
                fc.integer({ min: 1, max: 3 }),
                async (dbCount, extraCount) => {
                    const createdStudentIds: number[] = [];

                    try {
                        // 创建数据库中的学生
                        for (let i = 0; i < dbCount; i++) {
                            const studentId = await testDataManager.insert('student', {
                                student_id: `STU${Date.now()}${i}`,
                                name: `test_extra_student_${i}`,
                                email: `student${i}@test.com`,
                                phone: `1390000${String(i).padStart(4, '0')}`,
                                class_name: '计算机1班',
                                major: '计算机科学与技术',
                                grade: '2024'
                            });
                            createdStudentIds.push(studentId);
                        }

                        // 从数据库查询学生
                        const dbStudents = await testDataManager.getTestData('student', { grade: '2024' });

                        // 模拟 UI 列表（包含数据库中的学生 + 额外的虚假学生）
                        const uiStudents = [
                            ...dbStudents.map(student => ({
                                id: student.id,
                                student_id: student.student_id,
                                name: student.name,
                                email: student.email,
                                phone: student.phone,
                                class_name: student.class_name,
                                major: student.major,
                                grade: student.grade
                            })),
                            // 添加额外的虚假学生
                            ...Array.from({ length: extraCount }, (_, i) => ({
                                id: 999999 + i,
                                student_id: `FAKE${i}`,
                                name: `fake_student_${i}`,
                                email: `fake${i}@test.com`,
                                phone: `1399999${String(i).padStart(4, '0')}`,
                                class_name: '计算机1班',
                                major: '计算机科学与技术',
                                grade: '2024'
                            }))
                        ];

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证列表一致性
                        const result = await validator.validateList(uiStudents, 'student', { grade: '2024' });

                        // 断言：应该检测到不一致
                        expect(result.isConsistent).toBe(false);
                        expect(result.missingInDB.length).toBeGreaterThanOrEqual(extraCount);
                    } finally {
                        // 清理测试数据
                        for (const studentId of createdStudentIds) {
                            await testDataManager.delete('student', studentId);
                        }
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    test('Property 6.5: 空列表一致性 - 当数据库中没有符合条件的记录时，UI 列表也应该为空', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('9999春季', '9999秋季'),
                async (semester) => {
                    // 不创建任何课程，直接查询一个不存在的学期

                    // 从数据库查询课程（应该为空）
                    const dbCourses = await testDataManager.getTestData('course', { semester });

                    // 模拟 UI 列表（应该为空）
                    const uiCourses: any[] = [];

                    // 创建验证器
                    const validator = new DataConsistencyValidator(testDataManager, null as any);

                    // 验证列表一致性
                    const result = await validator.validateList(uiCourses, 'course', { semester });

                    // 断言：列表应该一致（都为空）
                    expect(result.isConsistent).toBe(true);
                    expect(result.totalItems).toBe(0);
                    expect(result.matchedItems).toBe(0);
                    expect(result.missingInUI).toHaveLength(0);
                    expect(result.missingInDB).toHaveLength(0);
                }
            ),
            { numRuns: 20 }
        );
    });
});
