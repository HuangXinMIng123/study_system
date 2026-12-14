/**
 * 作业测试数据
 */

import { HomeworkData } from '../helpers/test-data-manager';

export const VALID_HOMEWORK: HomeworkData[] = [
    {
        id: 'homework-001',
        title: '微积分练习题',
        description: '完成教材第3章的所有练习题，重点掌握导数的计算方法。',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100
    },
    {
        id: 'homework-002',
        title: '编程作业：排序算法',
        description: '实现快速排序和归并排序算法，并分析时间复杂度。',
        courseId: 'course-002',
        dueDate: '2024-03-20',
        totalScore: 100
    },
    {
        id: 'homework-003',
        title: '英语口语练习',
        description: '录制一段3分钟的英语自我介绍视频。',
        courseId: 'course-003',
        dueDate: '2024-03-18',
        totalScore: 50
    },
    {
        id: 'homework-004',
        title: '物理实验报告',
        description: '完成单摆实验，撰写实验报告并分析误差来源。',
        courseId: 'course-004',
        dueDate: '2024-03-25',
        totalScore: 80
    }
];

export const INVALID_HOMEWORK = [
    {
        title: '',
        description: '作业描述',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '作业标题为空'
    },
    {
        title: 'a'.repeat(256),
        description: '作业描述',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '作业标题过长'
    },
    {
        title: '测试作业',
        description: '',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '作业描述为空'
    },
    {
        title: '测试作业',
        description: 'a'.repeat(5001),
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '作业描述过长'
    },
    {
        title: '测试作业',
        description: '作业描述',
        courseId: '',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '课程ID为空'
    },
    {
        title: '测试作业',
        description: '作业描述',
        courseId: 'nonexistent-course',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '课程ID不存在'
    },
    {
        title: '测试作业',
        description: '作业描述',
        courseId: 'course-001',
        dueDate: 'invalid-date',
        totalScore: 100,
        description_test: '截止日期格式无效'
    },
    {
        title: '测试作业',
        description: '作业描述',
        courseId: 'course-001',
        dueDate: '2023-01-01',
        totalScore: 100,
        description_test: '截止日期已过期'
    },
    {
        title: '测试作业',
        description: '作业描述',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: -10,
        description_test: '总分为负数'
    },
    {
        title: '测试作业',
        description: '作业描述',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 1001,
        description_test: '总分超过上限'
    }
];

export const EDGE_CASE_HOMEWORK = [
    {
        title: '中文作业标题',
        description: '这是一个中文作业描述',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '中文标题和描述'
    },
    {
        title: 'English Homework Title',
        description: 'This is an English homework description',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '英文标题和描述'
    },
    {
        title: '作业标题!@#$%^&*()',
        description: '包含特殊字符的作业描述!@#$%^&*()',
        courseId: 'course-001',
        dueDate: '2024-03-15',
        totalScore: 100,
        description_test: '包含特殊字符'
    },
    {
        title: '紧急作业',
        description: '今天布置，明天截止的紧急作业',
        courseId: 'course-001',
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        totalScore: 50,
        description_test: '24小时内截止'
    },
    {
        title: '长期项目',
        description: '为期一个月的长期项目作业',
        courseId: 'course-001',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        totalScore: 200,
        description_test: '长期作业'
    }
];

export const HOMEWORK_TYPES = [
    '练习题',
    '编程作业',
    '实验报告',
    '论文写作',
    '项目设计',
    '口语练习',
    '阅读理解',
    '案例分析',
    '小组作业',
    '其他'
];

export const HOMEWORK_STATUS = {
    DRAFT: 'draft',
    PUBLISHED: 'published',
    CLOSED: 'closed',
    GRADED: 'graded'
};

export const SUBMISSION_STATUS = {
    NOT_SUBMITTED: 'not_submitted',
    SUBMITTED: 'submitted',
    LATE_SUBMITTED: 'late_submitted',
    GRADED: 'graded',
    RETURNED: 'returned'
};

export const GRADE_LEVELS = [
    'A+', 'A', 'A-',
    'B+', 'B', 'B-',
    'C+', 'C', 'C-',
    'D+', 'D', 'D-',
    'F'
];

export const HOMEWORK_OPERATIONS = {
    CREATE: 'create',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'delete',
    PUBLISH: 'publish',
    CLOSE: 'close',
    GRADE: 'grade',
    RETURN: 'return',
    EXPORT: 'export'
};

export const HOMEWORK_VALIDATION_RULES = {
    title: {
        minLength: 1,
        maxLength: 255,
        required: true
    },
    description: {
        minLength: 1,
        maxLength: 5000,
        required: true
    },
    courseId: {
        required: true,
        mustExist: true
    },
    dueDate: {
        format: 'YYYY-MM-DD',
        required: true,
        mustBeFuture: true
    },
    totalScore: {
        min: 1,
        max: 1000,
        required: true,
        type: 'number'
    }
};

export const SUBMISSION_DATA = {
    valid: [
        {
            studentId: 'student-001',
            homeworkId: 'homework-001',
            content: '这是学生提交的作业内容',
            attachments: ['homework1.pdf'],
            submittedAt: '2024-03-14T10:30:00Z'
        },
        {
            studentId: 'student-002',
            homeworkId: 'homework-001',
            content: '另一个学生的作业提交',
            attachments: ['homework1.docx', 'code.zip'],
            submittedAt: '2024-03-13T15:45:00Z'
        }
    ],
    late: [
        {
            studentId: 'student-003',
            homeworkId: 'homework-001',
            content: '迟交的作业内容',
            attachments: ['late_homework.pdf'],
            submittedAt: '2024-03-16T09:00:00Z' // 晚于截止日期
        }
    ]
};

export const GRADING_DATA = {
    valid: [
        {
            submissionId: 'submission-001',
            score: 85,
            grade: 'B+',
            feedback: '作业完成质量较好，但还有改进空间。',
            gradedAt: '2024-03-20T14:30:00Z',
            gradedBy: 'user-teacher-001'
        },
        {
            submissionId: 'submission-002',
            score: 92,
            grade: 'A-',
            feedback: '优秀的作业，思路清晰，解答正确。',
            gradedAt: '2024-03-20T15:00:00Z',
            gradedBy: 'user-teacher-001'
        }
    ],
    invalid: [
        {
            submissionId: 'submission-001',
            score: -5,
            grade: 'F',
            feedback: '分数不能为负数',
            error: '分数超出范围'
        },
        {
            submissionId: 'submission-002',
            score: 150,
            grade: 'A+',
            feedback: '分数超过总分',
            error: '分数超出范围'
        }
    ]
};