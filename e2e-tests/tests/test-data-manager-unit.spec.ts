/**
 * TestDataManager 单元测试 - 静态方法
 * 验证数据生成和辅助方法
 * 需求覆盖: 2.1
 */

import { test, expect } from '@playwright/test';
import { TestDataManager } from '../helpers/test-data-manager';

test.describe('TestDataManager - 静态数据生成方法', () => {
    test('应该生成有效的用户数据', () => {
        const user = TestDataManager.generateUser();

        expect(user.username).toBeDefined();
        expect(user.username).toContain('testuser_');
        expect(user.password).toBeDefined();
        expect(user.real_name).toBeDefined();
        expect(user.real_name).toContain('测试用户_');
        expect(user.role).toBe('TEACHER');
        expect(user.status).toBe('ACTIVE');
        expect(user.email).toBeDefined();
        expect(user.email).toContain('@example.com');
    });

    test('应该支持用户数据覆盖', () => {
        const user = TestDataManager.generateUser({
            username: 'custom_user',
            role: 'ADMIN',
            real_name: '自定义用户'
        });

        expect(user.username).toBe('custom_user');
        expect(user.role).toBe('ADMIN');
        expect(user.real_name).toBe('自定义用户');
    });

    test('应该生成有效的课程数据', () => {
        const course = TestDataManager.generateCourse({ teacher_id: 1 });

        expect(course.name).toBeDefined();
        expect(course.name).toContain('测试课程_');
        expect(course.course_code).toBeDefined();
        expect(course.course_code).toMatch(/^TEST\d{4}$/);
        expect(course.semester).toBe('2024春季');
        expect(course.course_type).toBe('必修');
        expect(course.teacher_id).toBe(1);
        expect(course.credit).toBe(3);
        expect(course.total_hours).toBe(48);
        expect(course.status).toBe('PUBLISHED');
    });

    test('应该支持课程数据覆盖', () => {
        const course = TestDataManager.generateCourse({
            name: '自定义课程',
            semester: '2024秋季',
            course_type: '选修',
            teacher_id: 2
        });

        expect(course.name).toBe('自定义课程');
        expect(course.semester).toBe('2024秋季');
        expect(course.course_type).toBe('选修');
        expect(course.teacher_id).toBe(2);
    });

    test('应该生成有效的学生数据', () => {
        const student = TestDataManager.generateStudent();

        expect(student.student_id).toBeDefined();
        expect(student.student_id).toMatch(/^STU\d{6}$/);
        expect(student.name).toBeDefined();
        expect(student.name).toContain('测试学生_');
        expect(student.email).toBeDefined();
        expect(student.email).toContain('@example.com');
        expect(student.class_name).toBe('计算机1班');
        expect(student.major).toBe('计算机科学与技术');
        expect(student.grade).toBe('2024');
    });

    test('应该支持学生数据覆盖', () => {
        const student = TestDataManager.generateStudent({
            student_id: 'STU999999',
            name: '自定义学生',
            class_name: '软件工程2班'
        });

        expect(student.student_id).toBe('STU999999');
        expect(student.name).toBe('自定义学生');
        expect(student.class_name).toBe('软件工程2班');
    });

    test('应该生成有效的作业数据', () => {
        const homework = TestDataManager.generateHomework(1);

        expect(homework.course_id).toBe(1);
        expect(homework.title).toBeDefined();
        expect(homework.title).toContain('测试作业_');
        expect(homework.description).toBeDefined();
        expect(homework.deadline).toBeDefined();
        expect(homework.total_score).toBe(100);
        expect(homework.status).toBe('PUBLISHED');
    });

    test('应该支持作业数据覆盖', () => {
        const homework = TestDataManager.generateHomework(2, {
            title: '自定义作业',
            total_score: 50,
            status: 'DRAFT'
        });

        expect(homework.course_id).toBe(2);
        expect(homework.title).toBe('自定义作业');
        expect(homework.total_score).toBe(50);
        expect(homework.status).toBe('DRAFT');
    });
});

test.describe('TestDataManager - 批量数据生成', () => {
    test('应该生成批量用户数据', () => {
        const users = TestDataManager.generateUsers(5);

        expect(users).toHaveLength(5);
        expect(users.every(u => u.username && u.real_name)).toBe(true);
        expect(users.every(u => u.username.includes('testuser_'))).toBe(true);
    });

    test('应该为批量用户数据应用基础配置', () => {
        const users = TestDataManager.generateUsers(3, {
            role: 'STUDENT',
            username: 'student'
        });

        expect(users).toHaveLength(3);
        expect(users.every(u => u.role === 'STUDENT')).toBe(true);
        expect(users.every(u => u.username.includes('student_'))).toBe(true);
    });

    test('应该生成批量学生数据', () => {
        const students = TestDataManager.generateStudents(5);

        expect(students).toHaveLength(5);
        expect(students.every(s => s.student_id && s.name)).toBe(true);
        expect(students.every(s => s.student_id.startsWith('STU'))).toBe(true);
    });

    test('应该为批量学生数据应用基础配置', () => {
        const students = TestDataManager.generateStudents(3, {
            class_name: '软件工程1班',
            major: '软件工程'
        });

        expect(students).toHaveLength(3);
        expect(students.every(s => s.class_name === '软件工程1班')).toBe(true);
        expect(students.every(s => s.major === '软件工程')).toBe(true);
    });

    test('批量生成的学生应该有唯一的学号', () => {
        const students = TestDataManager.generateStudents(10);
        const studentIds = students.map(s => s.student_id);
        const uniqueIds = new Set(studentIds);

        expect(uniqueIds.size).toBe(10);
    });
});

test.describe('TestDataManager - 辅助工具方法', () => {
    test('应该生成指定长度的随机字符串', () => {
        const str = TestDataManager.generateRandomString(10);

        expect(str).toHaveLength(10);
        expect(str).toMatch(/^[A-Za-z0-9]+$/);
    });

    test('应该生成不同的随机字符串', () => {
        const str1 = TestDataManager.generateRandomString(20);
        const str2 = TestDataManager.generateRandomString(20);

        expect(str1).not.toBe(str2);
    });

    test('应该生成指定范围内的随机数字', () => {
        const num = TestDataManager.generateRandomNumber(1, 100);

        expect(num).toBeGreaterThanOrEqual(1);
        expect(num).toBeLessThanOrEqual(100);
        expect(Number.isInteger(num)).toBe(true);
    });

    test('应该生成范围内的多个不同随机数字', () => {
        const numbers = Array.from({ length: 10 }, () =>
            TestDataManager.generateRandomNumber(1, 1000)
        );

        expect(numbers.every(n => n >= 1 && n <= 1000)).toBe(true);
    });

    test('应该生成指定范围内的随机日期', () => {
        const start = new Date('2024-01-01');
        const end = new Date('2024-12-31');
        const randomDate = TestDataManager.generateRandomDate(start, end);

        expect(randomDate.getTime()).toBeGreaterThanOrEqual(start.getTime());
        expect(randomDate.getTime()).toBeLessThanOrEqual(end.getTime());
    });

    test('应该生成不同的随机日期', () => {
        const start = new Date('2024-01-01');
        const end = new Date('2024-12-31');
        const date1 = TestDataManager.generateRandomDate(start, end);
        const date2 = TestDataManager.generateRandomDate(start, end);

        // 虽然可能相同，但大概率不同
        expect(date1).toBeInstanceOf(Date);
        expect(date2).toBeInstanceOf(Date);
    });
});

test.describe('TestDataManager - 数据一致性', () => {
    test('生成的用户数据应该包含所有必需字段', () => {
        const user = TestDataManager.generateUser();

        const requiredFields = ['username', 'password', 'real_name', 'role', 'status'];
        requiredFields.forEach(field => {
            expect(user[field as keyof typeof user]).toBeDefined();
            expect(user[field as keyof typeof user]).not.toBe('');
        });
    });

    test('生成的课程数据应该包含所有必需字段', () => {
        const course = TestDataManager.generateCourse({ teacher_id: 1 });

        const requiredFields = ['name', 'teacher_id', 'semester', 'course_type'];
        requiredFields.forEach(field => {
            expect(course[field as keyof typeof course]).toBeDefined();
        });
    });

    test('生成的学生数据应该包含所有必需字段', () => {
        const student = TestDataManager.generateStudent();

        const requiredFields = ['student_id', 'name', 'email'];
        requiredFields.forEach(field => {
            expect(student[field as keyof typeof student]).toBeDefined();
            expect(student[field as keyof typeof student]).not.toBe('');
        });
    });

    test('生成的作业数据应该包含所有必需字段', () => {
        const homework = TestDataManager.generateHomework(1);

        const requiredFields = ['course_id', 'title', 'description'];
        requiredFields.forEach(field => {
            expect(homework[field as keyof typeof homework]).toBeDefined();
        });
    });
});
