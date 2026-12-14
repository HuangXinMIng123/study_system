/**
 * 课程测试数据
 */

import { CourseData } from '../helpers/test-data-manager';

export const VALID_COURSES: CourseData[] = [
    {
        id: 'course-001',
        title: '高等数学',
        description: '高等数学是理工科学生的基础课程，主要学习微积分、线性代数等内容。',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        teacherId: 'user-teacher-001'
    },
    {
        id: 'course-002',
        title: '计算机程序设计',
        description: '学习计算机编程基础，包括算法设计、数据结构等核心概念。',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        teacherId: 'user-teacher-002'
    },
    {
        id: 'course-003',
        title: '英语听说',
        description: '提高英语听力和口语能力，培养英语交流技能。',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        teacherId: 'user-teacher-003'
    },
    {
        id: 'course-004',
        title: '物理实验',
        description: '通过实验加深对物理概念的理解，培养实验技能。',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        teacherId: 'user-teacher-001'
    }
];

export const INVALID_COURSES = [
    {
        title: '',
        description: '课程描述',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        description_test: '课程标题为空'
    },
    {
        title: 'a'.repeat(256),
        description: '课程描述',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        description_test: '课程标题过长'
    },
    {
        title: '测试课程',
        description: '',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        description_test: '课程描述为空'
    },
    {
        title: '测试课程',
        description: 'a'.repeat(2001),
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        description_test: '课程描述过长'
    },
    {
        title: '测试课程',
        description: '课程描述',
        startDate: 'invalid-date',
        endDate: '2024-06-30',
        description_test: '开始日期格式无效'
    },
    {
        title: '测试课程',
        description: '课程描述',
        startDate: '2024-02-01',
        endDate: 'invalid-date',
        description_test: '结束日期格式无效'
    },
    {
        title: '测试课程',
        description: '课程描述',
        startDate: '2024-06-30',
        endDate: '2024-02-01',
        description_test: '开始日期晚于结束日期'
    }
];

export const EDGE_CASE_COURSES = [
    {
        title: '中文课程名称',
        description: '这是一个中文课程描述',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        description_test: '中文课程名称'
    },
    {
        title: 'English Course Name',
        description: 'This is an English course description',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        description_test: '英文课程名称'
    },
    {
        title: '课程名称!@#$%^&*()',
        description: '包含特殊字符的课程描述!@#$%^&*()',
        startDate: '2024-02-01',
        endDate: '2024-06-30',
        description_test: '包含特殊字符'
    },
    {
        title: '数学与物理',
        description: '跨学科课程描述',
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        description_test: '跨年度课程'
    },
    {
        title: '短期课程',
        description: '为期一天的短期课程',
        startDate: '2024-02-01',
        endDate: '2024-02-01',
        description_test: '单日课程'
    }
];

export const COURSE_CATEGORIES = [
    '数学',
    '物理',
    '化学',
    '生物',
    '计算机科学',
    '英语',
    '语文',
    '历史',
    '地理',
    '政治',
    '体育',
    '艺术',
    '音乐',
    '其他'
];

export const COURSE_LEVELS = [
    '初级',
    '中级',
    '高级',
    '专业'
];

export const COURSE_STATUS = {
    DRAFT: 'draft',
    PUBLISHED: 'published',
    ARCHIVED: 'archived',
    SUSPENDED: 'suspended'
};

export const COURSE_OPERATIONS = {
    CREATE: 'create',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'delete',
    PUBLISH: 'publish',
    ARCHIVE: 'archive',
    DUPLICATE: 'duplicate'
};

export const COURSE_VALIDATION_RULES = {
    title: {
        minLength: 1,
        maxLength: 255,
        required: true
    },
    description: {
        minLength: 0,
        maxLength: 2000,
        required: false
    },
    startDate: {
        format: 'YYYY-MM-DD',
        required: true
    },
    endDate: {
        format: 'YYYY-MM-DD',
        required: true,
        mustBeAfterStartDate: true
    }
};