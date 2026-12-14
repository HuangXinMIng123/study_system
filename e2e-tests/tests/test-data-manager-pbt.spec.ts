/**
 * TestDataManager 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing
 * Property 1: 测试数据自动创建
 * 
 * **Validates: Requirements 2.1, 2.2, 2.3**
 * 
 * 验证测试数据管理器能够自动创建所需的测试数据，
 * 当数据不存在时在数据库中创建必要的实体及其关联关系。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager, UserData, CourseData, StudentData } from '../helpers/test-data-manager';
import { configManager } from '../helpers/config-manager';

test.describe('TestDataManager - Property-Based Tests', () => {
    let testDataManager: TestDataManager;
    const createdIds: { table: string; id: number }[] = [];

    test.beforeAll(async () => {
        await configManager.loadConfig();
    });

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterEach(async () => {
        // 清理所有创建的测试数据
        for (const { table, id } of createdIds.reverse()) {
            try {
                await testDataManager.delete(table, id);
            } catch (error) {
                console.warn(`清理失败: ${table}#${id}`, error);
            }
        }
        createdIds.length = 0;
        await testDataManager.close();
    });

    /**
     * Property 1: 测试数据自动创建 - 用户数据
     * 
     * 对于任何有效的用户数据规格，TestDataManager 应该能够：
     * 1. 在数据库中创建用户记录
     * 2. 自动添加测试数据前缀
     * 3. 返回有效的用户 ID
     * 4. 创建的数据可以从数据库中查询到
     */
    test('Property 1: 应该自动创建用户测试数据', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
                    real_name: fc.string({ minLength: 2, maxLength: 50 }),
                    role: fc.constantFrom('TEACHER', 'STUDENT', 'ADMIN'),
                    email: fc.emailAddress(),
                    phone: fc.string({ minLength: 11, maxLength: 11 }).filter(s => /^1[3-9]\d{9}$/.test(s))
                }),
                async (userData) => {
                    // 创建用户数据
                    const userId = await testDataManager.insert('user', {
                        username: userData.username,
                        password: '$2a$10$test',
                        real_name: userData.real_name,
                        role: userData.role,
                        email: userData.email,
                        phone: userData.phone,
                        status: 'ACTIVE'
                    });

                    createdIds.push({ table: 'user', id: userId });

                    // 验证：返回有效的 ID
                    expect(userId).toBeGreaterThan(0);

                    // 验证：数据已创建并可查询
                    const dbUser = await testDataManager.selectById('user', userId);
                    expect(dbUser).not.toBeNull();
                    expect(dbUser.id).toBe(userId);

                    // 验证：自动添加了测试前缀
                    expect(dbUser.username).toMatch(/^test_/);
                    expect(dbUser.username).toContain(userData.username);

                    // 验证：其他字段正确保存
                    expect(dbUser.real_name).toBe(userData.real_name);
                    expect(dbUser.role).toBe(userData.role);
                    expect(dbUser.email).toBe(userData.email);
                    expect(dbUser.phone).toBe(userData.phone);
                }
            ),
            { numRuns: 20 }
        );
    });

    /**
     * Property 1: 测试数据自动创建 - 课程数据
     * 
     * 对于任何有效的课程数据规格，TestDataManager 应该能够：
     * 1. 在数据库中创建课程记录
     * 2. 自动添加测试数据前缀到课程名称
     * 3. 正确处理外键关系（teacher_id）
     * 4. 创建的数据可以从数据库中查询到
     */
    test('Property 1: 应该自动创建课程测试数据', async () => {
        // 先创建一个教师用户作为外键
        const teacherId = await testDataManager.insert('user', {
            username: 'pbt_teacher',
            password: '$2a$10$test',
            real_name: 'PBT Teacher',
            role: 'TEACHER',
            status: 'ACTIVE'
        });
        createdIds.push({ table: 'user', id: teacherId });

        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    name: fc.string({ minLength: 2, maxLength: 50 }),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季', '2025秋季'),
                    course_type: fc.constantFrom('必修', '选修', '实验'),
                    credit: fc.integer({ min: 1, max: 8 }),
                    total_hours: fc.integer({ min: 16, max: 128 })
                }),
                async (courseData) => {
                    // 创建课程数据
                    const courseId = await testDataManager.insert('course', {
                        name: courseData.name,
                        course_code: `TEST${Date.now()}`,
                        teacher_id: teacherId,
                        semester: courseData.semester,
                        course_type: courseData.course_type,
                        credit: courseData.credit,
                        total_hours: courseData.total_hours,
                        status: 'PUBLISHED'
                    });

                    createdIds.push({ table: 'course', id: courseId });

                    // 验证：返回有效的 ID
                    expect(courseId).toBeGreaterThan(0);

                    // 验证：数据已创建并可查询
                    const dbCourse = await testDataManager.selectById('course', courseId);
                    expect(dbCourse).not.toBeNull();
                    expect(dbCourse.id).toBe(courseId);

                    // 验证：自动添加了测试前缀
                    expect(dbCourse.name).toMatch(/^test_/);
                    expect(dbCourse.name).toContain(courseData.name);

                    // 验证：外键关系正确
                    expect(dbCourse.teacher_id).toBe(teacherId);

                    // 验证：其他字段正确保存
                    expect(dbCourse.semester).toBe(courseData.semester);
                    expect(dbCourse.course_type).toBe(courseData.course_type);
                    expect(dbCourse.credit).toBe(courseData.credit);
                    expect(dbCourse.total_hours).toBe(courseData.total_hours);
                }
            ),
            { numRuns: 20 }
        );
    });

    /**
     * Property 1: 测试数据自动创建 - 学生数据
     * 
     * 对于任何有效的学生数据规格，TestDataManager 应该能够：
     * 1. 在数据库中创建学生记录
     * 2. 自动添加测试数据前缀到学号
     * 3. 正确保存所有字段
     * 4. 创建的数据可以从数据库中查询到
     */
    test('Property 1: 应该自动创建学生测试数据', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    student_id: fc.string({ minLength: 6, maxLength: 10 }).filter(s => /^[A-Z0-9]+$/.test(s)),
                    name: fc.string({ minLength: 2, maxLength: 50 }),
                    email: fc.emailAddress(),
                    class_name: fc.string({ minLength: 2, maxLength: 30 }),
                    major: fc.string({ minLength: 2, maxLength: 50 }),
                    grade: fc.constantFrom('2021', '2022', '2023', '2024', '2025')
                }),
                async (studentData) => {
                    // 创建学生数据
                    const studentId = await testDataManager.insert('student', {
                        student_id: studentData.student_id,
                        name: studentData.name,
                        email: studentData.email,
                        class_name: studentData.class_name,
                        major: studentData.major,
                        grade: studentData.grade
                    });

                    createdIds.push({ table: 'student', id: studentId });

                    // 验证：返回有效的 ID
                    expect(studentId).toBeGreaterThan(0);

                    // 验证：数据已创建并可查询
                    const dbStudent = await testDataManager.selectById('student', studentId);
                    expect(dbStudent).not.toBeNull();
                    expect(dbStudent.id).toBe(studentId);

                    // 验证：自动添加了测试前缀
                    expect(dbStudent.student_id).toMatch(/^test_/);
                    expect(dbStudent.student_id).toContain(studentData.student_id);

                    // 验证：其他字段正确保存
                    expect(dbStudent.name).toBe(studentData.name);
                    expect(dbStudent.email).toBe(studentData.email);
                    expect(dbStudent.class_name).toBe(studentData.class_name);
                    expect(dbStudent.major).toBe(studentData.major);
                    expect(dbStudent.grade).toBe(studentData.grade);
                }
            ),
            { numRuns: 20 }
        );
    });

    /**
     * Property 1: 测试数据自动创建 - 批量创建
     * 
     * 对于任何有效的批量数据规格，TestDataManager 应该能够：
     * 1. 批量创建多条记录
     * 2. 所有记录都成功创建
     * 3. 返回的 ID 数量与输入数据数量一致
     * 4. 所有创建的数据都可以从数据库中查询到
     */
    test('Property 1: 应该批量自动创建测试数据', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.array(
                    fc.record({
                        username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
                        real_name: fc.string({ minLength: 2, maxLength: 50 }),
                        role: fc.constantFrom('TEACHER', 'STUDENT', 'ADMIN')
                    }),
                    { minLength: 1, maxLength: 10 }
                ),
                async (usersData) => {
                    // 批量创建用户数据
                    const userIds = await testDataManager.batchInsert(
                        'user',
                        usersData.map(u => ({
                            username: u.username,
                            password: '$2a$10$test',
                            real_name: u.real_name,
                            role: u.role,
                            status: 'ACTIVE'
                        }))
                    );

                    userIds.forEach(id => createdIds.push({ table: 'user', id }));

                    // 验证：返回的 ID 数量正确
                    expect(userIds).toHaveLength(usersData.length);

                    // 验证：所有 ID 都有效
                    expect(userIds.every(id => id > 0)).toBe(true);

                    // 验证：所有数据都已创建并可查询
                    for (let i = 0; i < userIds.length; i++) {
                        const dbUser = await testDataManager.selectById('user', userIds[i]);
                        expect(dbUser).not.toBeNull();
                        expect(dbUser.id).toBe(userIds[i]);
                        expect(dbUser.username).toMatch(/^test_/);
                        expect(dbUser.real_name).toBe(usersData[i].real_name);
                        expect(dbUser.role).toBe(usersData[i].role);
                    }
                }
            ),
            { numRuns: 20 }
        );
    });

    /**
     * Property 1: 测试数据自动创建 - 关联数据创建
     * 
     * 验证能够创建具有外键关系的关联数据：
     * 1. 创建教师用户
     * 2. 创建课程（关联到教师）
     * 3. 创建学生
     * 4. 创建作业（关联到课程）
     * 5. 所有关联关系正确维护
     */
    test('Property 1: 应该自动创建具有关联关系的测试数据', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    teacherName: fc.string({ minLength: 2, maxLength: 20 }),
                    courseName: fc.string({ minLength: 2, maxLength: 30 }),
                    homeworkTitle: fc.string({ minLength: 2, maxLength: 50 }),
                    totalScore: fc.integer({ min: 50, max: 150 })
                }),
                async (testData) => {
                    // 1. 创建教师
                    const teacherId = await testDataManager.insert('user', {
                        username: `teacher_${Date.now()}`,
                        password: '$2a$10$test',
                        real_name: testData.teacherName,
                        role: 'TEACHER',
                        status: 'ACTIVE'
                    });
                    createdIds.push({ table: 'user', id: teacherId });

                    // 2. 创建课程（关联到教师）
                    const courseId = await testDataManager.insert('course', {
                        name: testData.courseName,
                        course_code: `TEST${Date.now()}`,
                        teacher_id: teacherId,
                        semester: '2024春季',
                        course_type: '必修',
                        credit: 3,
                        total_hours: 48,
                        status: 'PUBLISHED'
                    });
                    createdIds.push({ table: 'course', id: courseId });

                    // 3. 创建作业（关联到课程）
                    const homeworkId = await testDataManager.insert('homework', {
                        course_id: courseId,
                        title: testData.homeworkTitle,
                        description: '测试作业描述',
                        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                        total_score: testData.totalScore,
                        status: 'PUBLISHED'
                    });
                    createdIds.push({ table: 'homework', id: homeworkId });

                    // 验证：所有数据都已创建
                    const dbTeacher = await testDataManager.selectById('user', teacherId);
                    const dbCourse = await testDataManager.selectById('course', courseId);
                    const dbHomework = await testDataManager.selectById('homework', homeworkId);

                    expect(dbTeacher).not.toBeNull();
                    expect(dbCourse).not.toBeNull();
                    expect(dbHomework).not.toBeNull();

                    // 验证：关联关系正确
                    expect(dbCourse.teacher_id).toBe(teacherId);
                    expect(dbHomework.course_id).toBe(courseId);

                    // 验证：数据内容正确
                    expect(dbTeacher.real_name).toBe(testData.teacherName);
                    expect(dbCourse.name).toContain(testData.courseName);
                    expect(dbHomework.title).toBe(testData.homeworkTitle);
                    expect(dbHomework.total_score).toBe(testData.totalScore);
                }
            ),
            { numRuns: 20 }
        );
    });

    /**
     * Property 1: 测试数据自动创建 - createTestData 方法完整测试
     * 
     * 验证 createTestData 方法能够：
     * 1. 根据规格创建所有类型的实体
     * 2. 正确处理实体间的外键关系
     * 3. 返回包含所有创建数据的结果对象
     * 4. 所有创建的数据都可以从数据库查询到
     */
    test('Property 1: createTestData 应该创建所有实体类型并维护外键关系', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    userCount: fc.integer({ min: 1, max: 3 }),
                    studentCount: fc.integer({ min: 1, max: 3 }),
                    courseCount: fc.integer({ min: 1, max: 2 }),
                    homeworkCount: fc.integer({ min: 0, max: 2 }),
                    attendanceCount: fc.integer({ min: 0, max: 2 }),
                    gradeCount: fc.integer({ min: 0, max: 2 }),
                    messageCount: fc.integer({ min: 0, max: 2 })
                }),
                async (counts) => {
                    // 准备测试数据规格
                    const spec = {
                        users: Array.from({ length: counts.userCount }, (_, i) => ({
                            username: `user_${Date.now()}_${i}`,
                            real_name: `测试用户${i}`,
                            role: i === 0 ? 'TEACHER' : 'STUDENT'
                        })),
                        students: Array.from({ length: counts.studentCount }, (_, i) => ({
                            student_id: `STU${Date.now()}${i}`,
                            name: `测试学生${i}`
                        })),
                        courses: Array.from({ length: counts.courseCount }, (_, i) => ({
                            name: `课程${Date.now()}_${i}`,
                            semester: '2024春季',
                            course_type: '必修'
                        })),
                        homework: Array.from({ length: counts.homeworkCount }, (_, i) => ({
                            title: `作业${Date.now()}_${i}`,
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
                        })),
                        messages: Array.from({ length: counts.messageCount }, (_, i) => ({
                            title: `消息${Date.now()}_${i}`,
                            content: '测试消息内容',
                            type: 'personal' as const,
                            status: 'unread' as const
                        }))
                    };

                    // 调用 createTestData
                    const result = await testDataManager.createTestData(spec);

                    // 记录所有创建的 ID 以便清理
                    result.users.forEach(u => createdIds.push({ table: 'user', id: u.id as number }));
                    result.students.forEach(s => createdIds.push({ table: 'student', id: s.id as number }));
                    result.courses.forEach(c => createdIds.push({ table: 'course', id: c.id as number }));
                    result.homework.forEach(h => createdIds.push({ table: 'homework', id: h.id as number }));
                    result.attendance.forEach(a => createdIds.push({ table: 'attendance', id: a.id as number }));
                    result.grades.forEach(g => createdIds.push({ table: 'grade', id: g.id as number }));
                    result.messages.forEach(m => createdIds.push({ table: 'message', id: m.id as number }));

                    // 验证：返回的数据数量正确
                    expect(result.users).toHaveLength(counts.userCount);
                    expect(result.students).toHaveLength(counts.studentCount);
                    expect(result.courses).toHaveLength(counts.courseCount);
                    expect(result.homework).toHaveLength(counts.homeworkCount);
                    expect(result.attendance).toHaveLength(counts.attendanceCount);
                    expect(result.grades).toHaveLength(counts.gradeCount);
                    expect(result.messages).toHaveLength(counts.messageCount);

                    // 验证：所有用户都已创建
                    for (const user of result.users) {
                        expect(user.id).toBeDefined();
                        expect(user.id).toBeGreaterThan(0);
                        const dbUser = await testDataManager.selectById('user', user.id as number);
                        expect(dbUser).not.toBeNull();
                        expect(dbUser.username).toMatch(/^test_/);
                    }

                    // 验证：所有学生都已创建
                    for (const student of result.students) {
                        expect(student.id).toBeDefined();
                        expect(student.id).toBeGreaterThan(0);
                        const dbStudent = await testDataManager.selectById('student', student.id as number);
                        expect(dbStudent).not.toBeNull();
                        expect(dbStudent.student_id).toMatch(/^test_/);
                    }

                    // 验证：所有课程都已创建且外键关系正确
                    for (const course of result.courses) {
                        expect(course.id).toBeDefined();
                        expect(course.id).toBeGreaterThan(0);
                        const dbCourse = await testDataManager.selectById('course', course.id as number);
                        expect(dbCourse).not.toBeNull();
                        expect(dbCourse.name).toMatch(/^test_/);
                        // 验证 teacher_id 是有效的用户 ID
                        expect(result.users.some(u => u.id === dbCourse.teacher_id)).toBe(true);
                    }

                    // 验证：所有作业都已创建且外键关系正确
                    if (counts.homeworkCount > 0) {
                        for (const homework of result.homework) {
                            expect(homework.id).toBeDefined();
                            expect(homework.id).toBeGreaterThan(0);
                            const dbHomework = await testDataManager.selectById('homework', homework.id as number);
                            expect(dbHomework).not.toBeNull();
                            // 验证 course_id 是有效的课程 ID
                            expect(result.courses.some(c => c.id === dbHomework.course_id)).toBe(true);
                        }
                    }

                    // 验证：所有考勤都已创建且外键关系正确
                    if (counts.attendanceCount > 0) {
                        for (const attendance of result.attendance) {
                            expect(attendance.id).toBeDefined();
                            expect(attendance.id).toBeGreaterThan(0);
                            const dbAttendance = await testDataManager.selectById('attendance', attendance.id as number);
                            expect(dbAttendance).not.toBeNull();
                            // 验证 course_id 和 student_id 是有效的
                            expect(result.courses.some(c => c.id === dbAttendance.course_id)).toBe(true);
                            expect(result.students.some(s => s.id === dbAttendance.student_id)).toBe(true);
                        }
                    }

                    // 验证：所有成绩都已创建且外键关系正确
                    if (counts.gradeCount > 0) {
                        for (const grade of result.grades) {
                            expect(grade.id).toBeDefined();
                            expect(grade.id).toBeGreaterThan(0);
                            const dbGrade = await testDataManager.selectById('grade', grade.id as number);
                            expect(dbGrade).not.toBeNull();
                            // 验证 course_id 和 student_id 是有效的
                            expect(result.courses.some(c => c.id === dbGrade.course_id)).toBe(true);
                            expect(result.students.some(s => s.id === dbGrade.student_id)).toBe(true);
                        }
                    }

                    // 验证：所有消息都已创建且外键关系正确
                    if (counts.messageCount > 0) {
                        for (const message of result.messages) {
                            expect(message.id).toBeDefined();
                            expect(message.id).toBeGreaterThan(0);
                            const dbMessage = await testDataManager.selectById('message', message.id as number);
                            expect(dbMessage).not.toBeNull();
                            // 验证 sender_id 和 receiver_id 是有效的用户 ID
                            expect(result.users.some(u => u.id === dbMessage.sender_id)).toBe(true);
                            expect(result.users.some(u => u.id === dbMessage.receiver_id)).toBe(true);
                        }
                    }
                }
            ),
            { numRuns: 20 }
        );
    });
});
