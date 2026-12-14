# TestDataManager 修复总结

## 修复日期
2024年（当前）

## 问题描述

在审查 TestDataManager 实现时，发现缺少对 `homework_submission` 表的完整支持。这导致：

1. 无法创建作业提交测试数据
2. 清理测试数据时无法删除作业提交记录
3. 可能导致外键约束错误和数据残留

## 修复内容

### 1. 添加 HomeworkSubmissionData 接口

```typescript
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
```

### 2. 更新 TestDataSpec 和 TestDataResult

添加 `homeworkSubmissions` 字段：

```typescript
export interface TestDataSpec {
    // ... 其他字段
    homeworkSubmissions?: Partial<HomeworkSubmissionData>[];
}

export interface TestDataResult {
    // ... 其他字段
    homeworkSubmissions: HomeworkSubmissionData[];
}
```

### 3. 更新 DataType 类型

添加 `'homeworkSubmission'` 类型：

```typescript
export type DataType = 'user' | 'course' | 'student' | 'homework' | 'homeworkSubmission' | 'attendance' | 'grade' | 'message';
```

### 4. 实现 createHomeworkSubmissions 方法

```typescript
private async createHomeworkSubmissions(
    submissionsSpec: Partial<HomeworkSubmissionData>[],
    homework: HomeworkData[],
    students: StudentData[]
): Promise<HomeworkSubmissionData[]>
```

功能：
- 批量创建作业提交记录
- 处理外键关系（homework_id, student_id）
- 自动设置默认值（提交时间、状态等）
- 支持自定义提交内容、分数、反馈等

### 5. 更新 createTestData 方法

在数据创建流程中添加作业提交创建步骤：

```typescript
// 5. 创建作业提交（依赖作业和学生）
if (spec.homeworkSubmissions && spec.homeworkSubmissions.length > 0) {
    result.homeworkSubmissions = await this.createHomeworkSubmissions(
        spec.homeworkSubmissions, 
        result.homework, 
        result.students
    );
}
```

### 6. 更新 cleanupAllTestData 方法

在清理流程中添加作业提交清理步骤（在作业之前）：

```typescript
// 5. 删除作业提交（依赖作业和学生）
try {
    const deletedSubmissions = await this.cleanupTestDataByType('homeworkSubmission');
    result.deletedCounts.homeworkSubmission = deletedSubmissions;
} catch (error) {
    result.success = false;
    result.errors.push(`清理作业提交数据失败: ${error}`);
}
```

### 7. 更新 getTableName 方法

添加表名映射：

```typescript
'homeworkSubmission': 'homework_submission'
```

### 8. 添加静态辅助方法

```typescript
static generateHomeworkSubmission(
    homeworkId: number, 
    studentId: number, 
    overrides: Partial<HomeworkSubmissionData> = {}
): HomeworkSubmissionData
```

## 使用示例

### 创建作业提交测试数据

```typescript
const testData = await testDataManager.createTestData({
    users: [{
        username: 'test_teacher',
        real_name: '测试教师',
        role: 'TEACHER'
    }],
    students: [{
        student_id: 'STU001',
        name: '测试学生'
    }],
    courses: [{
        name: '测试课程',
        semester: '2024春季',
        course_type: '必修'
    }],
    homework: [{
        title: '测试作业',
        total_score: 100
    }],
    homeworkSubmissions: [{
        content: '学生提交的作业内容',
        status: 'SUBMITTED'
    }]
});

// 访问创建的作业提交
console.log(testData.homeworkSubmissions[0]);
```

### 使用静态方法生成数据

```typescript
const submission = TestDataManager.generateHomeworkSubmission(
    homeworkId,
    studentId,
    {
        content: '自定义提交内容',
        score: 95,
        feedback: '做得很好！',
        status: 'GRADED'
    }
);

const submissionId = await testDataManager.insert('homework_submission', submission);
```

### 清理测试数据

```typescript
// 自动清理所有测试数据，包括作业提交
const result = await testDataManager.cleanupAllTestData();
console.log(`清理了 ${result.deletedCounts.homeworkSubmission} 条作业提交记录`);
```

## 依赖关系

作业提交的依赖关系：

```
homework_submission
├── homework_id → homework.id
└── student_id → student.id
```

清理顺序（逆序）：

1. homework_submission（最先删除）
2. homework
3. course
4. student
5. user

## 测试验证

修复后，以下测试应该能够正常运行：

1. `homework-real-data.spec.ts` - 作业管理真实数据测试
2. `homework-crud-roundtrip-pbt.spec.ts` - 作业 CRUD 往返一致性测试
3. `homework-status-consistency-pbt.spec.ts` - 作业状态一致性测试
4. `homework-timestamp-consistency-pbt.spec.ts` - 作业时间戳一致性测试

## 影响范围

### 受益的测试文件

- `e2e-tests/tests/homework-real-data.spec.ts`
- `e2e-tests/tests/homework-*.spec.ts`
- 所有需要创建作业提交的测试

### 需要更新的测试

如果有测试直接使用 `insert` 方法创建 homework_submission，建议更新为使用 `createTestData` 方法，以获得更好的数据管理和自动清理。

## 后续改进建议

1. **添加更多验证**
   - 验证作业提交的状态转换（SUBMITTED → GRADED → RETURNED）
   - 验证分数范围（0-total_score）
   - 验证提交时间不能晚于截止时间

2. **添加批量操作方法**
   - `generateHomeworkSubmissions(count, homeworkId, studentIds)` - 批量生成提交

3. **添加查询辅助方法**
   - `getSubmissionsByHomework(homeworkId)` - 获取作业的所有提交
   - `getSubmissionsByStudent(studentId)` - 获取学生的所有提交
   - `getGradedSubmissions()` - 获取已批改的提交

4. **添加统计方法**
   - `getSubmissionStats(homeworkId)` - 获取作业提交统计
   - `getAverageScore(homeworkId)` - 获取作业平均分

## 相关文件

- `e2e-tests/helpers/test-data-manager.ts` - 主要修改文件
- `backend/src/main/resources/db/migration/V2__Create_student_and_homework_tables.sql` - 数据库表结构
- `e2e-tests/tests/homework-real-data.spec.ts` - 使用示例

## 验证清单

- [x] 添加 HomeworkSubmissionData 接口
- [x] 更新 TestDataSpec 和 TestDataResult
- [x] 更新 DataType 类型
- [x] 实现 createHomeworkSubmissions 方法
- [x] 更新 createTestData 方法
- [x] 更新 cleanupAllTestData 方法
- [x] 更新 getTableName 方法
- [x] 添加 generateHomeworkSubmission 静态方法
- [ ] 运行测试验证修复
- [ ] 更新相关测试文件使用新功能

## 总结

此修复完善了 TestDataManager 对 homework_submission 表的支持，使其能够：

1. ✅ 创建作业提交测试数据
2. ✅ 自动处理外键关系
3. ✅ 正确清理测试数据
4. ✅ 避免外键约束错误
5. ✅ 提供便捷的静态辅助方法

这将显著改善作业管理相关测试的可靠性和可维护性。
