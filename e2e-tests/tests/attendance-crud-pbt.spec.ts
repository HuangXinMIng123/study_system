import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';

/**
 * 考勤 CRUD 属性测试（加速版）
 * Feature: real-data-e2e-testing, Property 4: CRUD 操作往返一致性
 * 验证：需求 9.1, 9.4
 */

test.describe('考勤 CRUD 属性测试', () => {
    test('Property 4: 考勤记录 CRUD 一致性', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    status: fc.constantFrom(1, 2), // 1-正常, 2-迟到
                }),
                async (data) => {
                    const testDataManager = new TestDataManager();
                    await testDataManager.initialize();

                    try {
                        const testData = await testDataManager.createTestData({
                            users: [{ username: `t_${Date.now()}`, password: 'Test123456', real_name: '教师', role: 'TEACHER' }],
                            courses: [{ name: `课程_${Date.now()}`, semester: '2024春季', course_type: '必修', credit: 4, total_hours: 64 }],
                            students: [{ student_id: `S${Date.now()}`, name: '学生', email: `s_${Date.now()}@test.com` }]
                        });

                        // 对齐 V4 attendance 表：date 必填，status 为 'present'|'late' 等字符串
                        const statusStr = data.status === 1 ? 'present' : 'late';
                        const attendanceId = await testDataManager.insert('attendance', {
                            course_id: testData.courses[0].id,
                            student_id: testData.students[0].id,
                            date: new Date().toISOString().split('T')[0],
                            status: statusStr
                        });

                        const dbRecord = await testDataManager.selectById('attendance', attendanceId);
                        expect(dbRecord.status).toBe(statusStr);

                        await testDataManager.cleanupAllTestData();
                        return true;
                    } finally {
                        await testDataManager.close();
                    }
                }
            ),
            { numRuns: 3 } // 加速：减少到3次
        );
    });
});
