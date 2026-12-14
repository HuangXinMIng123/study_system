/**
 * TestDataManager 清理和隔离属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing
 * Property 2: 测试数据自动清理
 * Property 3: 并发测试数据隔离
 * 
 * **Validates: Requirements 2.4, 2.5, 13.3**
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager, TestDataSpec } from '../helpers/test-data-manager';
import { configManager } from '../helpers/config-manager';

test.describe('TestDataManager - Cleanup and Isolation Property-Based Tests', () => {
    test.beforeAll(async () => {
        await configManager.loadConfig();
    });

    /**
     * Property 2: 测试数据自动清理
     * **Validates: Requirements 2.4**
     */
    test('Property 2: 应该自动清理所有测试数据', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    userCount: fc.integer({ min: 1, max: 5 }),
                    courseCount: fc.integer({ min: 1, max: 3 }),
                    studentCount: fc.integer({ min: 1, max: 5 })
                }),
                async (counts) => {
                    const testDataManager = new TestDataManager();
                    await testDataManager.initialize();

                    try {
                        const spec: TestDataSpec = {
                            users: Array.from({ length: counts.userCount }, (_, i) => ({
                                username: `cleanup_user_${i}_${Date.now()}`,
                                real_name: `清理测试用户${i}`,
                                role: 'TEACHER'
                            })),
                            courses: Array.from({ length: counts.courseCount }, (_, i) => ({
                                name: `cleanup_course_${i}_${Date.now()}`,
                                semester: '2024春季',
                                course_type: '必修'
                            })),
                            students: Array.from({ length: counts.studentCount }, (_, i) => ({
                                student_id: `CLEANUP${Date.now()}${i}`,
                                name: `清理测试学生${i}`
                            }))
                        };

                        const result = await testDataManager.createTestData(spec);

                        expect(result.users).toHaveLength(counts.userCount);
                        expect(result.courses).toHaveLength(counts.courseCount);
                        expect(result.students).toHaveLength(counts.studentCount);

                        const createdUserIds = result.users.map(u => u.id as number);
                        const createdCourseIds = result.courses.map(c => c.id as number);
                        const createdStudentIds = result.students.map(s => s.id as number);

                        for (const userId of createdUserIds) {
                            const user = await testDataManager.selectById('user', userId);
                            expect(user).not.toBeNull();
                        }

                        const cleanupResult = await testDataManager.cleanupAllTestData();

                        expect(cleanupResult.success).toBe(true);
                        expect(cleanupResult.errors).toHaveLength(0);
                        expect(cleanupResult.deletedCounts.user).toBe(counts.userCount);
                        expect(cleanupResult.deletedCounts.course).toBe(counts.courseCount);
                        expect(cleanupResult.deletedCounts.student).toBe(counts.studentCount);

                        for (const userId of createdUserIds) {
                            const user = await testDataManager.selectById('user', userId);
                            expect(user).toBeNull();
                        }

                        for (const courseId of createdCourseIds) {
                            const course = await testDataManager.selectById('course', courseId);
                            expect(course).toBeNull();
                        }

                        for (const studentId of createdStudentIds) {
                            const student = await testDataManager.selectById('student', studentId);
                            expect(student).toBeNull();
                        }
                    } finally {
                        await testDataManager.close();
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    /**
     * Property 2: 测试数据自动清理 - 关联数据清理
     * **Validates: Requirements 2.4**
     */
    test('Property 2: 应该正确清理具有外键关系的测试数据', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    homeworkCount: fc.integer({ min: 1, max: 3 }),
                    attendanceCount: fc.integer({ min: 1, max: 3 }),
                    gradeCount: fc.integer({ min: 1, max: 3 })
                }),
                async (counts) => {
                    const testDataManager = new TestDataManager();
                    await testDataManager.initialize();

                    try {
                        const spec: TestDataSpec = {
                            users: [{
                                username: `teacher_${Date.now()}`,
                                real_name: '测试教师',
                                role: 'TEACHER'
                            }],
                            students: [{
                                student_id: `STU${Date.now()}`,
                                name: '测试学生'
                            }],
                            courses: [{
                                name: `course_${Date.now()}`,
                                semester: '2024春季',
                                course_type: '必修'
                            }],
                            homework: Array.from({ length: counts.homeworkCount }, (_, i) => ({
                                title: `homework_${i}_${Date.now()}`,
                                total_score: 100
                            })),
                            attendance: Array.from({ length: counts.attendanceCount }, (_, i) => ({
                                status: 'present' as const,
                                date: new Date()
                            })),
                            grades: Array.from({ length: counts.gradeCount }, (_, i) => ({
                                grade_type: 'homework' as const,
                                score: 85,
                                max_score: 100,
                                weight: 1.0
                            }))
                        };

                        const result = await testDataManager.createTestData(spec);

                        expect(result.users).toHaveLength(1);
                        expect(result.students).toHaveLength(1);
                        expect(result.courses).toHaveLength(1);
                        expect(result.homework).toHaveLength(counts.homeworkCount);
                        expect(result.attendance).toHaveLength(counts.attendanceCount);
                        expect(result.grades).toHaveLength(counts.gradeCount);

                        const homeworkIds = result.homework.map(h => h.id as number);
                        const attendanceIds = result.attendance.map(a => a.id as number);
                        const gradeIds = result.grades.map(g => g.id as number);

                        const cleanupResult = await testDataManager.cleanupAllTestData();

                        expect(cleanupResult.success).toBe(true);
                        expect(cleanupResult.errors).toHaveLength(0);
                        expect(cleanupResult.deletedCounts.homework).toBe(counts.homeworkCount);
                        expect(cleanupResult.deletedCounts.attendance).toBe(counts.attendanceCount);
                        expect(cleanupResult.deletedCounts.grade).toBe(counts.gradeCount);
                        expect(cleanupResult.deletedCounts.course).toBe(1);
                        expect(cleanupResult.deletedCounts.student).toBe(1);
                        expect(cleanupResult.deletedCounts.user).toBe(1);

                        for (const homeworkId of homeworkIds) {
                            const homework = await testDataManager.selectById('homework', homeworkId);
                            expect(homework).toBeNull();
                        }

                        for (const attendanceId of attendanceIds) {
                            const attendance = await testDataManager.selectById('attendance', attendanceId);
                            expect(attendance).toBeNull();
                        }

                        for (const gradeId of gradeIds) {
                            const grade = await testDataManager.selectById('grade', gradeId);
                            expect(grade).toBeNull();
                        }
                    } finally {
                        await testDataManager.close();
                    }
                }
            ),
            { numRuns: 10 }
        );
    });

    /**
     * Property 3: 并发测试数据隔离
     * **Validates: Requirements 2.5, 13.3**
     */
    test('Property 3: 并发测试应该有独立的数据隔离', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    test1UserCount: fc.integer({ min: 1, max: 3 }),
                    test2UserCount: fc.integer({ min: 1, max: 3 }),
                    test1CourseCount: fc.integer({ min: 1, max: 2 }),
                    test2CourseCount: fc.integer({ min: 1, max: 2 })
                }),
                async (counts) => {
                    const testDataManager1 = new TestDataManager();
                    const testDataManager2 = new TestDataManager();

                    await testDataManager1.initialize();
                    await testDataManager2.initialize();

                    try {
                        const testId1 = testDataManager1.getTestId();
                        const testId2 = testDataManager2.getTestId();
                        expect(testId1).not.toBe(testId2);

                        const spec1: TestDataSpec = {
                            users: Array.from({ length: counts.test1UserCount }, (_, i) => ({
                                username: `test1_user_${i}`,
                                real_name: `测试1用户${i}`,
                                role: 'TEACHER'
                            })),
                            courses: Array.from({ length: counts.test1CourseCount }, (_, i) => ({
                                name: `test1_course_${i}`,
                                semester: '2024春季',
                                course_type: '必修'
                            }))
                        };

                        const spec2: TestDataSpec = {
                            users: Array.from({ length: counts.test2UserCount }, (_, i) => ({
                                username: `test2_user_${i}`,
                                real_name: `测试2用户${i}`,
                                role: 'STUDENT'
                            })),
                            courses: Array.from({ length: counts.test2CourseCount }, (_, i) => ({
                                name: `test2_course_${i}`,
                                semester: '2024秋季',
                                course_type: '选修'
                            }))
                        };

                        const result1 = await testDataManager1.createTestData(spec1);
                        const result2 = await testDataManager2.createTestData(spec2);

                        expect(result1.users).toHaveLength(counts.test1UserCount);
                        expect(result1.courses).toHaveLength(counts.test1CourseCount);
                        expect(result2.users).toHaveLength(counts.test2UserCount);
                        expect(result2.courses).toHaveLength(counts.test2CourseCount);

                        for (const user1 of result1.users) {
                            expect(user1.username).toContain(testId1);
                            expect(user1.username).not.toContain(testId2);
                        }

                        for (const user2 of result2.users) {
                            expect(user2.username).toContain(testId2);
                            expect(user2.username).not.toContain(testId1);
                        }

                        const test1UserIds = result1.users.map(u => u.id as number);
                        const test1CourseIds = result1.courses.map(c => c.id as number);
                        const test2UserIds = result2.users.map(u => u.id as number);
                        const test2CourseIds = result2.courses.map(c => c.id as number);

                        const cleanup1 = await testDataManager1.cleanupAllTestData();

                        expect(cleanup1.success).toBe(true);
                        expect(cleanup1.deletedCounts.user).toBe(counts.test1UserCount);
                        expect(cleanup1.deletedCounts.course).toBe(counts.test1CourseCount);

                        for (const userId of test1UserIds) {
                            const user = await testDataManager1.selectById('user', userId);
                            expect(user).toBeNull();
                        }

                        for (const userId of test2UserIds) {
                            const user = await testDataManager2.selectById('user', userId);
                            expect(user).not.toBeNull();
                            expect(user.username).toContain(testId2);
                        }

                        for (const courseId of test2CourseIds) {
                            const course = await testDataManager2.selectById('course', courseId);
                            expect(course).not.toBeNull();
                            expect(course.name).toContain(testId2);
                        }

                        const cleanup2 = await testDataManager2.cleanupAllTestData();

                        expect(cleanup2.success).toBe(true);
                        expect(cleanup2.deletedCounts.user).toBe(counts.test2UserCount);
                        expect(cleanup2.deletedCounts.course).toBe(counts.test2CourseCount);

                        for (const userId of test2UserIds) {
                            const user = await testDataManager2.selectById('user', userId);
                            expect(user).toBeNull();
                        }
                    } finally {
                        await testDataManager1.close();
                        await testDataManager2.close();
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    /**
     * Property 3: 并发测试数据隔离 - 多个并发测试
     * **Validates: Requirements 2.5, 13.3**
     */
    test('Property 3: 多个并发测试应该完全隔离', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 5 }),
                async (concurrentTestCount) => {
                    const managers: TestDataManager[] = [];
                    const testIds: string[] = [];
                    const createdData: Array<{ userIds: number[]; courseIds: number[] }> = [];

                    try {
                        for (let i = 0; i < concurrentTestCount; i++) {
                            const manager = new TestDataManager();
                            await manager.initialize();
                            managers.push(manager);
                            testIds.push(manager.getTestId());
                        }

                        const uniqueTestIds = new Set(testIds);
                        expect(uniqueTestIds.size).toBe(concurrentTestCount);

                        for (let i = 0; i < concurrentTestCount; i++) {
                            const spec: TestDataSpec = {
                                users: [{
                                    username: `concurrent_user_${i}`,
                                    real_name: `并发测试用户${i}`,
                                    role: 'TEACHER'
                                }],
                                courses: [{
                                    name: `concurrent_course_${i}`,
                                    semester: '2024春季',
                                    course_type: '必修'
                                }]
                            };

                            const result = await managers[i].createTestData(spec);
                            createdData.push({
                                userIds: result.users.map(u => u.id as number),
                                courseIds: result.courses.map(c => c.id as number)
                            });

                            expect(result.users[0].username).toContain(testIds[i]);
                            expect(result.courses[0].name).toContain(testIds[i]);
                        }

                        const cleanupIndex = Math.floor(Math.random() * concurrentTestCount);
                        const cleanupResult = await managers[cleanupIndex].cleanupAllTestData();

                        expect(cleanupResult.success).toBe(true);
                        expect(cleanupResult.deletedCounts.user).toBe(1);
                        expect(cleanupResult.deletedCounts.course).toBe(1);

                        for (const userId of createdData[cleanupIndex].userIds) {
                            const user = await managers[cleanupIndex].selectById('user', userId);
                            expect(user).toBeNull();
                        }

                        for (let i = 0; i < concurrentTestCount; i++) {
                            if (i !== cleanupIndex) {
                                for (const userId of createdData[i].userIds) {
                                    const user = await managers[i].selectById('user', userId);
                                    expect(user).not.toBeNull();
                                    expect(user.username).toContain(testIds[i]);
                                }

                                for (const courseId of createdData[i].courseIds) {
                                    const course = await managers[i].selectById('course', courseId);
                                    expect(course).not.toBeNull();
                                    expect(course.name).toContain(testIds[i]);
                                }
                            }
                        }

                        for (let i = 0; i < concurrentTestCount; i++) {
                            if (i !== cleanupIndex) {
                                await managers[i].cleanupAllTestData();
                            }
                        }
                    } finally {
                        for (const manager of managers) {
                            await manager.close();
                        }
                    }
                }
            ),
            { numRuns: 10 }
        );
    });
});
