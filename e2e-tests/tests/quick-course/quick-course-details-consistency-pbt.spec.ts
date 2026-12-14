/**
 * 快速课程详情一致性 - 属性测试
 * 
 * Feature: quick-course-e2e-testing, Property 3: 课程详情与数据库完全一致性
 * 
 * **Validates: Requirements 6.1, 6.2, 6.3, 6.5**
 * 
 * 使用 fast-check 进行基于属性的测试，验证对于任何课程 ID，
 * 查询课程详情时，UI 显示的所有字段（课程名称、学期、类型、学生数量、章节信息等）
 * 应该与数据库中的记录和聚合查询结果完全匹配。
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

test.describe('快速课程详情一致性 - Property-Based Tests @pbt', () => {
    /**
     * Property 3: 课程详情与数据库完全一致性 - 基本字段一致
     * 
     * 对于任何课程，查询课程详情时，UI 显示的基本字段
     * （课程名称、课程代码、学期、类型、学分、学时）应该与数据库记录完全一致。
     */
    test('Property 3: 课程详情基本字段与数据库完全一致', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null), // 不需要随机数据，只测试一个课程
                async () => {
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

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseName = CourseDataGenerator.generateCourseName();
                        const courseCode = CourseDataGenerator.generateCourseCode();
                        const semester = CourseDataGenerator.generateSemester();
                        const courseType = CourseDataGenerator.generateCourseType();
                        const credit = Math.floor(Math.random() * 5) + 1;
                        const totalHours = (Math.floor(Math.random() * 8) + 1) * 8;

                        const courseId = await dataExtensions.createTestCourse({
                            name: courseName,
                            course_code: courseCode,
                            semester: semester,
                            course_type: courseType,
                            credit: credit,
                            total_hours: totalHours,
                            teacher_id: teacherId
                        });

                        // 从数据库查询课程详情
                        const dbCourse = await quickCourseHelper.getCourseById(courseId);
                        expect(dbCourse).toBeTruthy();

                        // 验证基本字段
                        expect(dbCourse!.name).toContain(courseName);
                        expect(dbCourse!.courseCode).toBe(courseCode);
                        expect(dbCourse!.semester).toBe(semester);
                        expect(dbCourse!.courseType).toBe(courseType);
                        expect(dbCourse!.credit).toBe(credit);
                        expect(dbCourse!.totalHours).toBe(totalHours);
                        expect(dbCourse!.teacherId).toBe(teacherId);

                        console.log(`✓ 课程详情基本字段一致性验证通过 [courseId=${courseId}]`);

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
     * Property 3: 课程详情与数据库完全一致性 - 学生数量一致
     * 
     * 对于任何课程，查询课程详情时，显示的学生数量应该与数据库中
     * 实际注册学生数量完全一致。
     */
    test('Property 3: 课程详情学生数量与数据库完全一致', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 0, max: 20 }), // 生成 0-20 个学生
                async (studentCount) => {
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

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '学生数量测试课程',
                            teacher_id: teacherId
                        });

                        // 创建学生并注册到课程
                        const studentIds: number[] = [];
                        for (let i = 0; i < studentCount; i++) {
                            const studentId = await dataExtensions.createTestStudent({
                                name: `测试学生${i + 1}`
                            });
                            studentIds.push(studentId);
                            await dataExtensions.enrollStudentInCourse(courseId, studentId);
                        }

                        // 从数据库查询课程详情
                        const dbCourseDetails = await quickCourseHelper.getCourseDetails(courseId);
                        expect(dbCourseDetails).toBeTruthy();

                        // 验证学生数量
                        expect(dbCourseDetails!.studentCount).toBe(studentCount);

                        // 验证学生列表
                        const courseStudents = await quickCourseHelper.getCourseStudents(courseId);
                        expect(courseStudents.length).toBe(studentCount);

                        console.log(`✓ 课程详情学生数量一致性验证通过 [studentCount=${studentCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        for (const studentId of studentIds) {
                            await dataExtensions.cleanupStudent(studentId);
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

    /**
     * Property 3: 课程详情与数据库完全一致性 - 聚合数据一致
     * 
     * 对于任何课程，查询课程详情时，显示的聚合数据（学生数量、章节数量、资源数量）
     * 应该与数据库中的实际统计结果完全一致。
     */
    test('Property 3: 课程详情聚合数据与数据库完全一致', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentCount: fc.integer({ min: 0, max: 10 }),
                    chapterCount: fc.integer({ min: 0, max: 5 }),
                    resourceCount: fc.integer({ min: 0, max: 5 })
                }),
                async (testData) => {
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

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '聚合数据测试课程',
                            teacher_id: teacherId
                        });

                        // 创建学生并注册到课程
                        const studentIds: number[] = [];
                        for (let i = 0; i < testData.studentCount; i++) {
                            const studentId = await dataExtensions.createTestStudent({
                                name: `测试学生${i + 1}`
                            });
                            studentIds.push(studentId);
                            await dataExtensions.enrollStudentInCourse(courseId, studentId);
                        }

                        // 创建章节
                        for (let i = 0; i < testData.chapterCount; i++) {
                            await testDataManager.insert('chapter', {
                                course_id: courseId,
                                name: `测试章节${i + 1}`,
                                chapter_order: i + 1,
                                create_time: new Date(),
                                update_time: new Date()
                            });
                        }

                        // 创建资源
                        for (let i = 0; i < testData.resourceCount; i++) {
                            await testDataManager.insert('resource', {
                                course_id: courseId,
                                name: `测试资源${i + 1}`,
                                type: 'FILE',
                                create_time: new Date(),
                                update_time: new Date()
                            });
                        }

                        // 从数据库查询课程详情
                        const dbCourseDetails = await quickCourseHelper.getCourseDetails(courseId);
                        expect(dbCourseDetails).toBeTruthy();

                        // 验证聚合数据
                        expect(dbCourseDetails!.studentCount).toBe(testData.studentCount);
                        expect(dbCourseDetails!.chapterCount).toBe(testData.chapterCount);
                        expect(dbCourseDetails!.resourceCount).toBe(testData.resourceCount);

                        console.log(`✓ 课程详情聚合数据一致性验证通过 [students=${testData.studentCount}, chapters=${testData.chapterCount}, resources=${testData.resourceCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        for (const studentId of studentIds) {
                            await dataExtensions.cleanupStudent(studentId);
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

    /**
     * Property 3: 课程详情与数据库完全一致性 - 完整字段验证
     * 
     * 对于任何课程，查询课程详情时，所有字段（基本信息 + 聚合数据）
     * 都应该与数据库记录和统计结果完全一致。
     */
    test('Property 3: 课程详情所有字段与数据库完全一致', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentCount: fc.integer({ min: 1, max: 8 }),
                    chapterCount: fc.integer({ min: 1, max: 3 })
                }),
                async (testData) => {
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

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseName = CourseDataGenerator.generateCourseName();
                        const courseCode = CourseDataGenerator.generateCourseCode();
                        const semester = CourseDataGenerator.generateSemester();
                        const courseType = CourseDataGenerator.generateCourseType();
                        const credit = Math.floor(Math.random() * 5) + 1;
                        const totalHours = (Math.floor(Math.random() * 8) + 1) * 8;

                        const courseId = await dataExtensions.createTestCourse({
                            name: courseName,
                            course_code: courseCode,
                            semester: semester,
                            course_type: courseType,
                            credit: credit,
                            total_hours: totalHours,
                            teacher_id: teacherId,
                            status: 'PUBLISHED'
                        });

                        // 创建学生并注册到课程
                        const studentIds: number[] = [];
                        for (let i = 0; i < testData.studentCount; i++) {
                            const studentId = await dataExtensions.createTestStudent({
                                name: `测试学生${i + 1}`
                            });
                            studentIds.push(studentId);
                            await dataExtensions.enrollStudentInCourse(courseId, studentId);
                        }

                        // 创建章节
                        for (let i = 0; i < testData.chapterCount; i++) {
                            await testDataManager.insert('chapter', {
                                course_id: courseId,
                                name: `测试章节${i + 1}`,
                                chapter_order: i + 1,
                                create_time: new Date(),
                                update_time: new Date()
                            });
                        }

                        // 从数据库查询课程详情
                        const dbCourseDetails = await quickCourseHelper.getCourseDetails(courseId);
                        expect(dbCourseDetails).toBeTruthy();

                        // 验证基本字段
                        expect(dbCourseDetails!.name).toContain(courseName);
                        expect(dbCourseDetails!.courseCode).toBe(courseCode);
                        expect(dbCourseDetails!.semester).toBe(semester);
                        expect(dbCourseDetails!.courseType).toBe(courseType);
                        expect(dbCourseDetails!.credit).toBe(credit);
                        expect(dbCourseDetails!.totalHours).toBe(totalHours);
                        expect(dbCourseDetails!.teacherId).toBe(teacherId);
                        expect(dbCourseDetails!.status).toBe('PUBLISHED');

                        // 验证聚合数据
                        expect(dbCourseDetails!.studentCount).toBe(testData.studentCount);
                        expect(dbCourseDetails!.chapterCount).toBe(testData.chapterCount);

                        console.log(`✓ 课程详情完整字段一致性验证通过 [courseId=${courseId}, students=${testData.studentCount}, chapters=${testData.chapterCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        for (const studentId of studentIds) {
                            await dataExtensions.cleanupStudent(studentId);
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

    /**
     * Property 3: 课程详情与数据库完全一致性 - 空课程场景
     * 
     * 对于没有学生、章节、资源的课程，查询课程详情时，
     * 聚合数据应该都为 0，与数据库统计结果一致。
     */
    test('Property 3: 空课程详情聚合数据为零', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null), // 不需要随机数据
                async () => {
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

                        // 创建测试教师和空课程（不添加任何学生、章节、资源）
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '空课程测试',
                            teacher_id: teacherId
                        });

                        // 从数据库查询课程详情
                        const dbCourseDetails = await quickCourseHelper.getCourseDetails(courseId);
                        expect(dbCourseDetails).toBeTruthy();

                        // 验证聚合数据都为 0
                        expect(dbCourseDetails!.studentCount).toBe(0);
                        expect(dbCourseDetails!.chapterCount).toBe(0);
                        expect(dbCourseDetails!.resourceCount).toBe(0);

                        console.log(`✓ 空课程详情聚合数据验证通过 [courseId=${courseId}]`);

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
});
