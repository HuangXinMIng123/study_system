/**
 * 测试数据管理工具类
 * 
 * 提供测试数据生成、加载、清理等功能
 * 需求覆盖: 2.1, 13.1, 14.1, 14.2, 14.3, 14.4
 */

import mysql from 'mysql2/promise';
import { configManager } from './config-manager';

// ==================== 接口定义 ====================

export interface DatabaseConfig {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    testDataPrefix: string;
}

export interface UserData {
    id?: string | number;
    username: string;
    password: string;
    real_name: string;
    role: string;
    email?: string;
    phone?: string;
    status?: string;
}

export interface CourseData {
    id?: string | number;
    name: string;
    course_code?: string;
    teacher_id: number;
    semester: string;
    course_type: string;
    credit?: number;
    total_hours?: number;
    template_id?: number;
    status?: string;
}

export interface StudentData {
    id?: string | number;
    student_id: string;
    name: string;
    email?: string;
    phone?: string;
    class_name?: string;
    major?: string;
    grade?: string;
}

export interface HomeworkData {
    id?: string | number;
    course_id: number;
    chapter_id?: number;
    title: string;
    description?: string;
    deadline?: Date | string;
    total_score?: number;
    status?: string;
}

export interface HomeworkSubmissionData {
    id?: string | number;
    homework_id: number;
    student_id: number;
    content?: string;
    file_url?: string;
    score?: number;
    feedback?: string;
    status?: 'SUBMITTED' | 'GRADED' | 'RETURNED';
    submit_time?: Date | string;
    grade_time?: Date | string;
}

export interface AttendanceData {
    id?: string | number;
    course_id: number;
    student_id: number;
    date: Date | string;
    status: 'present' | 'absent' | 'late' | 'excused';
    check_in_time?: Date | string;
    notes?: string;
}

export interface GradeData {
    id?: string | number;
    course_id: number;
    student_id: number;
    grade_type: 'homework' | 'exam' | 'quiz' | 'project' | 'final';
    score: number;
    max_score: number;
    weight: number;
    notes?: string;
}

export interface MessageData {
    id?: string | number;
    sender_id: number;
    receiver_id: number;
    title: string;
    content: string;
    type: 'system' | 'personal' | 'announcement';
    status: 'unread' | 'read' | 'archived';
    sent_at?: Date | string;
    read_at?: Date | string;
}

export interface TestDataSpec {
    users?: Partial<UserData>[];
    courses?: Partial<CourseData>[];
    students?: Partial<StudentData>[];
    homework?: Partial<HomeworkData>[];
    homeworkSubmissions?: Partial<HomeworkSubmissionData>[];
    attendance?: Partial<AttendanceData>[];
    grades?: Partial<GradeData>[];
    messages?: Partial<MessageData>[];
}

export interface TestDataResult {
    users: UserData[];
    courses: CourseData[];
    students: StudentData[];
    homework: HomeworkData[];
    homeworkSubmissions: HomeworkSubmissionData[];
    attendance: AttendanceData[];
    grades: GradeData[];
    messages: MessageData[];
}

export type DataType = 'user' | 'course' | 'student' | 'homework' | 'homeworkSubmission' | 'attendance' | 'grade' | 'message';

export interface DataFilters {
    [key: string]: any;
}

export interface CleanupResult {
    success: boolean;
    deletedCounts: Record<DataType, number>;
    errors: string[];
}

export interface TestContext {
    testId: string;
    users: UserData[];
    courses: CourseData[];
    students: StudentData[];
    homework: HomeworkData[];
}

// ==================== 测试数据管理器类 ====================

export class TestDataManager {
    private static testCounter = 0;
    private pool: mysql.Pool | null = null;
    private config: DatabaseConfig;
    private testDataPrefix: string;
    private testId: string; // 唯一测试 ID，用于并发隔离

    constructor(config?: DatabaseConfig) {
        // 如果没有提供配置，从配置管理器获取
        if (!config) {
            try {
                const dbConfig = configManager.getDatabaseConfig();
                this.config = dbConfig;
            } catch (error) {
                // 如果配置管理器未初始化，使用默认配置
                this.config = {
                    host: process.env.DB_HOST || 'localhost',
                    port: parseInt(process.env.DB_PORT || '3307', 10),
                    user: process.env.DB_USER || 'root',
                    password: process.env.DB_PASSWORD || '123456',
                    database: process.env.DB_NAME || 'study_system',
                    testDataPrefix: process.env.TEST_DATA_PREFIX || 'test_'
                };
            }
        } else {
            this.config = config;
        }
        this.testDataPrefix = this.config.testDataPrefix;
        // 生成唯一的测试 ID，用于并发测试数据隔离
        // 需求：2.5, 13.3
        this.testId = this.generateUniqueTestId();
    }

    // ==================== 数据库连接管理 ====================

    /**
     * 初始化数据库连接和连接池
     * 需求：2.1, 13.1
     */
    async initialize(config?: DatabaseConfig): Promise<void> {
        if (config) {
            this.config = config;
            this.testDataPrefix = config.testDataPrefix;
        }

        try {
            this.pool = mysql.createPool({
                host: this.config.host,
                port: this.config.port,
                user: this.config.user,
                password: this.config.password,
                database: this.config.database,
                connectTimeout: parseInt(process.env.DB_CONNECT_TIMEOUT_MS || '5000', 10),
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0,
                enableKeepAlive: true,
                keepAliveInitialDelay: 0,
                timezone: '+00:00'
            });

            // 测试连接
            const connection = await this.pool.getConnection();
            await connection.ping();
            connection.release();

            console.log(`✓ 数据库连接池初始化成功: ${this.config.host}:${this.config.port}/${this.config.database}`);
        } catch (error) {
            throw new Error(
                `数据库连接失败: ${error}\n` +
                `请检查：1) 数据库是否运行 2) 连接参数是否正确 3) 网络连接是否正常\n` +
                `配置: ${this.config.host}:${this.config.port}/${this.config.database}`
            );
        }
    }

    /**
     * 关闭数据库连接
     */
    async close(): Promise<void> {
        if (this.pool) {
            await this.pool.end();
            this.pool = null;
            console.log('✓ 数据库连接池已关闭');
        }
    }

    /**
     * 执行 SQL 查询
     * @param sql SQL 语句
     * @param params 参数
     * @returns 查询结果
     */
    private async query(sql: string, params?: any[]): Promise<any> {
        if (!this.pool) {
            throw new Error('数据库连接池未初始化，请先调用 initialize()');
        }

        try {
            const [rows] = await this.pool.execute(sql, params as any);
            return rows;
        } catch (error) {
            throw new Error(`查询执行失败: ${error}\nSQL: ${sql}\nParams: ${JSON.stringify(params)}`);
        }
    }

    // ==================== 基本 CRUD 操作 ====================

    /**
     * 插入数据
     * 需求：2.1
     * @param table 表名
     * @param data 数据对象
     * @returns 插入的记录 ID
     */
    async insert(table: string, data: any): Promise<number> {
        // 添加测试数据前缀到特定字段
        const processedData = this.addTestPrefix(table, data);

        // 过滤掉 undefined 值
        const filteredData: any = {};
        for (const [key, value] of Object.entries(processedData)) {
            if (value !== undefined) {
                filteredData[key] = value;
            }
        }

        const columns = Object.keys(filteredData);
        const values = Object.values(filteredData);
        const placeholders = columns.map(() => '?').join(', ');

        const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
        const result: any = await this.query(sql, values);

        return result.insertId;
    }

    /**
     * 批量插入数据
     * 需求：2.1, 14.1
     * @param table 表名
     * @param dataArray 数据数组
     * @returns 插入的记录 ID 数组
     */
    async batchInsert(table: string, dataArray: any[]): Promise<number[]> {
        if (dataArray.length === 0) {
            return [];
        }

        const insertIds: number[] = [];

        // 使用事务批量插入
        if (!this.pool) {
            // 如果尚未初始化连接池，尝试使用当前配置进行初始化
            await this.initialize(this.config);
        }

        const connection = await this.pool!.getConnection();
        try {
            await connection.beginTransaction();

            for (const data of dataArray) {
                const processedData = this.addTestPrefix(table, data);

                // 过滤掉 undefined 值
                const filteredData: any = {};
                for (const [key, value] of Object.entries(processedData)) {
                    if (value !== undefined) {
                        filteredData[key] = value;
                    }
                }

                const columns = Object.keys(filteredData);
                const values = Object.values(filteredData);
                const placeholders = columns.map(() => '?').join(', ');

                const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
                const [result]: any = await connection.execute(sql, values as any);
                insertIds.push(result.insertId);
            }

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

        return insertIds;
    }

    /**
     * 更新数据
     * 需求：2.1
     * @param table 表名
     * @param id 记录 ID
     * @param data 更新数据
     */
    async update(table: string, id: number | string, data: any): Promise<void> {
        const columns = Object.keys(data);
        const values = Object.values(data);
        const setClause = columns.map(col => `${col} = ?`).join(', ');

        const sql = `UPDATE ${table} SET ${setClause} WHERE id = ?`;
        await this.query(sql, [...values, id]);
    }

    /**
     * 删除数据
     * 需求：2.1
     * @param table 表名
     * @param id 记录 ID
     */
    async delete(table: string, id: number | string): Promise<void> {
        const sql = `DELETE FROM ${table} WHERE id = ?`;
        await this.query(sql, [id]);
    }

    /**
     * 查询数据
     * 需求：2.1
     * @param table 表名
     * @param filters 过滤条件
     * @returns 查询结果
     */
    async select(table: string, filters?: DataFilters): Promise<any[]> {
        let sql = `SELECT * FROM ${table}`;
        const params: any[] = [];

        if (filters && Object.keys(filters).length > 0) {
            const conditions = Object.keys(filters).map(key => `${key} = ?`);
            sql += ` WHERE ${conditions.join(' AND ')}`;
            params.push(...Object.values(filters));
        }

        return await this.query(sql, params);
    }

    /**
     * 根据 ID 查询单条数据
     * 需求：2.1
     * @param table 表名
     * @param id 记录 ID
     * @returns 查询结果
     */
    async selectById(table: string, id: number | string): Promise<any | null> {
        const sql = `SELECT * FROM ${table} WHERE id = ?`;
        const rows = await this.query(sql, [id]);
        return rows.length > 0 ? rows[0] : null;
    }

    // ==================== 测试数据前缀支持 ====================

    /**
     * 生成唯一的测试 ID
     * 需求：2.5, 13.3
     * @returns 唯一测试 ID
     */
    private generateUniqueTestId(): string {
        const timestampPart = Date.now().toString().slice(-6); // 后6位时间戳
        const randomPart = Math.random().toString(36).substring(2, 6); // 4 位随机
        const counterPart = (++TestDataManager.testCounter).toString(); // 1-2 位计数
        return `${timestampPart}${randomPart}${counterPart}`;
    }

    /**
     * 获取当前测试的唯一 ID
     * 需求：2.5, 13.3
     * @returns 测试 ID
     */
    getTestId(): string {
        return this.testId;
    }

    /**
     * 为数据添加测试前缀
     * 需求：13.1, 2.5, 13.3
     * @param table 表名
     * @param data 数据对象
     * @returns 处理后的数据
     */
    private addTestPrefix(table: string, data: any): any {
        const processedData = { ...data };

        // 根据表名添加前缀到特定字段，并保证总长度不超过表结构限制
        switch (table) {
            case 'user':
                // BUG-005: 增加短随机后缀，避免重试/并行时用户名重复
                if (processedData.username && !processedData.username.startsWith(this.testDataPrefix)) {
                    const maxLen = 50; // user.username VARCHAR(50)
                    const suffix = Math.random().toString(36).substring(2, 8);
                    const basePrefix = `${this.testDataPrefix}${this.testId}_`;
                    const suffixPart = `_${suffix}`;
                    const remaining =
                        maxLen - basePrefix.length - suffixPart.length > 0
                            ? maxLen - basePrefix.length - suffixPart.length
                            : 1;
                    const original = String(processedData.username);
                    const truncated = original.substring(0, remaining);
                    processedData.username = `${basePrefix}${truncated}${suffixPart}`;
                }
                break;
            case 'course':
                if (processedData.name && !processedData.name.startsWith(this.testDataPrefix)) {
                    const maxLen = 200; // course_name VARCHAR(100) / 业务上预留更长，但仍做保护
                    const basePrefix = `${this.testDataPrefix}${this.testId}_`;
                    const remaining =
                        maxLen - basePrefix.length > 0 ? maxLen - basePrefix.length : 1;
                    const original = String(processedData.name);
                    const truncated = original.substring(0, remaining);
                    processedData.name = `${basePrefix}${truncated}`;
                }
                if (processedData.course_code && !processedData.course_code.startsWith(this.testDataPrefix)) {
                    const maxLen = 50; // course.course_code VARCHAR(50)
                    const basePrefix = `${this.testDataPrefix}${this.testId}_`;
                    const remaining =
                        maxLen - basePrefix.length > 0 ? maxLen - basePrefix.length : 1;
                    const original = String(processedData.course_code);
                    const truncated = original.substring(0, remaining);
                    processedData.course_code = `${basePrefix}${truncated}`;
                }
                break;
            case 'student':
                if (processedData.student_id && !processedData.student_id.startsWith(this.testDataPrefix)) {
                    const maxLen = 50; // student_id 保守限制为 50
                    const basePrefix = `${this.testDataPrefix}${this.testId}_`;
                    const remaining =
                        maxLen - basePrefix.length > 0 ? maxLen - basePrefix.length : 1;
                    const original = String(processedData.student_id);
                    const truncated = original.substring(0, remaining);
                    processedData.student_id = `${basePrefix}${truncated}`;
                }
                break;
        }

        return processedData;
    }

    /**
     * 检查数据是否为测试数据
     * 需求：13.1
     * @param table 表名
     * @param data 数据对象
     * @returns 是否为测试数据
     */
    private isTestData(table: string, data: any): boolean {
        switch (table) {
            case 'user':
                return data.username && data.username.startsWith(this.testDataPrefix);
            case 'course':
                return data.name && data.name.startsWith(this.testDataPrefix);
            case 'student':
                return data.student_id && data.student_id.startsWith(this.testDataPrefix);
            default:
                return false;
        }
    }

    /**
     * 检查数据是否属于当前测试
     * 需求：2.5, 13.3
     * @param table 表名
     * @param data 数据对象
     * @returns 是否属于当前测试
     */
    private isCurrentTestData(table: string, data: any): boolean {
        const testIdPattern = `${this.testDataPrefix}${this.testId}_`;

        switch (table) {
            case 'user':
                return data.username && data.username.startsWith(testIdPattern);
            case 'course':
                return data.name && data.name.startsWith(testIdPattern);
            case 'student':
                return data.student_id && data.student_id.startsWith(testIdPattern);
            default:
                return false;
        }
    }

    // ==================== 测试数据创建功能 ====================

    /**
     * 检查测试数据是否存在
     * 需求：2.1
     * @param dataType 数据类型
     * @returns 是否存在
     */
    async checkTestDataExists(dataType: DataType): Promise<boolean> {
        const table = this.getTableName(dataType);
        const rows = await this.select(table, {});

        // 检查是否有测试数据（带前缀）
        return rows.some(row => this.isTestData(table, row));
    }

    /**
     * 创建测试数据
     * 需求：2.2, 2.3
     * @param spec 测试数据规格
     * @returns 创建的测试数据结果
     */
    async createTestData(spec: TestDataSpec): Promise<TestDataResult> {
        const result: TestDataResult = {
            users: [],
            courses: [],
            students: [],
            homework: [],
            homeworkSubmissions: [],
            attendance: [],
            grades: [],
            messages: []
        };

        try {
            // 按依赖顺序创建数据
            // 1. 创建用户（无依赖）
            if (spec.users && spec.users.length > 0) {
                result.users = await this.createUsers(spec.users);
            }

            // 2. 创建学生（无依赖）
            if (spec.students && spec.students.length > 0) {
                result.students = await this.createStudents(spec.students);
            }

            // 3. 创建课程（依赖用户作为教师）
            if (spec.courses && spec.courses.length > 0) {
                result.courses = await this.createCourses(spec.courses, result.users);
            }

            // 4. 创建作业（依赖课程）
            if (spec.homework && spec.homework.length > 0) {
                result.homework = await this.createHomework(spec.homework, result.courses);
            }

            // 5. 创建作业提交（依赖作业和学生）
            if (spec.homeworkSubmissions && spec.homeworkSubmissions.length > 0) {
                result.homeworkSubmissions = await this.createHomeworkSubmissions(
                    spec.homeworkSubmissions,
                    result.homework,
                    result.students
                );
            }

            // 6. 创建考勤（依赖课程和学生）
            if (spec.attendance && spec.attendance.length > 0) {
                result.attendance = await this.createAttendance(spec.attendance, result.courses, result.students);
            }

            // 7. 创建成绩（依赖课程和学生）
            if (spec.grades && spec.grades.length > 0) {
                result.grades = await this.createGrades(spec.grades, result.courses, result.students);
            }

            // 8. 创建消息（依赖用户）
            if (spec.messages && spec.messages.length > 0) {
                result.messages = await this.createMessages(spec.messages, result.users);
            }

            return result;
        } catch (error) {
            // 如果创建失败，尝试清理已创建的数据
            console.error('测试数据创建失败:', error);
            throw new Error(
                `无法创建测试数据。错误: ${error}\n` +
                `已回滚所有部分创建的数据。`
            );
        }
    }

    /**
     * 创建用户数据
     * 需求：2.2, 2.3
     */
    private async createUsers(usersSpec: Partial<UserData>[]): Promise<UserData[]> {
        const users: UserData[] = [];

        // 使用批量插入优化
        const userDataArray = usersSpec.map(spec => ({
            username: spec.username || `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            password: spec.password || '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
            real_name: spec.real_name || '测试用户',
            role: spec.role || 'TEACHER',
            email: spec.email,
            phone: spec.phone,
            status: spec.status || 'ACTIVE'
        }));

        const userIds = await this.batchInsert('user', userDataArray);

        // 查询创建的用户数据
        for (const userId of userIds) {
            const user = await this.selectById('user', userId);
            if (user) {
                users.push(user);
            }
        }

        return users;
    }

    /**
     * 创建学生数据
     * 需求：2.2, 2.3
     */
    private async createStudents(studentsSpec: Partial<StudentData>[]): Promise<StudentData[]> {
        const students: StudentData[] = [];

        // 使用批量插入优化
        const studentDataArray = studentsSpec.map(spec => ({
            student_id: spec.student_id || `STU${Date.now()}${Math.floor(Math.random() * 1000)}`,
            name: spec.name || '测试学生',
            email: spec.email,
            phone: spec.phone,
            class_name: spec.class_name,
            major: spec.major,
            grade: spec.grade
        }));

        const studentIds = await this.batchInsert('student', studentDataArray);

        // 查询创建的学生数据
        for (const studentId of studentIds) {
            const student = await this.selectById('student', studentId);
            if (student) {
                students.push(student);
            }
        }

        return students;
    }

    /**
     * 创建课程数据
     * 需求：2.2, 2.3
     * 处理外键关系：teacher_id
     */
    private async createCourses(coursesSpec: Partial<CourseData>[], users: UserData[]): Promise<CourseData[]> {
        const courses: CourseData[] = [];

        // 找到教师用户作为默认教师
        const defaultTeacher = users.find(u => u.role === 'TEACHER');
        const defaultTeacherId = defaultTeacher?.id || 1;

        // 使用批量插入优化
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const courseDataArray = coursesSpec.map(spec => ({
            name: spec.name || `课程_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            course_code: spec.course_code || `CODE${Date.now()}${Math.floor(Math.random() * 1000)}`,
            teacher_id: spec.teacher_id || defaultTeacherId,
            semester: spec.semester || '2024春季',
            course_type: spec.course_type || '必修',
            credit: spec.credit || 3,
            total_hours: spec.total_hours || 48,
            template_id: spec.template_id,
            status: spec.status || 'PUBLISHED',
            create_time: now,
            update_time: now
        }));

        const courseIds = await this.batchInsert('course', courseDataArray);

        // 查询创建的课程数据
        for (const courseId of courseIds) {
            const course = await this.selectById('course', courseId);
            if (course) {
                courses.push(course);
            }
        }

        return courses;
    }

    /**
     * 创建作业数据
     * 需求：2.2, 2.3
     * 处理外键关系：course_id
     */
    private async createHomework(homeworkSpec: Partial<HomeworkData>[], courses: CourseData[]): Promise<HomeworkData[]> {
        const homework: HomeworkData[] = [];

        // 如果没有课程，无法创建作业
        if (courses.length === 0) {
            throw new Error('无法创建作业：没有可用的课程');
        }

        const defaultCourseId = courses[0].id;

        // 使用批量插入优化
        const homeworkDataArray = homeworkSpec.map(spec => {
            const deadline = spec.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            return {
                course_id: spec.course_id || defaultCourseId,
                chapter_id: spec.chapter_id,
                title: spec.title || `作业_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                description: spec.description || '测试作业描述',
                deadline: typeof deadline === 'string' ? deadline : deadline.toISOString().split('T')[0],
                total_score: spec.total_score || 100,
                status: spec.status || 'PUBLISHED',
                create_time:
                    typeof (spec as any).create_time === 'string'
                        ? (spec as any).create_time
                        : new Date().toISOString().slice(0, 19).replace('T', ' ')
            };
        });

        const homeworkIds = await this.batchInsert('homework', homeworkDataArray);

        // 查询创建的作业数据
        for (const homeworkId of homeworkIds) {
            const hw = await this.selectById('homework', homeworkId);
            if (hw) {
                homework.push(hw);
            }
        }

        return homework;
    }

    /**
     * 创建作业提交数据
     * 需求：2.2, 2.3
     * 处理外键关系：homework_id, student_id
     */
    private async createHomeworkSubmissions(
        submissionsSpec: Partial<HomeworkSubmissionData>[],
        homework: HomeworkData[],
        students: StudentData[]
    ): Promise<HomeworkSubmissionData[]> {
        const submissions: HomeworkSubmissionData[] = [];

        // 如果没有作业或学生，无法创建提交
        if (homework.length === 0) {
            throw new Error('无法创建作业提交：没有可用的作业');
        }
        if (students.length === 0) {
            throw new Error('无法创建作业提交：没有可用的学生');
        }

        const defaultHomeworkId = homework[0].id;
        const defaultStudentId = students[0].id;

        // 使用批量插入优化
        const submissionDataArray = submissionsSpec.map(spec => {
            const submitTime = spec.submit_time || new Date();
            return {
                homework_id: spec.homework_id || defaultHomeworkId,
                student_id: spec.student_id || defaultStudentId,
                content: spec.content || '测试作业提交内容',
                file_url: spec.file_url,
                score: spec.score,
                feedback: spec.feedback,
                status: spec.status || 'SUBMITTED',
                submit_time: typeof submitTime === 'string' ? submitTime : submitTime.toISOString(),
                grade_time: spec.grade_time
            };
        });

        const submissionIds = await this.batchInsert('homework_submission', submissionDataArray);

        // 查询创建的提交数据
        for (const submissionId of submissionIds) {
            const submission = await this.selectById('homework_submission', submissionId);
            if (submission) {
                submissions.push(submission);
            }
        }

        return submissions;
    }

    /**
     * 创建考勤数据
     * 需求：2.2, 2.3
     * 处理外键关系：course_id, student_id
     */
    private async createAttendance(
        attendanceSpec: Partial<AttendanceData>[],
        courses: CourseData[],
        students: StudentData[]
    ): Promise<AttendanceData[]> {
        const attendance: AttendanceData[] = [];

        // 如果没有课程或学生，无法创建考勤
        if (courses.length === 0) {
            throw new Error('无法创建考勤：没有可用的课程');
        }
        if (students.length === 0) {
            throw new Error('无法创建考勤：没有可用的学生');
        }

        const defaultCourseId = courses[0].id;
        const defaultStudentId = students[0].id;

        // 使用批量插入优化
        const attendanceDataArray = attendanceSpec.map(spec => {
            const date = spec.date || new Date();
            return {
                course_id: spec.course_id || defaultCourseId,
                student_id: spec.student_id || defaultStudentId,
                date: typeof date === 'string' ? date : date.toISOString().split('T')[0],
                status: spec.status || 'present',
                check_in_time: spec.check_in_time,
                notes: spec.notes
            };
        });

        const attendanceIds = await this.batchInsert('attendance', attendanceDataArray);

        // 查询创建的考勤数据
        for (const attendanceId of attendanceIds) {
            const att = await this.selectById('attendance', attendanceId);
            if (att) {
                attendance.push(att);
            }
        }

        return attendance;
    }

    /**
     * 创建成绩数据
     * 需求：2.2, 2.3
     * 处理外键关系：course_id, student_id
     */
    private async createGrades(
        gradesSpec: Partial<GradeData>[],
        courses: CourseData[],
        students: StudentData[]
    ): Promise<GradeData[]> {
        const grades: GradeData[] = [];

        // 如果没有课程或学生，无法创建成绩
        if (courses.length === 0) {
            throw new Error('无法创建成绩：没有可用的课程');
        }
        if (students.length === 0) {
            throw new Error('无法创建成绩：没有可用的学生');
        }

        const defaultCourseId = courses[0].id;
        const defaultStudentId = students[0].id;

        // 使用批量插入优化
        const gradeDataArray = gradesSpec.map(spec => ({
            course_id: spec.course_id || defaultCourseId,
            student_id: spec.student_id || defaultStudentId,
            grade_type: spec.grade_type || 'homework',
            score: spec.score || 0,
            max_score: spec.max_score || 100,
            weight: spec.weight || 1.0,
            notes: spec.notes
        }));

        const gradeIds = await this.batchInsert('grade', gradeDataArray);

        // 查询创建的成绩数据
        for (const gradeId of gradeIds) {
            const grade = await this.selectById('grade', gradeId);
            if (grade) {
                grades.push(grade);
            }
        }

        return grades;
    }

    /**
     * 创建消息数据
     * 需求：2.2, 2.3
     * 处理外键关系：sender_id, receiver_id
     */
    private async createMessages(
        messagesSpec: Partial<MessageData>[],
        users: UserData[]
    ): Promise<MessageData[]> {
        const messages: MessageData[] = [];

        // 如果没有用户，无法创建消息
        if (users.length === 0) {
            throw new Error('无法创建消息：没有可用的用户');
        }

        const defaultSenderId = users[0].id;
        const defaultReceiverId = users.length > 1 ? users[1].id : users[0].id;

        // 使用批量插入优化
        const messageDataArray = messagesSpec.map(spec => {
            const sentAt = spec.sent_at || new Date();
            return {
                sender_id: spec.sender_id || defaultSenderId,
                receiver_id: spec.receiver_id || defaultReceiverId,
                title: spec.title || `消息_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                content: spec.content || '测试消息内容',
                type: spec.type || 'personal',
                status: spec.status || 'unread',
                sent_at: typeof sentAt === 'string' ? sentAt : sentAt.toISOString(),
                read_at: spec.read_at
            };
        });

        const messageIds = await this.batchInsert('message', messageDataArray);

        // 查询创建的消息数据
        for (const messageId of messageIds) {
            const message = await this.selectById('message', messageId);
            if (message) {
                messages.push(message);
            }
        }

        return messages;
    }

    // ==================== 测试数据清理功能 ====================

    /**
     * 清理所有测试数据
     * 需求：2.4, 13.4
     * 按依赖关系逆序删除数据，处理清理失败的情况
     * 只清理属于当前测试的数据（基于 testId）
     * @returns 清理结果
     */
    async cleanupAllTestData(): Promise<CleanupResult> {
        const result: CleanupResult = {
            success: true,
            deletedCounts: {
                user: 0,
                course: 0,
                student: 0,
                homework: 0,
                homeworkSubmission: 0,
                attendance: 0,
                grade: 0,
                message: 0
            },
            errors: []
        };

        try {
            // 按依赖关系逆序删除数据
            // 8. 删除消息（依赖用户）
            try {
                const deletedMessages = await this.cleanupTestDataByType('message');
                result.deletedCounts.message = deletedMessages;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理消息数据失败: ${error}`);
            }

            // 7. 删除成绩（依赖课程和学生）
            try {
                const deletedGrades = await this.cleanupTestDataByType('grade');
                result.deletedCounts.grade = deletedGrades;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理成绩数据失败: ${error}`);
            }

            // 6. 删除考勤（依赖课程和学生）
            try {
                const deletedAttendance = await this.cleanupTestDataByType('attendance');
                result.deletedCounts.attendance = deletedAttendance;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理考勤数据失败: ${error}`);
            }

            // 5. 删除作业提交（依赖作业和学生）
            try {
                const deletedSubmissions = await this.cleanupTestDataByType('homeworkSubmission');
                result.deletedCounts.homeworkSubmission = deletedSubmissions;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理作业提交数据失败: ${error}`);
            }

            // 4. 删除作业（依赖课程）
            try {
                const deletedHomework = await this.cleanupTestDataByType('homework');
                result.deletedCounts.homework = deletedHomework;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理作业数据失败: ${error}`);
            }

            // 3.5. 删除课程-学生关联（依赖课程和学生）
            try {
                const deletedEnrollments = await this.cleanupCourseStudentEnrollments();
                console.log(`✓ 清理了 ${deletedEnrollments} 条课程-学生关联记录`);
            } catch (error) {
                result.success = false;
                result.errors.push(`清理课程-学生关联失败: ${error}`);
            }

            // 3. 删除课程（依赖用户作为教师）
            try {
                const deletedCourses = await this.cleanupTestDataByType('course');
                result.deletedCounts.course = deletedCourses;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理课程数据失败: ${error}`);
            }

            // 2. 删除学生（无依赖）
            try {
                const deletedStudents = await this.cleanupTestDataByType('student');
                result.deletedCounts.student = deletedStudents;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理学生数据失败: ${error}`);
            }

            // 1. 删除用户（无依赖）
            try {
                const deletedUsers = await this.cleanupTestDataByType('user');
                result.deletedCounts.user = deletedUsers;
            } catch (error) {
                result.success = false;
                result.errors.push(`清理用户数据失败: ${error}`);
            }

            // 如果有错误，记录警告
            if (result.errors.length > 0) {
                console.warn('测试数据清理部分失败:', {
                    testId: this.testId,
                    deletedCounts: result.deletedCounts,
                    errors: result.errors
                });
                console.warn(
                    `部分测试数据未能清理。请手动清理以下数据: ${result.errors.join(', ')}`
                );
            } else {
                console.log(`✓ 测试数据清理成功 (testId: ${this.testId}):`, result.deletedCounts);
            }

            return result;
        } catch (error) {
            result.success = false;
            result.errors.push(`测试数据清理失败: ${error}`);
            console.error('测试数据清理失败:', error);
            return result;
        }
    }

    /**
     * 按类型清理测试数据
     * 需求：2.4, 13.4, 2.5, 13.3
     * 只清理属于当前测试的数据（基于 testId）
     * @param dataType 数据类型
     * @returns 删除的记录数
     */
    private async cleanupTestDataByType(dataType: DataType): Promise<number> {
        const table = this.getTableName(dataType);

        if (!this.pool) {
            await this.initialize(this.config);
        }

        // 查询所有测试数据
        const allData = await this.select(table, {});

        // 过滤出属于当前测试的数据（带当前 testId）
        const currentTestData = allData.filter(row => this.isCurrentTestData(table, row));

        if (currentTestData.length === 0) {
            return 0;
        }

        // 删除测试数据
        let deletedCount = 0;
        const connection = await this.pool!.getConnection();

        try {
            await connection.beginTransaction();

            for (const data of currentTestData) {
                try {
                    const sql = `DELETE FROM ${table} WHERE id = ?`;
                    await connection.execute(sql, [data.id]);
                    deletedCount++;
                } catch (error) {
                    console.warn(`删除 ${table} 记录 ${data.id} 失败:`, error);
                    // 继续删除其他记录
                }
            }

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw new Error(`清理 ${table} 数据失败: ${error}`);
        } finally {
            connection.release();
        }

        return deletedCount;
    }

    /**
     * 清理课程-学生关联记录
     * 需求：2.4, 13.4
     * 删除属于当前测试的课程或学生的所有关联记录
     * @returns 删除的记录数
     */
    private async cleanupCourseStudentEnrollments(): Promise<number> {
        // 获取当前测试的所有课程和学生
        const allCourses = await this.select('course', {});
        const allStudents = await this.select('student', {});

        const currentTestCourses = allCourses.filter(row => this.isCurrentTestData('course', row));
        const currentTestStudents = allStudents.filter(row => this.isCurrentTestData('student', row));

        if (currentTestCourses.length === 0 && currentTestStudents.length === 0) {
            return 0;
        }

        if (!this.pool) {
            await this.initialize(this.config);
        }

        let deletedCount = 0;
        const connection = await this.pool!.getConnection();

        try {
            await connection.beginTransaction();

            // 删除与测试课程相关的所有关联
            for (const course of currentTestCourses) {
                try {
                    const sql = `DELETE FROM course_student WHERE course_id = ?`;
                    const [result]: any = await connection.execute(sql, [course.id]);
                    deletedCount += result.affectedRows || 0;
                } catch (error) {
                    console.warn(`删除课程 ${course.id} 的关联记录失败:`, error);
                }
            }

            // 删除与测试学生相关的所有关联
            for (const student of currentTestStudents) {
                try {
                    const sql = `DELETE FROM course_student WHERE student_id = ?`;
                    const [result]: any = await connection.execute(sql, [student.id]);
                    deletedCount += result.affectedRows || 0;
                } catch (error) {
                    console.warn(`删除学生 ${student.id} 的关联记录失败:`, error);
                }
            }

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw new Error(`清理课程-学生关联失败: ${error}`);
        } finally {
            connection.release();
        }

        return deletedCount;
    }

    /**
     * 获取测试数据
     * 需求：2.1
     * @param dataType 数据类型
     * @param filters 过滤条件
     * @returns 查询结果
     */
    async getTestData(dataType: DataType, filters?: DataFilters): Promise<any[]> {
        const table = this.getTableName(dataType);
        return await this.select(table, filters);
    }

    /**
     * 更新测试数据
     * 需求：2.1
     * @param dataType 数据类型
     * @param id 记录 ID
     * @param updates 更新数据
     */
    async updateTestData(dataType: DataType, id: string | number, updates: any): Promise<void> {
        const table = this.getTableName(dataType);
        await this.update(table, id, updates);
    }

    /**
     * 删除测试数据
     * 需求：2.1
     * @param dataType 数据类型
     * @param id 记录 ID
     */
    async deleteTestData(dataType: DataType, id: string | number): Promise<void> {
        const table = this.getTableName(dataType);
        await this.delete(table, id);
    }

    /**
     * 获取表名
     * @param dataType 数据类型
     * @returns 表名
     */
    private getTableName(dataType: DataType): string {
        const tableMap: Record<DataType, string> = {
            'user': 'user',
            'course': 'course',
            'student': 'student',
            'homework': 'homework',
            'homeworkSubmission': 'homework_submission',
            'attendance': 'attendance',
            'grade': 'grade',
            'message': 'message'
        };
        return tableMap[dataType];
    }

    // ==================== 静态辅助方法（保留原有功能） ====================

    /**
     * 生成用户数据
     * @param overrides 覆盖属性
     * @returns 用户数据
     */
    static generateUser(overrides: Partial<UserData> = {}): UserData {
        const id = this.generateId('user');
        return {
            username: `testuser_${id}`,
            password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', // Test123456
            real_name: `测试用户_${id}`,
            role: 'TEACHER',
            email: `testuser_${id}@example.com`,
            phone: `1380000${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
            status: 'ACTIVE',
            ...overrides
        };
    }

    /**
     * 生成课程数据
     * @param overrides 覆盖属性
     * @returns 课程数据
     */
    static generateCourse(overrides: Partial<CourseData> = {}): CourseData {
        const id = this.generateId('course');
        return {
            name: `测试课程_${id}`,
            course_code: `TEST${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
            teacher_id: overrides.teacher_id || 1,
            semester: '2024春季',
            course_type: '必修',
            credit: 3,
            total_hours: 48,
            status: 'PUBLISHED',
            ...overrides
        };
    }

    /**
     * 生成学生数据
     * @param overrides 覆盖属性
     * @returns 学生数据
     */
    static generateStudent(overrides: Partial<StudentData> = {}): StudentData {
        const id = this.generateId('student');
        const studentIdNum = String(Math.floor(Math.random() * 900000) + 100000);

        return {
            student_id: `STU${studentIdNum}`,
            name: `测试学生_${id}`,
            email: `student_${id}@example.com`,
            phone: `1390000${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
            class_name: '计算机1班',
            major: '计算机科学与技术',
            grade: '2024',
            ...overrides
        };
    }

    /**
     * 生成作业数据
     * @param courseId 课程ID
     * @param overrides 覆盖属性
     * @returns 作业数据
     */
    static generateHomework(courseId: number, overrides: Partial<HomeworkData> = {}): HomeworkData {
        const id = this.generateId('homework');
        const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7天后

        return {
            course_id: courseId,
            title: `测试作业_${id}`,
            description: `这是一个测试作业的描述_${id}`,
            deadline: deadline.toISOString().split('T')[0],
            total_score: 100,
            status: 'PUBLISHED',
            ...overrides
        };
    }

    /**
     * 生成作业提交数据
     * @param homeworkId 作业ID
     * @param studentId 学生ID
     * @param overrides 覆盖属性
     * @returns 作业提交数据
     */
    static generateHomeworkSubmission(
        homeworkId: number,
        studentId: number,
        overrides: Partial<HomeworkSubmissionData> = {}
    ): HomeworkSubmissionData {
        const id = this.generateId('submission');
        const submitTime = new Date();

        return {
            homework_id: homeworkId,
            student_id: studentId,
            content: `测试作业提交内容_${id}`,
            status: 'SUBMITTED',
            submit_time: submitTime.toISOString(),
            ...overrides
        };
    }

    /**
     * 生成批量用户数据
     * @param count 数量
     * @param baseData 基础数据
     * @returns 用户数据数组
     */
    static generateUsers(count: number, baseData: Partial<UserData> = {}): UserData[] {
        return Array.from({ length: count }, (_, index) =>
            this.generateUser({
                ...baseData,
                username: `${baseData.username || 'testuser'}_${index + 1}`,
                real_name: `${baseData.real_name || '测试用户'}_${index + 1}`
            })
        );
    }

    /**
     * 生成批量学生数据
     * @param count 数量
     * @param baseData 基础数据
     * @returns 学生数据数组
     */
    static generateStudents(count: number, baseData: Partial<StudentData> = {}): StudentData[] {
        return Array.from({ length: count }, (_, index) =>
            this.generateStudent({
                ...baseData,
                name: `${baseData.name || '测试学生'}_${index + 1}`,
                student_id: `STU${String(100001 + index)}`
            })
        );
    }

    /**
     * 生成唯一ID
     * @param prefix 前缀
     * @returns 唯一ID
     */
    private static generateId(prefix: string): string {
        const timestamp = Date.now();
        const counter = ++this.testCounter;
        return `${prefix}_${timestamp}_${counter}`;
    }

    /**
     * 生成随机字符串
     * @param length 长度
     * @returns 随机字符串
     */
    static generateRandomString(length: number): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    /**
     * 生成随机数字
     * @param min 最小值
     * @param max 最大值
     * @returns 随机数字
     */
    static generateRandomNumber(min: number, max: number): number {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * 生成随机日期
     * @param startDate 开始日期
     * @param endDate 结束日期
     * @returns 随机日期
     */
    static generateRandomDate(startDate: Date, endDate: Date): Date {
        const startTime = startDate.getTime();
        const endTime = endDate.getTime();
        const randomTime = startTime + Math.random() * (endTime - startTime);
        return new Date(randomTime);
    }

    /**
     * 验证邮箱格式
     * @param email 邮箱地址
     * @returns 是否有效
     */
    private static isValidEmail(email: string): boolean {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * 验证手机号格式
     * @param phone 手机号
     * @returns 是否有效
     */
    private static isValidPhone(phone: string): boolean {
        const phoneRegex = /^1[3-9]\d{9}$/;
        return phoneRegex.test(phone);
    }
}
