/**
 * 数据一致性验证器 - 聚合验证属性测试
 * 
 * Feature: real-data-e2e-testing
 * Property 7: 聚合统计一致性
 * 验证：需求 5.2, 9.3, 10.3
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager, DataConsistencyValidator } from '../helpers';
import { configManager } from '../helpers/config-manager';

test.describe('Property 7: 聚合统计一致性', () => {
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

    test('Property 7.1: 计数聚合一致性 - UI 显示的记录数应该等于数据库中的记录数', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 15 }),
                fc.constantFrom('2024春季', '2024秋季', '2025春季'),
                async (courseCount, semester) => {
                    const createdCourseIds: number[] = [];

                    try {
                        // 创建多个测试课程
                        for (let i = 0; i < courseCount; i++) {
                            const courseId = await testDataManager.insert('course', {
                                name: `test_count_course_${i}_${Date.now()}`,
                                course_code: `CNT${String(i).padStart(3, '0')}`,
                                teacher_id: 1,
                                semester: semester,
                                course_type: '必修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            });
                            createdCourseIds.push(courseId);
                        }

                        // 从数据库查询课程数量
                        const dbCourses = await testDataManager.getTestData('course', { semester });
                        const dbCount = dbCourses.length;

                        // 模拟 UI 统计数据
                        const uiStats = {
                            count: dbCount
                        };

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证聚合一致性
                        const result = await validator.validateAggregation(
                            uiStats,
                            'course',
                            'count',
                            undefined,
                            { semester }
                        );

                        // 断言：计数应该一致
                        expect(result.isConsistent).toBe(true);
                        expect(result.uiValue).toBe(result.calculatedValue);
                        expect(result.difference).toBe(0);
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

    test('Property 7.2: 求和聚合一致性 - UI 显示的总分应该等于数据库中所有分数的总和', async () => {
        // 首先创建一个测试课程和学生
        const courseId = await testDataManager.insert('course', {
            name: 'test_sum_course',
            course_code: 'SUM001',
            teacher_id: 1,
            semester: '2024春季',
            course_type: '必修',
            status: 'PUBLISHED'
        });

        const studentId = await testDataManager.insert('student', {
            student_id: `STU${Date.now()}`,
            name: 'test_sum_student',
            email: 'sum@test.com',
            phone: '13900000000',
            grade: '2024'
        });

        try {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(fc.integer({ min: 0, max: 100 }), { minLength: 1, maxLength: 10 }),
                    async (scores) => {
                        const createdGradeIds: number[] = [];

                        try {
                            // 创建多个成绩记录
                            for (const score of scores) {
                                const gradeId = await testDataManager.insert('grade', {
                                    course_id: courseId,
                                    student_id: studentId,
                                    grade_type: 'homework',
                                    score: score,
                                    max_score: 100,
                                    weight: 1.0
                                });
                                createdGradeIds.push(gradeId);
                            }

                            // 计算预期的总分
                            const expectedSum = scores.reduce((sum, score) => sum + score, 0);

                            // 模拟 UI 统计数据
                            const uiStats = {
                                sum: expectedSum
                            };

                            // 创建验证器
                            const validator = new DataConsistencyValidator(testDataManager, null as any);

                            // 验证聚合一致性
                            const result = await validator.validateAggregation(
                                uiStats,
                                'grade',
                                'sum',
                                'score',
                                { course_id: courseId, student_id: studentId }
                            );

                            // 断言：总和应该一致
                            expect(result.isConsistent).toBe(true);
                            expect(result.uiValue).toBe(result.calculatedValue);
                            expect(result.difference).toBeLessThan(0.01);
                        } finally {
                            // 清理测试数据
                            for (const gradeId of createdGradeIds) {
                                await testDataManager.delete('grade', gradeId);
                            }
                        }
                    }
                ),
                { numRuns: 20 }
            );
        } finally {
            // 清理测试课程和学生
            await testDataManager.delete('student', studentId);
            await testDataManager.delete('course', courseId);
        }
    });

    test('Property 7.3: 平均值聚合一致性 - UI 显示的平均分应该等于数据库中所有分数的平均值', async () => {
        // 首先创建一个测试课程和学生
        const courseId = await testDataManager.insert('course', {
            name: 'test_avg_course',
            course_code: 'AVG001',
            teacher_id: 1,
            semester: '2024春季',
            course_type: '必修',
            status: 'PUBLISHED'
        });

        const studentId = await testDataManager.insert('student', {
            student_id: `STU${Date.now()}`,
            name: 'test_avg_student',
            email: 'avg@test.com',
            phone: '13900000001',
            grade: '2024'
        });

        try {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(fc.integer({ min: 0, max: 100 }), { minLength: 1, maxLength: 10 }),
                    async (scores) => {
                        const createdGradeIds: number[] = [];

                        try {
                            // 创建多个成绩记录
                            for (const score of scores) {
                                const gradeId = await testDataManager.insert('grade', {
                                    course_id: courseId,
                                    student_id: studentId,
                                    grade_type: 'homework',
                                    score: score,
                                    max_score: 100,
                                    weight: 1.0
                                });
                                createdGradeIds.push(gradeId);
                            }

                            // 计算预期的平均分
                            const expectedAvg = scores.reduce((sum, score) => sum + score, 0) / scores.length;

                            // 模拟 UI 统计数据
                            const uiStats = {
                                average: expectedAvg
                            };

                            // 创建验证器
                            const validator = new DataConsistencyValidator(testDataManager, null as any);

                            // 验证聚合一致性
                            const result = await validator.validateAggregation(
                                uiStats,
                                'grade',
                                'average',
                                'score',
                                { course_id: courseId, student_id: studentId }
                            );

                            // 断言：平均值应该一致
                            expect(result.isConsistent).toBe(true);
                            expect(Math.abs(result.uiValue - result.calculatedValue)).toBeLessThan(0.01);
                        } finally {
                            // 清理测试数据
                            for (const gradeId of createdGradeIds) {
                                await testDataManager.delete('grade', gradeId);
                            }
                        }
                    }
                ),
                { numRuns: 20 }
            );
        } finally {
            // 清理测试课程和学生
            await testDataManager.delete('student', studentId);
            await testDataManager.delete('course', courseId);
        }
    });

    test('Property 7.4: 最小值聚合一致性 - UI 显示的最低分应该等于数据库中的最小分数', async () => {
        // 首先创建一个测试课程和学生
        const courseId = await testDataManager.insert('course', {
            name: 'test_min_course',
            course_code: 'MIN001',
            teacher_id: 1,
            semester: '2024春季',
            course_type: '必修',
            status: 'PUBLISHED'
        });

        const studentId = await testDataManager.insert('student', {
            student_id: `STU${Date.now()}`,
            name: 'test_min_student',
            email: 'min@test.com',
            phone: '13900000002',
            grade: '2024'
        });

        try {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(fc.integer({ min: 0, max: 100 }), { minLength: 1, maxLength: 10 }),
                    async (scores) => {
                        const createdGradeIds: number[] = [];

                        try {
                            // 创建多个成绩记录
                            for (const score of scores) {
                                const gradeId = await testDataManager.insert('grade', {
                                    course_id: courseId,
                                    student_id: studentId,
                                    grade_type: 'homework',
                                    score: score,
                                    max_score: 100,
                                    weight: 1.0
                                });
                                createdGradeIds.push(gradeId);
                            }

                            // 计算预期的最小值
                            const expectedMin = Math.min(...scores);

                            // 模拟 UI 统计数据
                            const uiStats = {
                                min: expectedMin
                            };

                            // 创建验证器
                            const validator = new DataConsistencyValidator(testDataManager, null as any);

                            // 验证聚合一致性
                            const result = await validator.validateAggregation(
                                uiStats,
                                'grade',
                                'min',
                                'score',
                                { course_id: courseId, student_id: studentId }
                            );

                            // 断言：最小值应该一致
                            expect(result.isConsistent).toBe(true);
                            expect(result.uiValue).toBe(result.calculatedValue);
                        } finally {
                            // 清理测试数据
                            for (const gradeId of createdGradeIds) {
                                await testDataManager.delete('grade', gradeId);
                            }
                        }
                    }
                ),
                { numRuns: 20 }
            );
        } finally {
            // 清理测试课程和学生
            await testDataManager.delete('student', studentId);
            await testDataManager.delete('course', courseId);
        }
    });

    test('Property 7.5: 最大值聚合一致性 - UI 显示的最高分应该等于数据库中的最大分数', async () => {
        // 首先创建一个测试课程和学生
        const courseId = await testDataManager.insert('course', {
            name: 'test_max_course',
            course_code: 'MAX001',
            teacher_id: 1,
            semester: '2024春季',
            course_type: '必修',
            status: 'PUBLISHED'
        });

        const studentId = await testDataManager.insert('student', {
            student_id: `STU${Date.now()}`,
            name: 'test_max_student',
            email: 'max@test.com',
            phone: '13900000003',
            grade: '2024'
        });

        try {
            await fc.assert(
                fc.asyncProperty(
                    fc.array(fc.integer({ min: 0, max: 100 }), { minLength: 1, maxLength: 10 }),
                    async (scores) => {
                        const createdGradeIds: number[] = [];

                        try {
                            // 创建多个成绩记录
                            for (const score of scores) {
                                const gradeId = await testDataManager.insert('grade', {
                                    course_id: courseId,
                                    student_id: studentId,
                                    grade_type: 'homework',
                                    score: score,
                                    max_score: 100,
                                    weight: 1.0
                                });
                                createdGradeIds.push(gradeId);
                            }

                            // 计算预期的最大值
                            const expectedMax = Math.max(...scores);

                            // 模拟 UI 统计数据
                            const uiStats = {
                                max: expectedMax
                            };

                            // 创建验证器
                            const validator = new DataConsistencyValidator(testDataManager, null as any);

                            // 验证聚合一致性
                            const result = await validator.validateAggregation(
                                uiStats,
                                'grade',
                                'max',
                                'score',
                                { course_id: courseId, student_id: studentId }
                            );

                            // 断言：最大值应该一致
                            expect(result.isConsistent).toBe(true);
                            expect(result.uiValue).toBe(result.calculatedValue);
                        } finally {
                            // 清理测试数据
                            for (const gradeId of createdGradeIds) {
                                await testDataManager.delete('grade', gradeId);
                            }
                        }
                    }
                ),
                { numRuns: 20 }
            );
        } finally {
            // 清理测试课程和学生
            await testDataManager.delete('student', studentId);
            await testDataManager.delete('course', courseId);
        }
    });

    test('Property 7.6: 聚合不一致检测 - 当 UI 统计值与数据库计算值不一致时，验证器应该检测到差异', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 5, max: 15 }),
                fc.integer({ min: 1, max: 5 }),
                async (actualCount, incorrectOffset) => {
                    const createdCourseIds: number[] = [];

                    try {
                        // 创建多个测试课程
                        for (let i = 0; i < actualCount; i++) {
                            const courseId = await testDataManager.insert('course', {
                                name: `test_inconsistent_course_${i}_${Date.now()}`,
                                course_code: `INC${String(i).padStart(3, '0')}`,
                                teacher_id: 1,
                                semester: '2024春季',
                                course_type: '必修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            });
                            createdCourseIds.push(courseId);
                        }

                        // 模拟 UI 统计数据（故意不正确）
                        const uiStats = {
                            count: actualCount + incorrectOffset
                        };

                        // 创建验证器
                        const validator = new DataConsistencyValidator(testDataManager, null as any);

                        // 验证聚合一致性
                        const result = await validator.validateAggregation(
                            uiStats,
                            'course',
                            'count',
                            undefined,
                            { semester: '2024春季' }
                        );

                        // 断言：应该检测到不一致
                        expect(result.isConsistent).toBe(false);
                        expect(result.difference).toBeGreaterThan(0);
                        expect(Math.abs(result.uiValue - result.calculatedValue)).toBe(incorrectOffset);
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
});
