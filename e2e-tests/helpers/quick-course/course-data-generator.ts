/**
 * 快速课程数据生成器
 * 
 * 用于生成测试所需的随机课程数据，确保数据格式正确且唯一。
 */

import * as fc from 'fast-check';

/**
 * 课程创建数据接口
 */
export interface CourseCreateData {
    name: string;
    courseCode: string;
    teacherId: number;
    semester: string;
    courseType: string;
    credit?: number;
    totalHours: number;
    templateId?: number;
}

/**
 * 课程更新数据接口
 */
export interface CourseUpdateData {
    name?: string;
    courseCode?: string;
    semester?: string;
    courseType?: string;
    credit?: number;
    totalHours?: number;
    status?: string;
}

/**
 * 课程数据生成器类
 */
export class CourseDataGenerator {
    /**
     * 生成唯一的课程代码
     * 格式：COURSE-{timestamp}-{random}
     */
    static generateCourseCode(): string {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `COURSE-${timestamp}-${random}`;
    }

    /**
     * 生成课程名称（1-50 字符）
     * 支持中文、英文、数字
     */
    static generateCourseName(): string {
        const prefixes = [
            '高级', '基础', '实用', '现代', '应用', '理论',
            'Advanced', 'Basic', 'Practical', 'Modern', 'Applied'
        ];
        const subjects = [
            '数学', '物理', '化学', '编程', '算法', '数据结构',
            'Mathematics', 'Physics', 'Chemistry', 'Programming', 'Algorithm'
        ];
        const suffixes = [
            '导论', '实践', '原理', '应用', '设计',
            'Introduction', 'Practice', 'Principles', 'Applications', 'Design'
        ];

        const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const subject = subjects[Math.floor(Math.random() * subjects.length)];
        const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];

        return `${prefix}${subject}${suffix}`;
    }

    /**
     * 生成学期字符串
     * 格式：YYYY-YYYY-N（例如：2024-2025-1）
     */
    static generateSemester(): string {
        const currentYear = new Date().getFullYear();
        const startYear = currentYear + Math.floor(Math.random() * 3) - 1; // 前一年、当年或明年
        const endYear = startYear + 1;
        const term = Math.floor(Math.random() * 2) + 1; // 1 或 2
        return `${startYear}-${endYear}-${term}`;
    }

    /**
     * 生成课程类型
     * 从 ['REGULAR', 'ELECTIVE', 'REQUIRED'] 中随机选择
     */
    static generateCourseType(): string {
        const types = ['REGULAR', 'ELECTIVE', 'REQUIRED'];
        return types[Math.floor(Math.random() * types.length)];
    }

    /**
     * 生成完整的课程创建数据
     */
    static generateCourseCreateData(teacherId: number): CourseCreateData {
        return {
            name: this.generateCourseName(),
            courseCode: this.generateCourseCode(),
            teacherId,
            semester: this.generateSemester(),
            courseType: this.generateCourseType(),
            credit: Math.floor(Math.random() * 5) + 1, // 1-5 学分
            totalHours: (Math.floor(Math.random() * 8) + 1) * 8, // 8-64 学时（8的倍数）
        };
    }

    /**
     * 生成课程更新数据（部分字段）
     */
    static generateCourseUpdateData(): CourseUpdateData {
        const fields: (keyof CourseUpdateData)[] = ['name', 'semester', 'courseType', 'credit', 'totalHours'];
        const updateFields: CourseUpdateData = {};

        // 随机选择 1-3 个字段进行更新
        const numFields = Math.floor(Math.random() * 3) + 1;
        const selectedFields = fields.sort(() => Math.random() - 0.5).slice(0, numFields);

        selectedFields.forEach(field => {
            switch (field) {
                case 'name':
                    updateFields.name = this.generateCourseName();
                    break;
                case 'semester':
                    updateFields.semester = this.generateSemester();
                    break;
                case 'courseType':
                    updateFields.courseType = this.generateCourseType();
                    break;
                case 'credit':
                    updateFields.credit = Math.floor(Math.random() * 5) + 1;
                    break;
                case 'totalHours':
                    updateFields.totalHours = (Math.floor(Math.random() * 8) + 1) * 8;
                    break;
            }
        });

        return updateFields;
    }

    /**
     * 生成指定数量的学生 ID 列表
     */
    static generateStudentList(count: number, startId: number = 1): number[] {
        return Array.from({ length: count }, (_, i) => startId + i);
    }

    // ========== fast-check Arbitraries ==========

    /**
     * fast-check arbitrary: 课程代码
     */
    static courseCodeArbitrary(): fc.Arbitrary<string> {
        return fc.constant(this.generateCourseCode());
    }

    /**
     * fast-check arbitrary: 课程名称（1-50 字符）
     */
    static courseNameArbitrary(): fc.Arbitrary<string> {
        return fc.oneof(
            fc.constant(this.generateCourseName()),
            fc.string({ minLength: 1, maxLength: 50 })
        );
    }

    /**
     * fast-check arbitrary: 学期
     */
    static semesterArbitrary(): fc.Arbitrary<string> {
        return fc.integer({ min: 2020, max: 2030 }).chain(startYear => {
            return fc.integer({ min: 1, max: 2 }).map(term => {
                return `${startYear}-${startYear + 1}-${term}`;
            });
        });
    }

    /**
     * fast-check arbitrary: 课程类型
     */
    static courseTypeArbitrary(): fc.Arbitrary<string> {
        return fc.constantFrom('REGULAR', 'ELECTIVE', 'REQUIRED');
    }

    /**
     * fast-check arbitrary: 学分（1-5）
     */
    static creditArbitrary(): fc.Arbitrary<number> {
        return fc.integer({ min: 1, max: 5 });
    }

    /**
     * fast-check arbitrary: 总学时（8-64，8的倍数）
     */
    static totalHoursArbitrary(): fc.Arbitrary<number> {
        return fc.integer({ min: 1, max: 8 }).map(n => n * 8);
    }

    /**
     * fast-check arbitrary: 完整的课程创建数据
     */
    static courseCreateDataArbitrary(teacherId: number): fc.Arbitrary<CourseCreateData> {
        return fc.record({
            name: this.courseNameArbitrary(),
            courseCode: this.courseCodeArbitrary(),
            teacherId: fc.constant(teacherId),
            semester: this.semesterArbitrary(),
            courseType: this.courseTypeArbitrary(),
            credit: fc.option(this.creditArbitrary(), { nil: undefined }),
            totalHours: this.totalHoursArbitrary(),
            templateId: fc.option(fc.integer({ min: 1, max: 100 }), { nil: undefined }),
        });
    }

    /**
     * fast-check arbitrary: 课程更新数据
     */
    static courseUpdateDataArbitrary(): fc.Arbitrary<CourseUpdateData> {
        return fc.record({
            name: fc.option(this.courseNameArbitrary(), { nil: undefined }),
            courseCode: fc.option(this.courseCodeArbitrary(), { nil: undefined }),
            semester: fc.option(this.semesterArbitrary(), { nil: undefined }),
            courseType: fc.option(this.courseTypeArbitrary(), { nil: undefined }),
            credit: fc.option(this.creditArbitrary(), { nil: undefined }),
            totalHours: fc.option(this.totalHoursArbitrary(), { nil: undefined }),
            status: fc.option(fc.constantFrom('DRAFT', 'PUBLISHED', 'ARCHIVED'), { nil: undefined }),
        });
    }

    /**
     * fast-check arbitrary: 学生 ID 列表
     */
    static studentListArbitrary(minCount: number = 0, maxCount: number = 50): fc.Arbitrary<number[]> {
        return fc.integer({ min: minCount, max: maxCount }).chain(count => {
            return fc.array(fc.integer({ min: 1, max: 10000 }), { minLength: count, maxLength: count });
        });
    }
}
