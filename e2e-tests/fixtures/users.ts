/**
 * 用户测试数据
 */

import { UserData } from '../helpers/test-data-manager';

export const VALID_USERS: UserData[] = [
    {
        id: 'user-admin-001',
        username: 'admin',
        password: 'admin123',
        name: '系统管理员',
        role: 'admin',
        email: 'admin@example.com',
        phone: '13800138000'
    },
    {
        id: 'user-teacher-001',
        username: 'teacher1',
        password: 'password123',
        name: '张老师',
        role: 'teacher',
        email: 'teacher1@example.com',
        phone: '13800138001'
    },
    {
        id: 'user-teacher-002',
        username: 'teacher2',
        password: 'password123',
        name: '李老师',
        role: 'teacher',
        email: 'teacher2@example.com',
        phone: '13800138002'
    },
    {
        id: 'user-teacher-003',
        username: 'teacher3',
        password: 'password123',
        name: '王老师',
        role: 'teacher',
        email: 'teacher3@example.com',
        phone: '13800138003'
    }
];

export const INVALID_USERS = [
    {
        username: '',
        password: '',
        name: '',
        role: 'teacher',
        description: '空用户名和密码'
    },
    {
        username: 'a',
        password: '123',
        name: 'Test',
        role: 'teacher',
        description: '用户名和密码过短'
    },
    {
        username: 'a'.repeat(256),
        password: 'password123',
        name: 'Test User',
        role: 'teacher',
        description: '用户名过长'
    },
    {
        username: 'testuser',
        password: 'a'.repeat(256),
        name: 'Test User',
        role: 'teacher',
        description: '密码过长'
    },
    {
        username: 'test@#$%',
        password: 'password123',
        name: 'Test User',
        role: 'teacher',
        description: '用户名包含特殊字符'
    },
    {
        username: 'testuser',
        password: 'password123',
        name: '',
        role: 'teacher',
        description: '姓名为空'
    },
    {
        username: 'testuser',
        password: 'password123',
        name: 'Test User',
        role: 'invalid_role',
        description: '无效角色'
    }
];

export const EDGE_CASE_USERS = [
    {
        username: '中文用户名',
        password: 'password123',
        name: '中文姓名',
        role: 'teacher',
        description: '中文用户名'
    },
    {
        username: 'user_with_underscore',
        password: 'password123',
        name: 'User With Underscore',
        role: 'teacher',
        description: '包含下划线的用户名'
    },
    {
        username: 'user.with.dots',
        password: 'password123',
        name: 'User With Dots',
        role: 'teacher',
        description: '包含点号的用户名'
    },
    {
        username: 'user123',
        password: 'P@ssw0rd!',
        name: 'User With Special Password',
        role: 'teacher',
        description: '包含特殊字符的密码'
    }
];

export const LOGIN_CREDENTIALS = {
    valid: [
        { username: 'admin', password: 'admin123' },
        { username: 'teacher1', password: 'password123' },
        { username: 'teacher2', password: 'password123' }
    ],
    invalid: [
        { username: 'nonexistent', password: 'password123' },
        { username: 'teacher1', password: 'wrongpassword' },
        { username: '', password: '' },
        { username: 'teacher1', password: '' },
        { username: '', password: 'password123' }
    ]
};

export const USER_ROLES = {
    ADMIN: 'admin',
    TEACHER: 'teacher',
    STUDENT: 'student'
};

export const USER_PERMISSIONS = {
    admin: [
        'user.create',
        'user.read',
        'user.update',
        'user.delete',
        'course.create',
        'course.read',
        'course.update',
        'course.delete',
        'student.create',
        'student.read',
        'student.update',
        'student.delete',
        'homework.create',
        'homework.read',
        'homework.update',
        'homework.delete',
        'analytics.read',
        'system.manage'
    ],
    teacher: [
        'course.create',
        'course.read',
        'course.update',
        'course.delete',
        'student.create',
        'student.read',
        'student.update',
        'student.delete',
        'homework.create',
        'homework.read',
        'homework.update',
        'homework.delete',
        'analytics.read'
    ],
    student: [
        'course.read',
        'homework.read',
        'homework.submit',
        'profile.read',
        'profile.update'
    ]
};