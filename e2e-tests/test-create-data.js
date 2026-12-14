/**
 * 简单测试脚本 - 验证 createTestData 功能
 */

const { TestDataManager } = require('./helpers/test-data-manager.ts');

async function testCreateTestData() {
    console.log('开始测试 createTestData 功能...\n');

    const manager = new TestDataManager();

    try {
        // 初始化数据库连接
        console.log('1. 初始化数据库连接...');
        await manager.initialize();
        console.log('✓ 数据库连接成功\n');

        // 测试创建数据
        console.log('2. 创建测试数据...');
        const testDataSpec = {
            users: [
                { username: 'test_teacher', real_name: '测试教师', role: 'TEACHER' },
                { username: 'test_student_user', real_name: '测试学生用户', role: 'STUDENT' }
            ],
            students: [
                { student_id: 'STU001', name: '学生1', email: 'student1@test.com' },
                { student_id: 'STU002', name: '学生2', email: 'student2@test.com' }
            ],
            courses: [
                { name: '测试课程1', semester: '2024春季', course_type: '必修' }
            ],
            homework: [
                { title: '测试作业1', description: '这是测试作业' }
            ]
        };

        const result = await manager.createTestData(testDataSpec);

        console.log('✓ 测试数据创建成功');
        console.log(`  - 创建用户: ${result.users.length} 个`);
        console.log(`  - 创建学生: ${result.students.length} 个`);
        console.log(`  - 创建课程: ${result.courses.length} 个`);
        console.log(`  - 创建作业: ${result.homework.length} 个\n`);

        // 验证数据
        console.log('3. 验证创建的数据...');

        // 验证用户
        for (const user of result.users) {
            console.log(`  ✓ 用户 ${user.id}: ${user.username} (${user.real_name})`);
            if (!user.username.startsWith('test_')) {
                throw new Error(`用户名应该有 test_ 前缀: ${user.username}`);
            }
        }

        // 验证学生
        for (const student of result.students) {
            console.log(`  ✓ 学生 ${student.id}: ${student.student_id} (${student.name})`);
            if (!student.student_id.startsWith('test_')) {
                throw new Error(`学号应该有 test_ 前缀: ${student.student_id}`);
            }
        }

        // 验证课程
        for (const course of result.courses) {
            console.log(`  ✓ 课程 ${course.id}: ${course.name}`);
            if (!course.name.startsWith('test_')) {
                throw new Error(`课程名应该有 test_ 前缀: ${course.name}`);
            }
            if (!course.teacher_id) {
                throw new Error(`课程应该有 teacher_id`);
            }
        }

        // 验证作业
        for (const hw of result.homework) {
            console.log(`  ✓ 作业 ${hw.id}: ${hw.title}`);
            if (!hw.course_id) {
                throw new Error(`作业应该有 course_id`);
            }
        }

        console.log('\n4. 清理测试数据...');
        // 按依赖关系逆序删除
        for (const hw of result.homework) {
            await manager.delete('homework', hw.id);
        }
        for (const course of result.courses) {
            await manager.delete('course', course.id);
        }
        for (const student of result.students) {
            await manager.delete('student', student.id);
        }
        for (const user of result.users) {
            await manager.delete('user', user.id);
        }
        console.log('✓ 测试数据清理完成\n');

        console.log('✅ 所有测试通过！');

    } catch (error) {
        console.error('\n❌ 测试失败:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        await manager.close();
    }
}

testCreateTestData();
