/**
 * 环境诊断脚本
 * 全面检查测试环境的各个方面，识别潜在问题
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// ANSI 颜色代码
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

async function diagnoseEnvironment() {
    const issues = [];
    const warnings = [];
    const info = [];

    try {
        section('🔍 E2E 测试环境诊断');
        log('开始全面检查测试环境...', 'bright');

        // ==================== 1. 环境变量检查 ====================
        section('1️⃣ 环境变量配置');

        const requiredEnvVars = {
            'DB_HOST': { required: true, default: 'localhost' },
            'DB_PORT': { required: true, default: '3306' },
            'DB_USER': { required: true, default: 'root' },
            'DB_PASSWORD': { required: true, default: null },
            'DB_NAME': { required: true, default: 'study_system' },
            'TEST_DATA_PREFIX': { required: false, default: 'test_' },
            'BASE_URL': { required: false, default: 'http://localhost:5173' },
            'API_BASE_URL': { required: false, default: 'http://localhost:8081/api' }
        };

        let envVarsOk = true;
        for (const [envVar, config] of Object.entries(requiredEnvVars)) {
            const value = process.env[envVar];
            if (value) {
                const displayValue = envVar === 'DB_PASSWORD' ? '***' : value;
                log(`   ✓ ${envVar}: ${displayValue}`, 'green');
            } else if (config.required) {
                log(`   ✗ ${envVar}: 未设置 (必需)`, 'red');
                issues.push(`环境变量 ${envVar} 未设置`);
                envVarsOk = false;
            } else {
                log(`   ⚠ ${envVar}: 未设置 (可选，默认: ${config.default})`, 'yellow');
                warnings.push(`环境变量 ${envVar} 未设置，将使用默认值: ${config.default}`);
            }
        }

        // ==================== 2. 文件系统检查 ====================
        section('2️⃣ 文件系统检查');

        const requiredFiles = [
            '.env',
            'helpers/test-data-manager.ts',
            'helpers/config-manager.ts',
            'helpers/data-consistency-validator.ts',
            'helpers/playwright-mcp-wrapper.ts'
        ];

        for (const file of requiredFiles) {
            const filePath = path.join(__dirname, file);
            if (fs.existsSync(filePath)) {
                const stats = fs.statSync(filePath);
                log(`   ✓ ${file} (${(stats.size / 1024).toFixed(2)} KB)`, 'green');
            } else {
                log(`   ✗ ${file}: 文件不存在`, 'red');
                issues.push(`必需文件 ${file} 不存在`);
            }
        }

        // ==================== 3. 数据库连接测试 ====================
        section('3️⃣ 数据库连接测试');

        let connection;
        let dbConnected = false;

        try {
            log('   尝试连接数据库...', 'blue');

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
            dbConnected = true;

            log(`   ✓ 成功连接到数据库: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`, 'green');

            // 获取数据库版本
            const [versionRows] = await connection.execute('SELECT VERSION() as version');
            log(`   ℹ️  MySQL 版本: ${versionRows[0].version}`, 'blue');

        } catch (error) {
            log(`   ✗ 数据库连接失败: ${error.message}`, 'red');
            issues.push(`数据库连接失败: ${error.message}`);

            if (error.code === 'ECONNREFUSED') {
                issues.push('MySQL 服务可能未运行');
            } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
                issues.push('数据库用户名或密码错误');
            } else if (error.code === 'ER_BAD_DB_ERROR') {
                issues.push('数据库不存在');
            }
        }

        // ==================== 4. 数据库表结构检查 ====================
        if (dbConnected && connection) {
            section('4️⃣ 数据库表结构检查');

            const requiredTables = [
                'user',
                'course',
                'student',
                'homework',
                'homework_submission',
                'attendance',
                'grade',
                'message',
                'course_student'
            ];

            const tableInfo = {};

            for (const table of requiredTables) {
                try {
                    // 检查表是否存在
                    const [rows] = await connection.execute(
                        `SELECT COUNT(*) as count FROM ${table}`
                    );
                    const count = rows[0].count;

                    // 获取表结构
                    const [columns] = await connection.execute(
                        `DESCRIBE ${table}`
                    );

                    tableInfo[table] = {
                        exists: true,
                        count: count,
                        columns: columns.map(col => col.Field)
                    };

                    log(`   ✓ ${table}: ${count} 条记录, ${columns.length} 个字段`, 'green');

                } catch (error) {
                    log(`   ✗ ${table}: 表不存在或无法访问`, 'red');
                    issues.push(`表 ${table} 不存在或无法访问`);
                    tableInfo[table] = { exists: false };
                }
            }

            // ==================== 5. 测试数据残留检查 ====================
            section('5️⃣ 测试数据残留检查');

            const testPrefix = process.env.TEST_DATA_PREFIX || 'test_';
            log(`   测试数据前缀: ${testPrefix}`, 'blue');

            const testDataTables = ['user', 'course', 'student'];
            let totalTestData = 0;

            for (const table of testDataTables) {
                if (tableInfo[table]?.exists) {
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
                        totalTestData += count;

                        if (count > 0) {
                            log(`   ⚠ ${table}: ${count} 条测试数据残留`, 'yellow');
                            warnings.push(`${table} 表中有 ${count} 条测试数据残留`);
                        } else {
                            log(`   ✓ ${table}: 无测试数据残留`, 'green');
                        }
                    } catch (error) {
                        log(`   ✗ ${table}: 无法检查测试数据`, 'red');
                    }
                }
            }

            if (totalTestData > 0) {
                warnings.push(`总共有 ${totalTestData} 条测试数据残留，建议清理`);
            }

            // ==================== 6. 外键约束检查 ====================
            section('6️⃣ 外键约束检查');

            try {
                const [constraints] = await connection.execute(`
                    SELECT 
                        TABLE_NAME,
                        CONSTRAINT_NAME,
                        REFERENCED_TABLE_NAME
                    FROM information_schema.KEY_COLUMN_USAGE
                    WHERE 
                        TABLE_SCHEMA = ? 
                        AND REFERENCED_TABLE_NAME IS NOT NULL
                    ORDER BY TABLE_NAME
                `, [process.env.DB_NAME || 'study_system']);

                if (constraints.length > 0) {
                    log(`   找到 ${constraints.length} 个外键约束:`, 'blue');
                    const constraintMap = {};

                    for (const constraint of constraints) {
                        if (!constraintMap[constraint.TABLE_NAME]) {
                            constraintMap[constraint.TABLE_NAME] = [];
                        }
                        constraintMap[constraint.TABLE_NAME].push(
                            `${constraint.CONSTRAINT_NAME} -> ${constraint.REFERENCED_TABLE_NAME}`
                        );
                    }

                    for (const [table, refs] of Object.entries(constraintMap)) {
                        log(`   ✓ ${table}:`, 'green');
                        refs.forEach(ref => log(`      - ${ref}`, 'blue'));
                    }
                } else {
                    log(`   ⚠ 未找到外键约束`, 'yellow');
                    warnings.push('数据库中未找到外键约束，可能影响数据完整性');
                }
            } catch (error) {
                log(`   ✗ 无法检查外键约束: ${error.message}`, 'red');
            }

            // ==================== 7. 索引检查 ====================
            section('7️⃣ 索引检查');

            const importantIndexes = {
                'user': ['username'],
                'course': ['teacher_id'],
                'student': ['student_id'],
                'homework': ['course_id'],
                'homework_submission': ['homework_id', 'student_id']
            };

            for (const [table, expectedIndexes] of Object.entries(importantIndexes)) {
                if (tableInfo[table]?.exists) {
                    try {
                        const [indexes] = await connection.execute(`SHOW INDEX FROM ${table}`);
                        const indexNames = [...new Set(indexes.map(idx => idx.Column_name))];

                        for (const expectedIndex of expectedIndexes) {
                            if (indexNames.includes(expectedIndex)) {
                                log(`   ✓ ${table}.${expectedIndex}: 索引存在`, 'green');
                            } else {
                                log(`   ⚠ ${table}.${expectedIndex}: 索引缺失`, 'yellow');
                                warnings.push(`${table}.${expectedIndex} 缺少索引，可能影响查询性能`);
                            }
                        }
                    } catch (error) {
                        log(`   ✗ ${table}: 无法检查索引`, 'red');
                    }
                }
            }

            // ==================== 8. 数据完整性检查 ====================
            section('8️⃣ 数据完整性检查');

            // 检查孤立记录
            const integrityChecks = [
                {
                    name: '孤立的课程（教师不存在）',
                    query: `SELECT COUNT(*) as count FROM course c 
                            LEFT JOIN user u ON c.teacher_id = u.id 
                            WHERE u.id IS NULL`
                },
                {
                    name: '孤立的作业（课程不存在）',
                    query: `SELECT COUNT(*) as count FROM homework h 
                            LEFT JOIN course c ON h.course_id = c.id 
                            WHERE c.id IS NULL`
                },
                {
                    name: '孤立的作业提交（作业不存在）',
                    query: `SELECT COUNT(*) as count FROM homework_submission hs 
                            LEFT JOIN homework h ON hs.homework_id = h.id 
                            WHERE h.id IS NULL`
                },
                {
                    name: '孤立的作业提交（学生不存在）',
                    query: `SELECT COUNT(*) as count FROM homework_submission hs 
                            LEFT JOIN student s ON hs.student_id = s.id 
                            WHERE s.id IS NULL`
                }
            ];

            for (const check of integrityChecks) {
                try {
                    const [rows] = await connection.execute(check.query);
                    const count = rows[0].count;

                    if (count > 0) {
                        log(`   ⚠ ${check.name}: ${count} 条`, 'yellow');
                        warnings.push(`发现 ${count} 条${check.name}`);
                    } else {
                        log(`   ✓ ${check.name}: 无`, 'green');
                    }
                } catch (error) {
                    log(`   ⚠ 无法检查: ${check.name}`, 'yellow');
                }
            }
        }

        // ==================== 9. Node.js 和依赖检查 ====================
        section('9️⃣ Node.js 和依赖检查');

        log(`   ℹ️  Node.js 版本: ${process.version}`, 'blue');

        const packageJsonPath = path.join(__dirname, 'package.json');
        if (fs.existsSync(packageJsonPath)) {
            const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
            log(`   ✓ package.json 存在`, 'green');

            const criticalDeps = ['@playwright/test', 'mysql2', 'fast-check', 'dotenv'];
            const installedDeps = { ...packageJson.dependencies, ...packageJson.devDependencies };

            for (const dep of criticalDeps) {
                if (installedDeps[dep]) {
                    log(`   ✓ ${dep}: ${installedDeps[dep]}`, 'green');
                } else {
                    log(`   ✗ ${dep}: 未安装`, 'red');
                    issues.push(`依赖 ${dep} 未安装`);
                }
            }
        } else {
            log(`   ✗ package.json 不存在`, 'red');
            issues.push('package.json 文件不存在');
        }

        // ==================== 10. Playwright 配置检查 ====================
        section('🔟 Playwright 配置检查');

        const playwrightConfigPath = path.join(__dirname, '..', 'playwright.config.ts');
        if (fs.existsSync(playwrightConfigPath)) {
            log(`   ✓ playwright.config.ts 存在`, 'green');
            const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

            // 检查关键配置
            if (configContent.includes('testDir')) {
                log(`   ✓ testDir 配置存在`, 'green');
            } else {
                log(`   ⚠ testDir 配置缺失`, 'yellow');
            }

            if (configContent.includes('reporter')) {
                log(`   ✓ reporter 配置存在`, 'green');
            } else {
                log(`   ⚠ reporter 配置缺失`, 'yellow');
            }
        } else {
            log(`   ✗ playwright.config.ts 不存在`, 'red');
            issues.push('Playwright 配置文件不存在');
        }

        // ==================== 总结 ====================
        section('📊 诊断总结');

        console.log();
        if (issues.length === 0) {
            log('✅ 未发现严重问题！', 'green');
        } else {
            log(`❌ 发现 ${issues.length} 个严重问题:`, 'red');
            issues.forEach((issue, index) => {
                log(`   ${index + 1}. ${issue}`, 'red');
            });
        }

        console.log();
        if (warnings.length === 0) {
            log('✅ 未发现警告！', 'green');
        } else {
            log(`⚠️  发现 ${warnings.length} 个警告:`, 'yellow');
            warnings.forEach((warning, index) => {
                log(`   ${index + 1}. ${warning}`, 'yellow');
            });
        }

        // ==================== 建议 ====================
        section('💡 建议');

        if (issues.length > 0) {
            console.log();
            log('请先解决以下严重问题:', 'bright');

            if (issues.some(i => i.includes('数据库连接失败'))) {
                console.log('\n📌 数据库连接问题:');
                console.log('   1. 检查 MySQL 服务是否运行: net start | findstr MySQL');
                console.log('   2. 启动 MySQL: net start MySQL80');
                console.log('   3. 验证连接参数: mysql -h localhost -P 3306 -u root -p');
            }

            if (issues.some(i => i.includes('表') && i.includes('不存在'))) {
                console.log('\n📌 数据库表缺失:');
                console.log('   1. 运行 Flyway 迁移: cd backend && mvn flyway:migrate');
                console.log('   2. 或手动执行 SQL 脚本');
            }

            if (issues.some(i => i.includes('环境变量'))) {
                console.log('\n📌 环境变量配置:');
                console.log('   1. 检查 e2e-tests/.env 文件');
                console.log('   2. 参考 .env.example 配置所有必需变量');
            }
        }

        if (warnings.length > 0 && warnings.some(w => w.includes('测试数据残留'))) {
            console.log('\n📌 清理测试数据:');
            console.log('   运行清理脚本: node e2e-tests/test-cleanup-verification.js');
            console.log('   或手动清理: DELETE FROM user WHERE username LIKE \'test_%\';');
        }

        console.log();
        log('诊断完成！', 'bright');
        console.log();

        // 返回状态码
        if (issues.length > 0) {
            process.exit(1);
        } else if (warnings.length > 0) {
            process.exit(2);
        } else {
            process.exit(0);
        }

    } catch (error) {
        console.error('\n❌ 诊断过程出错:', error);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// 运行诊断
diagnoseEnvironment().catch(error => {
    console.error('诊断失败:', error);
    process.exit(1);
});
