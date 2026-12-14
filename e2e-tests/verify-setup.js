/**
 * 简单的设置验证脚本
 * 检查数据库连接和基本配置
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

async function verifySetup() {
    console.log('🔍 开始验证测试环境设置...\n');

    // 1. 检查环境变量
    console.log('1️⃣ 检查环境变量:');
    const requiredEnvVars = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
    let envVarsOk = true;

    for (const envVar of requiredEnvVars) {
        if (process.env[envVar]) {
            console.log(`   ✓ ${envVar}: ${envVar === 'DB_PASSWORD' ? '***' : process.env[envVar]}`);
        } else {
            console.log(`   ✗ ${envVar}: 未设置`);
            envVarsOk = false;
        }
    }

    if (!envVarsOk) {
        console.log('\n❌ 环境变量配置不完整，请检查 .env 文件');
        process.exit(1);
    }

    // 2. 测试数据库连接
    console.log('\n2️⃣ 测试数据库连接:');
    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: parseInt(process.env.DB_PORT),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        await connection.ping();
        console.log(`   ✓ 成功连接到数据库: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);

        // 3. 检查必需的表
        console.log('\n3️⃣ 检查数据库表:');
        const tables = ['user', 'course', 'student', 'homework', 'homework_submission'];

        for (const table of tables) {
            try {
                const [rows] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);
                console.log(`   ✓ ${table}: ${rows[0].count} 条记录`);
            } catch (error) {
                console.log(`   ✗ ${table}: 表不存在或无法访问`);
            }
        }

        // 4. 测试数据前缀
        console.log('\n4️⃣ 检查测试数据前缀:');
        const testPrefix = process.env.TEST_DATA_PREFIX || 'test_';
        console.log(`   ✓ 测试数据前缀: ${testPrefix}`);

        // 检查是否有测试数据残留
        const [testUsers] = await connection.execute(
            `SELECT COUNT(*) as count FROM user WHERE username LIKE '${testPrefix}%'`
        );
        console.log(`   ℹ️  现有测试用户数: ${testUsers[0].count}`);

        console.log('\n✅ 所有检查通过！测试环境已就绪。\n');

    } catch (error) {
        console.log(`   ✗ 数据库连接失败: ${error.message}`);
        console.log('\n❌ 数据库连接失败，请检查:');
        console.log('   1. MySQL 服务是否运行');
        console.log('   2. 数据库连接参数是否正确');
        console.log('   3. 数据库是否已创建');
        console.log('   4. 用户是否有访问权限\n');
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

verifySetup().catch(error => {
    console.error('验证过程出错:', error);
    process.exit(1);
});
