/**
 * 快速课程代码唯一性 - 属性测试
 * 
 * Feature: quick-course-e2e-testing, Property 8: 课程代码全局唯一性
 * 
 * **Validates: Requirements 1.2, 8.1**
 * 
 * 使用 fast-check 进行基于属性的测试，验证对于任何创建的课程（包括并发创建），
 * 系统生成的课程代码应该是全局唯一的，不与数据库中任何现有课程代码重复。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../../helpers/test-data-manager';
import { DatabaseHelper } from '../../helpers/database';
import { LoginPage } from '../../pages/LoginPage';
import {
    CourseDataGenerator,
    QuickCourseTestHelper,
    QuickCourseTestDataExtensions
} from '../../helpers/quick-course';

test.describe('快速课程代码唯一性 - Property-Based Tests @pbt', () => {
    /**
     * Property 8: 课程代码全局唯一性 - 顺序创建
     * 
     * 对于任何数量的课程（2-20个），顺序创建后，所有课程代码都应该是唯一的，
     * 不与数据库中任何现有课程代码重复。
     */
    test('Property 8: 课程代码全局唯一性 - 顺序创建多个课程', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 20 }), // 生成 2-20 个课程
                async (courseCount) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);

                        // 创建测试教师
                        const teacherId = await dataExtensions.createTestTeacher();

                        // 创建多个课程并收集课程代码
                        const courseCodes: string[] = [];
                        const courseIds: number[] = [];

                        for (let i = 0; i < courseCount; i++) {
                            const courseCode = CourseDataGenerator.generateCourseCode();
                            const courseId = await dataExtensions.createTestCourse({
                                name: `唯一性测试课程${i + 1}`,
                                course_code: courseCode,
                                teacher_id: teacherId
                            });

                            courseCodes.push(courseCode);
                            courseIds.push(courseId);
                        }

                        // 验证：所有课程代码都是唯一的（使用 Set 检查）
                        const uniqueCodes = new Set(courseCodes);
                        expect(uniqueCodes.size).toBe(courseCount);

                        // 验证：每个课程代码在数据库中只出现一次
                        for (const courseCode of courseCodes) {
                            const courses = await db.query(
                                'SELECT * FROM course WHERE course_code = ?',
                                [courseCode]
                            );
                            expect(courses.rows.length).toBe(1);
                        }

                        // 验证：所有课程都能通过课程代码查询到
                        for (let i = 0; i < courseCount; i++) {
                            const course = await quickCourseHelper.getCourseByCode(courseCodes[i]);
                            expect(course).toBeTruthy();
                            expect(course!.id).toBe(courseIds[i]);
                        }

                        console.log(`✓ 课程代码唯一性验证通过（顺序创建） [count=${courseCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 8: 课程代码全局唯一性 - 不与现有课程代码重复
     * 
     * 对于任何新创建的课程，其课程代码不应该与数据库中已存在的课程代码重复。
     */
    test('Property 8: 新课程代码不与现有课程代码重复', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 10 }), // 先创建 2-10 个课程
                async (existingCount) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);

                        // 创建测试教师
                        const teacherId = await dataExtensions.createTestTeacher();

                        // 创建现有课程
                        const existingCodes: string[] = [];
                        for (let i = 0; i < existingCount; i++) {
                            const courseCode = CourseDataGenerator.generateCourseCode();
                            await dataExtensions.createTestCourse({
                                name: `现有课程${i + 1}`,
                                course_code: courseCode,
                                teacher_id: teacherId
                            });
                            existingCodes.push(courseCode);
                        }

                        // 创建新课程
                        const newCourseCode = CourseDataGenerator.generateCourseCode();
                        const newCourseId = await dataExtensions.createTestCourse({
                            name: '新课程',
                            course_code: newCourseCode,
                            teacher_id: teacherId
                        });

                        // 验证：新课程代码不在现有课程代码列表中
                        expect(existingCodes).not.toContain(newCourseCode);

                        // 验证：新课程代码在数据库中只出现一次
                        const courses = await db.query(
                            'SELECT * FROM course WHERE course_code = ?',
                            [newCourseCode]
                        );
                        expect(courses.rows.length).toBe(1);
                        expect(courses.rows[0].id).toBe(newCourseId);

                        console.log(`✓ 新课程代码不重复验证通过 [existing=${existingCount}, new=1]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 8: 课程代码全局唯一性 - 跨教师唯一
     * 
     * 对于不同教师创建的课程，课程代码也应该是全局唯一的，
     * 不会因为教师不同而产生重复的课程代码。
     */
    test('Property 8: 课程代码跨教师全局唯一', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    teacher1Courses: fc.integer({ min: 1, max: 5 }),
                    teacher2Courses: fc.integer({ min: 1, max: 5 })
                }),
                async (testData) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

                        // 创建两个测试教师
                        const teacher1Id = await dataExtensions.createTestTeacher();
                        const teacher2Id = await dataExtensions.createTestTeacher();

                        // 收集所有课程代码
                        const allCourseCodes: string[] = [];

                        // 教师1创建课程
                        for (let i = 0; i < testData.teacher1Courses; i++) {
                            const courseCode = CourseDataGenerator.generateCourseCode();
                            await dataExtensions.createTestCourse({
                                name: `教师1课程${i + 1}`,
                                course_code: courseCode,
                                teacher_id: teacher1Id
                            });
                            allCourseCodes.push(courseCode);
                        }

                        // 教师2创建课程
                        for (let i = 0; i < testData.teacher2Courses; i++) {
                            const courseCode = CourseDataGenerator.generateCourseCode();
                            await dataExtensions.createTestCourse({
                                name: `教师2课程${i + 1}`,
                                course_code: courseCode,
                                teacher_id: teacher2Id
                            });
                            allCourseCodes.push(courseCode);
                        }

                        // 验证：所有课程代码都是唯一的
                        const uniqueCodes = new Set(allCourseCodes);
                        const totalCourses = testData.teacher1Courses + testData.teacher2Courses;
                        expect(uniqueCodes.size).toBe(totalCourses);

                        // 验证：每个课程代码在数据库中只出现一次
                        for (const courseCode of allCourseCodes) {
                            const courses = await db.query(
                                'SELECT * FROM course WHERE course_code = ?',
                                [courseCode]
                            );
                            expect(courses.rows.length).toBe(1);
                        }

                        console.log(`✓ 跨教师课程代码唯一性验证通过 [teacher1=${testData.teacher1Courses}, teacher2=${testData.teacher2Courses}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacher1Id);
                        await dataExtensions.cleanupTeacher(teacher2Id);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 8: 课程代码全局唯一性 - 格式验证
     * 
     * 对于任何生成的课程代码，应该符合预期的格式（COURSE-{timestamp}-{random}），
     * 且每次生成的代码都应该不同。
     */
    test('Property 8: 课程代码格式正确且每次生成不同', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 5, max: 15 }), // 生成 5-15 个课程代码
                async (count) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

                        // 创建测试教师
                        const teacherId = await dataExtensions.createTestTeacher();

                        // 生成多个课程代码
                        const courseCodes: string[] = [];
                        const courseCodePattern = /^COURSE-\d+-\d+$/;

                        for (let i = 0; i < count; i++) {
                            const courseCode = CourseDataGenerator.generateCourseCode();

                            // 验证格式
                            expect(courseCode).toMatch(courseCodePattern);

                            courseCodes.push(courseCode);

                            // 创建课程
                            await dataExtensions.createTestCourse({
                                name: `格式测试课程${i + 1}`,
                                course_code: courseCode,
                                teacher_id: teacherId
                            });

                            // 短暂延迟以确保时间戳不同
                            await new Promise(resolve => setTimeout(resolve, 10));
                        }

                        // 验证：所有课程代码都不同
                        const uniqueCodes = new Set(courseCodes);
                        expect(uniqueCodes.size).toBe(count);

                        console.log(`✓ 课程代码格式和唯一性验证通过 [count=${count}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 8: 课程代码全局唯一性 - 大量课程场景
     * 
     * 即使创建大量课程，课程代码也应该保持唯一性。
     */
    test('Property 8: 大量课程场景下的代码唯一性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null), // 不需要随机数据
                async () => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

                        // 创建测试教师
                        const teacherId = await dataExtensions.createTestTeacher();

                        // 创建较多课程（20个）
                        const courseCount = 20;
                        const courseCodes: string[] = [];

                        for (let i = 0; i < courseCount; i++) {
                            const courseCode = CourseDataGenerator.generateCourseCode();
                            await dataExtensions.createTestCourse({
                                name: `大量测试课程${i + 1}`,
                                course_code: courseCode,
                                teacher_id: teacherId
                            });
                            courseCodes.push(courseCode);
                        }

                        // 验证：所有课程代码都是唯一的
                        const uniqueCodes = new Set(courseCodes);
                        expect(uniqueCodes.size).toBe(courseCount);

                        // 验证：数据库中的课程数量正确
                        const courses = await db.query(
                            'SELECT * FROM course WHERE teacher_id = ?',
                            [teacherId]
                        );
                        expect(courses.rows.length).toBe(courseCount);

                        // 验证：每个课程代码都能查询到对应的课程
                        for (const courseCode of courseCodes) {
                            const result = await db.query(
                                'SELECT * FROM course WHERE course_code = ?',
                                [courseCode]
                            );
                            expect(result.rows.length).toBe(1);
                        }

                        console.log(`✓ 大量课程场景唯一性验证通过 [count=${courseCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 8: 课程代码全局唯一性 - 并发创建场景
     * 
     * 对于任何数量的课程（2-10个），并发创建后，所有课程代码都应该是唯一的。
     * 这是对并发场景下课程代码唯一性的验证。
     */
    test('Property 8: 并发创建课程时课程代码全局唯一', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 10 }), // 生成 2-10 个课程
                async (courseCount) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

                        // 创建测试教师
                        const teacherId = await dataExtensions.createTestTeacher();

                        // 生成课程数据
                        const courseDataList = Array.from({ length: courseCount }, (_, i) => ({
                            name: `并发唯一性测试课程${i + 1}`,
                            course_code: CourseDataGenerator.generateCourseCode(),
                            teacher_id: teacherId
                        }));

                        // 并发创建所有课程
                        const createPromises = courseDataList.map(courseData =>
                            dataExtensions!.createTestCourse(courseData)
                        );
                        const courseIds = await Promise.all(createPromises);

                        // 验证：所有课程都被成功创建
                        expect(courseIds.length).toBe(courseCount);
                        courseIds.forEach(id => {
                            expect(id).toBeGreaterThan(0);
                        });

                        // 验证：所有课程代码都是唯一的
                        const courseCodes = courseDataList.map(c => c.course_code);
                        const uniqueCodes = new Set(courseCodes);
                        expect(uniqueCodes.size).toBe(courseCount);

                        // 验证：数据库中每个课程代码只出现一次
                        for (const courseCode of courseCodes) {
                            const courses = await db.query(
                                'SELECT * FROM course WHERE course_code = ?',
                                [courseCode]
                            );
                            expect(courses.rows.length).toBe(1);
                        }

                        // 验证：数据库中的课程数量正确
                        const allCourses = await db.query(
                            'SELECT * FROM course WHERE teacher_id = ?',
                            [teacherId]
                        );
                        expect(allCourses.rows.length).toBe(courseCount);

                        // 验证：数据库中所有课程代码都是唯一的
                        const dbCourseCodes = allCourses.rows.map((c: any) => c.course_code);
                        const dbUniqueCodes = new Set(dbCourseCodes);
                        expect(dbUniqueCodes.size).toBe(courseCount);

                        console.log(`✓ 并发创建课程代码唯一性验证通过 [count=${courseCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 8: 课程代码全局唯一性 - 高并发场景
     * 
     * 即使在高并发场景下（多个教师同时创建课程），课程代码也应该保持全局唯一性。
     */
    test('Property 8: 高并发场景下课程代码全局唯一', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    teacherCount: fc.integer({ min: 2, max: 3 }),
                    coursesPerTeacher: fc.integer({ min: 2, max: 4 })
                }),
                async (testData) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

                        // 创建多个测试教师
                        const teacherIds: number[] = [];
                        for (let i = 0; i < testData.teacherCount; i++) {
                            const teacherId = await dataExtensions.createTestTeacher();
                            teacherIds.push(teacherId);
                        }

                        // 准备所有课程创建操作
                        const allCreatePromises: Promise<number>[] = [];
                        const allCourseCodes: string[] = [];

                        for (const teacherId of teacherIds) {
                            for (let i = 0; i < testData.coursesPerTeacher; i++) {
                                const courseCode = CourseDataGenerator.generateCourseCode();
                                allCourseCodes.push(courseCode);

                                allCreatePromises.push(
                                    dataExtensions.createTestCourse({
                                        name: `高并发测试课程-T${teacherId}-C${i + 1}`,
                                        course_code: courseCode,
                                        teacher_id: teacherId
                                    })
                                );
                            }
                        }

                        // 并发执行所有创建操作
                        const courseIds = await Promise.all(allCreatePromises);

                        const totalCourses = testData.teacherCount * testData.coursesPerTeacher;

                        // 验证：所有课程都被成功创建
                        expect(courseIds.length).toBe(totalCourses);

                        // 验证：所有课程代码都是唯一的
                        const uniqueCodes = new Set(allCourseCodes);
                        expect(uniqueCodes.size).toBe(totalCourses);

                        // 验证：数据库中每个课程代码只出现一次
                        for (const courseCode of allCourseCodes) {
                            const courses = await db.query(
                                'SELECT * FROM course WHERE course_code = ?',
                                [courseCode]
                            );
                            expect(courses.rows.length).toBe(1);
                        }

                        // 验证：每个教师的课程数量正确
                        for (const teacherId of teacherIds) {
                            const teacherCourses = await db.query(
                                'SELECT * FROM course WHERE teacher_id = ?',
                                [teacherId]
                            );
                            expect(teacherCourses.rows.length).toBe(testData.coursesPerTeacher);
                        }

                        console.log(`✓ 高并发场景课程代码唯一性验证通过 [teachers=${testData.teacherCount}, coursesPerTeacher=${testData.coursesPerTeacher}, total=${totalCourses}]`);

                        // 清理
                        for (const teacherId of teacherIds) {
                            await dataExtensions.cleanupTeacher(teacherId);
                        }

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });
});
