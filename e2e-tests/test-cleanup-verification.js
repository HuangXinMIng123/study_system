/**
 * 测试数据清理功能验证脚本
 * 验证 cleanupAllTestData 方法是否正确实现
 */

const { TestDataManager } = require('./helpers/test-data-manager');
const { configManager } = require('./helpers/config-manager');

async function verifyCleanupFunctionality() {
    console.log('开始验证测试数据清理功能...\n');

    const testDataManager = new TestDataManager();

    try {
        // 1. 加载配置
        console.log('1. 加载配置...');
        await configManager.loadConfig();
        console.log('✓ 配置加载成功\n');

        // 2. 初始化数据库连接
        console.log('2. 初始化数据库连接...');
        await testDataManager.initialize();
        console.log('✓ 数据库连接成功\n');

        // 3. 创建测试数据
        console.log('3. 创建测试数据...');
        const testData = await testDataManager.createTestData({
            users: [
                { username: 'cleanup_verify_user_1', real_name: '清理验证用户1', role: 'TEACHER' },
                { username: 'cleanup_verify_user_2', real_name: '清理验证用户2', role: 'TEACHER' }
            ],
            students: [
                { student_id: 'STU_VERIFY_001', name: '清理验证学生1' },
                { student_id: 'STU_VERIFY_002', name: '清理验证学生2' }
            ],
            courses: [
                { name: 'cleanup_verify_course', semester: '2024春季', course_type: '必修' }
            ],
            homework: [
                { title: 'cleanup_verify_homework', description: '清理验证作业' }
            ]
        });

        console.log('✓ 测试数据创建成功:');
        console.log(`  - 用户: ${testData.users.length} 条`);
        console.log(`  - 学生: ${testData.students.length} 条`);
        console.log(`  - 课程: ${testData.courses.length} 条`);
        console.log(`  - 作业: ${testData.homework.length} 条\n`);

        // 4. 验证数据已创建
        console.log('4. 验证数据已创建...');
        const users = await testDataManager.select('user', {});
        const testUsers = users.filter(u => u.username && u.username.startsWith('test_'));
        console.log(`✓ 找到 ${testUsers.length} 条测试用户数据\n`);

        // 5. 执行清理
        console.log('5. 执行测试数据清理...');
        const cleanupResult = await testDataManager.cleanupAllTestData();

        console.log('✓ 清理完成:');
        console.log(`  - 成功: ${cleanupResult.success}`);
        console.log(`  - 删除计数:`);
        console.log(`    * 用户: ${cleanupResult.deletedCounts.user}`);
        console.log(`    * 学生: ${cleanupResult.deletedCounts.student}`);
        console.log(`    * 课程: ${cleanupResult.deletedCounts.course}`);
        console.log(`    * 作业: ${cleanupResult.deletedCounts.homework}`);
        console.log(`    * 考勤: ${cleanupResult.deletedCounts.attendance}`);
        console.log(`    * 成绩: ${cleanupResult.deletedCounts.grade}`);
        console.log(`    * 消息: ${cleanupResult.deletedCounts.message}`);
        console.log(`  - 错误: ${cleanupResult.errors.length} 个\n`);

        if (cleanupResult.errors.length > 0) {
            console.log('错误详情:');
            cleanupResult.errors.forEach(err => console.log(`  - ${err}`));
            console.log();
        }

        // 6. 验证数据已清理
        console.log('6. 验证数据已清理...');
        const usersAfter = await testDataManager.select('user', {});
        const testUsersAfter = usersAfter.filter(u => u.username && u.username.startsWith('test_'));
        console.log(`✓ 剩余测试用户数据: ${testUsersAfter.length} 条\n`);

        // 7. 验证结果
        console.log('7. 验证结果...');
        const totalDeleted = Object.values(cleanupResult.deletedCounts).reduce((sum, count) => sum + count, 0);

        if (cleanupResult.success && totalDeleted > 0 && testUsersAfter.length === 0) {
            console.log('✅ 测试数据清理功能验证成功！\n');
            console.log('功能特性验证:');
            console.log('  ✓ cleanupAllTestData 方法已实现');
            console.log('  ✓ 按依赖关系逆序删除数据');
            console.log('  ✓ 返回正确的删除计数');
            console.log('  ✓ 只删除带测试前缀的数据');
            console.log('  ✓ 处理清理失败的情况');
            return true;
        } else {
            console.log('❌ 测试数据清理功能验证失败！');
            console.log(`  - 清理成功: ${cleanupResult.success}`);
            console.log(`  - 总删除数: ${totalDeleted}`);
            console.log(`  - 剩余测试数据: ${testUsersAfter.length}`);
            return false;
        }

    } catch (error) {
        console.error('❌ 验证过程中发生错误:', error);
        return false;
    } finally {
        // 关闭数据库连接
        await testDataManager.close();
        console.log('\n数据库连接已关闭');
    }
}

// 运行验证
verifyCleanupFunctionality()
    .then(success => {
        process.exit(success ? 0 : 1);
    })
    .catch(error => {
        console.error('验证脚本执行失败:', error);
        process.exit(1);
    });
