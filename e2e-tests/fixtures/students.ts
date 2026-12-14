/**
 * 学生测试数据
 */

import { StudentData } from '../helpers/test-data-manager';

export const VALID_STUDENTS: StudentData[] = [
    {
        id: 'student-001',
        name: '张三',
        studentId: 'STU001001',
        email: 'zhangsan@example.com',
        phone: '13800138001',
        courseId: 'course-001'
    },
    {
        id: 'student-002',
        name: '李四',
        studentId: 'STU001002',
        email: 'lisi@example.com',
        phone: '13800138002',
        courseId: 'course-001'
    },
    {
        id: 'student-003',
        name: '王五',
        studentId: 'STU001003',
        email: 'wangwu@example.com',
        phone: '13800138003',
        courseId: 'course-002'
    },
    {
        id: 'student-004',
        name: '赵六',
        studentId: 'STU001004',
        email: 'zhaoliu@example.com',
        phone: '13800138004',
        courseId: 'course-002'
    },
    {
        id: 'student-005',
        name: '孙七',
        studentId: 'STU001005',
        email: 'sunqi@example.com',
        phone: '13800138005',
        courseId: 'course-003'
    }
];

export const INVALID_STUDENTS = [
    {
        name: '',
        studentId: 'STU001001',
        email: 'test@example.com',
        description_test: '姓名为空'
    },
    {
        name: 'a'.repeat(101),
        studentId: 'STU001001',
        email: 'test@example.com',
        description_test: '姓名过长'
    },
    {
        name: '测试学生',
        studentId: '',
        email: 'test@example.com',
        description_test: '学号为空'
    },
    {
        name: '测试学生',
        studentId: 'a'.repeat(51),
        email: 'test@example.com',
        description_test: '学号过长'
    },
    {
        name: '测试学生',
        studentId: 'STU001001',
        email: '',
        description_test: '邮箱为空'
    },
    {
        name: '测试学生',
        studentId: 'STU001001',
        email: 'invalid-email',
        description_test: '邮箱格式无效'
    },
    {
        name: '测试学生',
        studentId: 'STU001001',
        email: 'test@example.com',
        phone: '123',
        description_test: '手机号格式无效'
    },
    {
        name: '测试学生',
        studentId: 'STU001001',
        email: 'test@example.com',
        phone: '1380013800112345',
        description_test: '手机号过长'
    }
];

export const EDGE_CASE_STUDENTS = [
    {
        name: 'John Smith',
        studentId: 'STU001001',
        email: 'john.smith@example.com',
        phone: '13800138001',
        description_test: '英文姓名'
    },
    {
        name: '欧阳修',
        studentId: 'STU001002',
        email: 'ouyang@example.com',
        phone: '13800138002',
        description_test: '复姓'
    },
    {
        name: '李·约翰逊',
        studentId: 'STU001003',
        email: 'li.johnson@example.com',
        phone: '13800138003',
        description_test: '中英文混合姓名'
    },
    {
        name: '张三丰',
        studentId: 'STU2024001',
        email: 'zhangsan@university.edu.cn',
        phone: '13800138004',
        description_test: '三字姓名和教育邮箱'
    },
    {
        name: '王小明',
        studentId: 'CS2024001',
        email: 'xiaoming@gmail.com',
        phone: '13800138005',
        description_test: '专业前缀学号'
    }
];

export const BATCH_IMPORT_DATA = {
    valid: [
        {
            name: '批量学生1',
            studentId: 'BATCH001',
            email: 'batch1@example.com',
            phone: '13800138101'
        },
        {
            name: '批量学生2',
            studentId: 'BATCH002',
            email: 'batch2@example.com',
            phone: '13800138102'
        },
        {
            name: '批量学生3',
            studentId: 'BATCH003',
            email: 'batch3@example.com',
            phone: '13800138103'
        },
        {
            name: '批量学生4',
            studentId: 'BATCH004',
            email: 'batch4@example.com',
            phone: '13800138104'
        },
        {
            name: '批量学生5',
            studentId: 'BATCH005',
            email: 'batch5@example.com',
            phone: '13800138105'
        }
    ],
    invalid: [
        {
            name: '',
            studentId: 'BATCH001',
            email: 'batch1@example.com',
            error: '姓名不能为空'
        },
        {
            name: '批量学生2',
            studentId: '',
            email: 'batch2@example.com',
            error: '学号不能为空'
        },
        {
            name: '批量学生3',
            studentId: 'BATCH003',
            email: 'invalid-email',
            error: '邮箱格式无效'
        },
        {
            name: '批量学生4',
            studentId: 'BATCH001', // 重复学号
            email: 'batch4@example.com',
            error: '学号重复'
        }
    ],
    mixed: [
        {
            name: '有效学生1',
            studentId: 'MIXED001',
            email: 'mixed1@example.com',
            phone: '13800138201'
        },
        {
            name: '',
            studentId: 'MIXED002',
            email: 'mixed2@example.com',
            error: '姓名不能为空'
        },
        {
            name: '有效学生3',
            studentId: 'MIXED003',
            email: 'mixed3@example.com',
            phone: '13800138203'
        },
        {
            name: '无效学生4',
            studentId: 'MIXED004',
            email: 'invalid-email',
            error: '邮箱格式无效'
        },
        {
            name: '有效学生5',
            studentId: 'MIXED005',
            email: 'mixed5@example.com',
            phone: '13800138205'
        }
    ]
};

export const STUDENT_STATUS = {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    GRADUATED: 'graduated',
    SUSPENDED: 'suspended'
};

export const STUDENT_OPERATIONS = {
    CREATE: 'create',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'delete',
    IMPORT: 'import',
    EXPORT: 'export',
    ACTIVATE: 'activate',
    DEACTIVATE: 'deactivate'
};

export const STUDENT_VALIDATION_RULES = {
    name: {
        minLength: 1,
        maxLength: 100,
        required: true,
        pattern: /^[\u4e00-\u9fa5a-zA-Z\s·-]+$/
    },
    studentId: {
        minLength: 1,
        maxLength: 50,
        required: true,
        pattern: /^[A-Z0-9]+$/,
        unique: true
    },
    email: {
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        unique: true
    },
    phone: {
        required: false,
        pattern: /^1[3-9]\d{9}$/
    }
};

export const IMPORT_FILE_FORMATS = {
    csv: {
        extension: '.csv',
        mimeType: 'text/csv',
        headers: ['姓名', '学号', '邮箱', '手机号']
    },
    xlsx: {
        extension: '.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers: ['姓名', '学号', '邮箱', '手机号']
    },
    xls: {
        extension: '.xls',
        mimeType: 'application/vnd.ms-excel',
        headers: ['姓名', '学号', '邮箱', '手机号']
    }
};