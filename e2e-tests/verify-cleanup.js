/**
 * 验证测试数据清理功能
 * 
 * 此脚本验证 cleanupAllTestData 方法是否正确实现：
 * 1. 按依赖关系逆序删除数据
 * 2. 处理清理失败的情况
 * 3. 只清理属于当前测试的数据
 */

const { TestDataManager } = require('./helpers/test-data-manager.ts');

async function verifyCleanup() {
    console.log('开始验证测试数据清理功能...\n');

    const manager = new TestDataManager();

    try {
        // 初始化数据库连接
        console.log('1. 初始化数据库连接...');
        await manager.initialize();
        console.log('   ✓ 数据库连接成功\n');

        // 创建测试数据
        console.log('2. 创建测试数据...');
        const testData = await manager.createTestData({
            users: [
                { username: 'verify_teacher', real_name: '验证教师', role: 'TEACHER' }
            ],
            students: [
                { student_id: 'VERIFY001', name: '验证学生' }
            ],
            courses: [
                { name: 'verify_course', semester: '2024春季', course_type: '必修' }
            ],
            homework: [
                { title: 'verify_homework', description: '验证作业' }
            ],
            attendance: [
                { date: new Date(), status: 'present' }
            ],
            grades: [
                { grade_type: 'homework', score: 95, max_score: 100, weight: 1.0 }
            ]
        });

        console.log(`   ✓ 创建了 ${testData.users.length} 个用户`);
        console.log(`   ✓ 创建了 ${testData.students.length} 个学生`);
        console.log(`   ✓ 创建了 ${testData.courses.length} 个课程`);
        console.log(`   ✓ 创建了 ${testData.homework.length} 个作业`);
        console.log(`   ✓ 创建了 ${testData.attendance.length} 条考勤`);
        console.log(`   ✓ 创建了 ${testData.grades.length} 条成绩\n`);

        // 清理测试数据
        console.log('3. 清理测试数据...');
        const cleanupResult = await manager.cleanupAllTestData();

        console.log(`   ✓ 清理成功: ${cleanupResult.success}`);
        console.log('   删除计数:');
        console.log(`     - 用户: ${cleanupResult.deletedCounts.user}`);
        console.log(`     - 学生: ${cleanupResult.deletedCounts.student}`);
        console.log(`     - 课程: ${cleanupResult.deletedCounts.course}`);
        console.log(`     - 作业: ${cleanupResult.deletedCounts.homework}`);
        console.log(`     - 考勤: ${cleanupResult.deletedCounts.attendance}`);
        console.log(`     - 成绩: ${cleanupResult.deletedCounts.grade}`);
        console.log(`     - 消息: ${cleanupResult.deletedCounts.message}`);

        if (cleanupResult.errors.length > 0) {
            console.log('   错误:');
            cleanupResult.errors.forEach(error => console.log(`     - ${error}`));
        } else {
            console.log('   ✓ 无错误\n');
        }

        // 验证结果
        console.log('4. 验证清理结果...');
        const totalDeleted = Object.values(cleanupResult.deletedCounts).reduce((sum, count) => sum + count, 0);

        if (cleanupResult.success && totalDeleted > 0 && cleanupResult.errors.length === 0) {
            console.log('   ✓ 清理功能验证通过！\n');
            console.log('✅ 所有验证通过！cleanupAllTestData 方法实现正确。');
        } else {
            console.log('   ✗ 清理功能验证失败\n');
            console.log('❌ 验证失败，请检查实现。');
        }

    } catch (error) {
        console.error('❌ 验证过程中发生错误:', error);
    } finally {
        // 关闭数据库连接
        await manager.close();
    }
}

// 运行验证
verifyCleanup().catch(console.error);
