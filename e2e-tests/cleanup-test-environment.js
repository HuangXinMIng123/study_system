/**
 * 测试环境清理脚本
 * 清理测试数据残留、停止残留进程
 */

const mysql = require('mysql2/promise');
const { execSync } = require('child_process');
require('dotenv').config();

const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function section(title) {
    console.log('\n' + '='.repeat(60));
    log(title, 'cyan');
    console.log('='.repeat(60));
}

async function cleanupEnvironment() {
    section('🧹 测试环境清理');
    log('开始清理测试环境...', 'bright');

    let connection;
    const results = {
        processesKilled: 0,
        dataDeleted: {},
        errors: []
    };

    try {
        // ==================== 1. 停止残留的 Node 进程 ====================
        section('1️⃣ 停止残留进程');

        try {
            log('   检查 Node.js 进程...', 'blue');

            // 在 Windows 上查找 node 进程
            try {
                const processes = execSync('tasklist /FI "IMAGENAME eq node.exe" /FO CSV /NH', { encoding: 'utf8' });
                const lines = processes.split('\n').filter(line => line.includes('node.exe'));

                if (lines.length > 0) {
                    log(`   找到 ${lines.length} 个 Node.js 进程`, 'yellow');

                    // 询问是否要停止
                    log('   ⚠️  警告: 这将停止所有 Node.js 进程（包括当前脚本）', 'yellow');
                    log('   建议手动停止特定进程，或在运行此脚本前关闭其他 Node 应用', 'yellow');

                    // 不自动停止，只是报告
                    results.processesKilled = 0;
                } else {
                    log('   ✓ 未发现残留的 Node.js 进程', 'green');
                }
            } catch (error) {
                log('   ℹ️  无法检查进程（可能需要管理员权限）', 'blue');
            }
        } catch (error) {
            log(`   ⚠ 进程检查失败: ${error.message}`, 'yellow');
            results.errors.push(`进程检查失败: ${error.message}`);
        }

        // ==================== 2. 连接数据库 ====================
        section('2️⃣ 连接数据库');

        try {
            const dbConfig = {
                host: process.env.DB_HOST || 'localhost',
                port: parseInt(process.env.DB_PORT || '3306'),
                user: process.env.DB_USER || 'root',
                password: process.env.DB_PASSWORD || '123456',
                database: process.env.DB_NAME || 'study_system',
                connectTimeout: 5000
            };

            connection = await mysql.createConnection(dbConfig);
            await connection.ping();

            log(`   ✓ 成功连接到数据库: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`, 'green');
        } catch (error) {
            log(`   ✗ 数据库连接失败: ${error.message}`, 'red');
            results.errors.push(`数据库连接失败: ${error.message}`);

            console.log('\n请先解决数据库连接问题，然后重新运行此脚本。');
            process.exit(1);
        }

        // ==================== 3. 清理测试数据 ====================
        section('3️⃣ 清理测试数据');

        const testPrefix = process.env.TEST_DATA_PREFIX || 'test_';
        log(`   测试数据前缀: ${testPrefix}`, 'blue');

        // 按依赖关系逆序删除
        const cleanupOrder = [
            {
                table: 'homework_submission',
                condition: 'homework_id IN (SELECT id FROM homework WHERE course_id IN (SELECT id FROM course WHERE name LIKE ?))',
                params: [`${testPrefix}%`],
                description: '作业提交记录（关联到测试课程）'
            },
            {
                table: 'homework',
                condition: 'course_id IN (SELECT id FROM course WHERE name LIKE ?)',
                params: [`${testPrefix}%`],
                description: '作业记录（关联到测试课程）'
            },
            {
                table: 'course_student',
                condition: 'course_id IN (SELECT id FROM course WHERE name LIKE ?) OR student_id IN (SELECT id FROM student WHERE student_id LIKE ?)',
                params: [`${testPrefix}%`, `${testPrefix}%`],
                description: '课程-学生关联'
            },
            {
                table: 'attendance',
                condition: 'course_id IN (SELECT id FROM course WHERE name LIKE ?) OR student_id IN (SELECT id FROM student WHERE student_id LIKE ?)',
                params: [`${testPrefix}%`, `${testPrefix}%`],
                description: '考勤记录'
            },
            {
                table: 'grade',
                condition: 'course_id IN (SELECT id FROM course WHERE name LIKE ?) OR student_id IN (SELECT id FROM student WHERE student_id LIKE ?)',
                params: [`${testPrefix}%`, `${testPrefix}%`],
                description: '成绩记录'
            },
            {
                table: 'message',
                condition: 'sender_id IN (SELECT id FROM user WHERE username LIKE ?) OR receiver_id IN (SELECT id FROM user WHERE username LIKE ?)',
                params: [`${testPrefix}%`, `${testPrefix}%`],
                description: '消息记录'
            },
            {
                table: 'course',
                condition: 'name LIKE ?',
                params: [`${testPrefix}%`],
                description: '课程记录'
            },
            {
                table: 'student',
                condition: 'student_id LIKE ?',
                params: [`${testPrefix}%`],
                description: '学生记录'
            },
            {
                table: 'user',
                condition: 'username LIKE ?',
                params: [`${testPrefix}%`],
                description: '用户记录'
            }
        ];

        await connection.beginTransaction();

        try {
            for (const cleanup of cleanupOrder) {
                try {
                    // 先检查是否有数据
                    const countQuery = `SELECT COUNT(*) as count FROM ${cleanup.table} WHERE ${cleanup.condition}`;
                    const [countRows] = await connection.execute(countQuery, cleanup.params);
                    const count = countRows[0].count;

                    if (count > 0) {
                        // 删除数据
                        const deleteQuery = `DELETE FROM ${cleanup.table} WHERE ${cleanup.condition}`;
                        const [result] = await connection.execute(deleteQuery, cleanup.params);

                        results.dataDeleted[cleanup.table] = result.affectedRows || count;
                        log(`   ✓ ${cleanup.description}: 删除 ${results.dataDeleted[cleanup.table]} 条`, 'green');
                    } else {
                        results.dataDeleted[cleanup.table] = 0;
                        log(`   ✓ ${cleanup.description}: 无数据需要清理`, 'green');
                    }
                } catch (error) {
                    // 如果表不存在，跳过
                    if (error.code === 'ER_NO_SUCH_TABLE') {
                        log(`   ⚠ ${cleanup.table}: 表不存在，跳过`, 'yellow');
                        results.dataDeleted[cleanup.table] = 0;
                    } else {
                        throw error;
                    }
                }
            }

            await connection.commit();
            log('\n   ✓ 所有测试数据已清理', 'green');

        } catch (error) {
            await connection.rollback();
            log(`\n   ✗ 清理失败，已回滚: ${error.message}`, 'red');
            results.errors.push(`数据清理失败: ${error.message}`);
        }

        // ==================== 4. 验证清理结果 ====================
        section('4️⃣ 验证清理结果');

        const verifyTables = ['user', 'course', 'student'];
        let remainingTestData = 0;

        for (const table of verifyTables) {
            try {
                let query;
                if (table === 'user') {
                    query = `SELECT COUNT(*) as count FROM ${table} WHERE username LIKE '${testPrefix}%'`;
                } else if (table === 'course') {
                    query = `SELECT COUNT(*) as count FROM ${table} WHERE name LIKE '${testPrefix}%'`;
                } else if (table === 'student') {
                    query = `SELECT COUNT(*) as count FROM ${table} WHERE student_id LIKE '${testPrefix}%'`;
                }

                const [rows] = await connection.execute(query);
                const count = rows[0].count;
                remainingTestData += count;

                if (count > 0) {
                    log(`   ⚠ ${table}: 仍有 ${count} 条测试数据`, 'yellow');
                } else {
                    log(`   ✓ ${table}: 已清理干净`, 'green');
                }
            } catch (error) {
                log(`   ⚠ ${table}: 无法验证`, 'yellow');
            }
        }

        if (remainingTestData === 0) {
            log('\n   ✅ 所有测试数据已清理干净！', 'green');
        } else {
            log(`\n   ⚠️  仍有 ${remainingTestData} 条测试数据残留`, 'yellow');
        }

        // ==================== 总结 ====================
        section('📊 清理总结');

        console.log();
        const totalDeleted = Object.values(results.dataDeleted).reduce((sum, count) => sum + count, 0);
        log(`✅ 总共删除 ${totalDeleted} 条测试数据`, 'green');

        if (Object.keys(results.dataDeleted).length > 0) {
            console.log('\n详细统计:');
            for (const [table, count] of Object.entries(results.dataDeleted)) {
                if (count > 0) {
                    log(`   - ${table}: ${count} 条`, 'blue');
                }
            }
        }

        if (results.errors.length > 0) {
            console.log();
            log(`⚠️  遇到 ${results.errors.length} 个错误:`, 'yellow');
            results.errors.forEach((error, index) => {
                log(`   ${index + 1}. ${error}`, 'yellow');
            });
        }

        console.log();
        log('清理完成！', 'bright');
        console.log();

    } catch (error) {
        console.error('\n❌ 清理过程出错:', error);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// 运行清理
cleanupEnvironment().catch(error => {
    console.error('清理失败:', error);
    process.exit(1);
});
