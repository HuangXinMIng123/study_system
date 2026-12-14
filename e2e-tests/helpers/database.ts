/**
 * 数据库操作辅助工具类
 * 
 * 提供数据库连接、CRUD操作、数据验证等功能
 * 需求覆盖: 11.1, 11.2, 11.3, 11.4, 14.1, 14.2, 14.3, 14.4, 16.1, 16.2
 */

import mysql from 'mysql2/promise';
import { configManager, DatabaseConfig } from './config-manager';

export interface DBConfig {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
}

export interface QueryResult {
    rows: any[];
    affectedRows?: number;
    insertId?: number;
}

export class DatabaseHelper {
    private connection: mysql.Connection | null = null;
    private pool: mysql.Pool | null = null;
    private config: DBConfig;

    constructor(config?: DBConfig) {
        // 如果没有提供配置，从配置管理器获取
        if (!config) {
            try {
                const dbConfig = configManager.getDatabaseConfig();
                this.config = {
                    host: dbConfig.host,
                    port: dbConfig.port,
                    user: dbConfig.user,
                    password: dbConfig.password,
                    database: dbConfig.database
                };
            } catch (error) {
                // 如果配置管理器未初始化，使用默认配置
                this.config = {
                    host: process.env.DB_HOST || 'localhost',
                    port: parseInt(process.env.DB_PORT || '3307', 10),
                    user: process.env.DB_USER || 'root',
                    password: process.env.DB_PASSWORD || '123456',
                    database: process.env.DB_NAME || 'study_system'
                };
            }
        } else {
            this.config = config;
        }
    }

    /**
     * 初始化连接池
     */
    async initializePool(): Promise<void> {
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
                keepAliveInitialDelay: 0
            });
        } catch (error) {
            throw new Error(`数据库连接池初始化失败: ${error}`);
        }
    }

    /**
     * 建立数据库连接
     */
    async connect(): Promise<void> {
        try {
            // 优先使用连接池
            if (!this.pool) {
                await this.initializePool();
            }

            // 测试连接
            if (this.pool) {
                const connection = await this.pool.getConnection();
                connection.release();
            }
        } catch (error) {
            throw new Error(`数据库连接失败: ${error}\n` +
                `请检查：1) 数据库是否运行 2) 连接参数是否正确 3) 网络连接是否正常`);
        }
    }

    /**
     * 关闭数据库连接
     */
    async disconnect(): Promise<void> {
        if (this.pool) {
            await this.pool.end();
            this.pool = null;
        }
        if (this.connection) {
            await this.connection.end();
            this.connection = null;
        }
    }

    /**
     * 执行SQL查询
     * @param sql SQL语句
     * @param params 参数
     * @returns 查询结果
     */
    async query(sql: string, params?: any[]): Promise<QueryResult> {
        if (!this.pool) {
            await this.initializePool();
        }

        try {
            const [rows, fields] = await this.pool!.execute(sql, params);

            if (Array.isArray(rows)) {
                return { rows };
            } else {
                return {
                    rows: [],
                    affectedRows: (rows as any).affectedRows,
                    insertId: (rows as any).insertId
                };
            }
        } catch (error) {
            throw new Error(`查询执行失败: ${error}\nSQL: ${sql}`);
        }
    }

    /**
     * 插入数据
     * @param table 表名
     * @param data 数据对象
     * @returns 插入结果
     */
    async insert(table: string, data: any): Promise<QueryResult> {
        const columns = Object.keys(data);
        const values = Object.values(data);
        const placeholders = columns.map(() => '?').join(', ');

        const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
        return await this.query(sql, values);
    }

    /**
     * 更新数据
     * @param table 表名
     * @param id 记录ID
     * @param data 更新数据
     */
    async update(table: string, id: string, data: any): Promise<void> {
        const columns = Object.keys(data);
        const values = Object.values(data);
        const setClause = columns.map(col => `${col} = ?`).join(', ');

        const sql = `UPDATE ${table} SET ${setClause} WHERE id = ?`;
        await this.query(sql, [...values, id]);
    }

    /**
     * 删除数据
     * @param table 表名
     * @param id 记录ID
     */
    async delete(table: string, id: string): Promise<void> {
        const sql = `DELETE FROM ${table} WHERE id = ?`;
        await this.query(sql, [id]);
    }

    /**
     * 验证数据
     * @param table 表名
     * @param id 记录ID
     * @param expected 期望数据
     * @returns 验证结果
     */
    async verifyData(table: string, id: string, expected: any): Promise<boolean> {
        const sql = `SELECT * FROM ${table} WHERE id = ?`;
        const result = await this.query(sql, [id]);

        if (result.rows.length === 0) {
            return false;
        }

        const actual = result.rows[0];

        // 比较期望数据和实际数据
        for (const [key, value] of Object.entries(expected)) {
            if (actual[key] !== value) {
                return false;
            }
        }

        return true;
    }

    /**
     * 获取记录数量
     * @param table 表名
     * @param condition 条件
     * @returns 记录数量
     */
    async getRecordCount(table: string, condition?: string): Promise<number> {
        let sql = `SELECT COUNT(*) as count FROM ${table}`;
        if (condition) {
            sql += ` WHERE ${condition}`;
        }

        const result = await this.query(sql);
        return result.rows[0].count;
    }

    /**
     * 设置测试数据
     */
    async setupTestData(): Promise<void> {
        // 创建测试用户
        await this.insert('users', {
            id: 'test-user-1',
            username: 'testuser',
            password: 'hashedpassword',
            name: '测试用户',
            role: 'teacher',
            created_at: new Date()
        });

        // 创建测试课程
        await this.insert('courses', {
            id: 'test-course-1',
            title: '测试课程',
            description: '这是一个测试课程',
            teacher_id: 'test-user-1',
            created_at: new Date()
        });

        // 创建测试学生
        await this.insert('students', {
            id: 'test-student-1',
            name: '测试学生',
            student_id: 'STU001',
            email: 'student@test.com',
            course_id: 'test-course-1',
            created_at: new Date()
        });
    }

    /**
     * 清理测试数据
     */
    async cleanupTestData(): Promise<void> {
        // 删除测试数据（按依赖关系逆序删除）
        await this.query('DELETE FROM homework WHERE course_id LIKE "test-%"');
        await this.query('DELETE FROM students WHERE id LIKE "test-%"');
        await this.query('DELETE FROM courses WHERE id LIKE "test-%"');
        await this.query('DELETE FROM users WHERE id LIKE "test-%"');
    }

    /**
     * 验证数据库操作的持久化
     * @param operation 操作类型
     * @param table 表名
     * @param id 记录ID
     * @param data 数据
     * @returns 验证结果
     */
    async verifyPersistence(
        operation: 'create' | 'update' | 'delete',
        table: string,
        id: string,
        data?: any
    ): Promise<boolean> {
        const sql = `SELECT * FROM ${table} WHERE id = ?`;
        const result = await this.query(sql, [id]);

        switch (operation) {
            case 'create':
                return result.rows.length > 0;

            case 'update':
                if (result.rows.length === 0) return false;
                const record = result.rows[0];
                return Object.entries(data || {}).every(([key, value]) => record[key] === value);

            case 'delete':
                return result.rows.length === 0;

            default:
                return false;
        }
    }

    /**
     * 获取表的所有记录
     * @param table 表名
     * @param condition 查询条件
     * @returns 记录列表
     */
    async getAllRecords(table: string, condition?: string): Promise<any[]> {
        let sql = `SELECT * FROM ${table}`;
        if (condition) {
            sql += ` WHERE ${condition}`;
        }

        const result = await this.query(sql);
        return result.rows;
    }

    /**
     * 检查数据一致性
     * @param uiData UI显示的数据
     * @param table 数据库表名
     * @param id 记录ID
     * @returns 一致性检查结果
     */
    async checkDataConsistency(uiData: any, table: string, id: string): Promise<{
        isConsistent: boolean;
        differences: string[];
    }> {
        const sql = `SELECT * FROM ${table} WHERE id = ?`;
        const result = await this.query(sql, [id]);

        if (result.rows.length === 0) {
            return {
                isConsistent: false,
                differences: ['Record not found in database']
            };
        }

        const dbData = result.rows[0];
        const differences: string[] = [];

        // 比较UI数据和数据库数据
        for (const [key, uiValue] of Object.entries(uiData)) {
            const dbValue = dbData[key];
            if (uiValue !== dbValue) {
                differences.push(`${key}: UI="${uiValue}", DB="${dbValue}"`);
            }
        }

        return {
            isConsistent: differences.length === 0,
            differences
        };
    }
}