# 快速课程 E2E 测试指南

## 概述

本文档提供快速课程端到端（E2E）测试的完整指南，包括如何运行测试、如何调试失败、如何添加新测试，以及测试数据管理的最佳实践。

## 目录

- [测试架构](#测试架构)
- [运行测试](#运行测试)
- [测试类型](#测试类型)
- [测试数据管理](#测试数据管理)
- [调试失败的测试](#调试失败的测试)
- [添加新测试](#添加新测试)
- [最佳实践](#最佳实践)

## 测试架构

快速课程 E2E 测试基于以下技术栈：

- **UI 自动化**: Playwright
- **属性测试**: fast-check
- **数据库**: MySQL 8
- **语言**: TypeScript
- **测试框架**: Playwright Test

### 测试文件组织

```
e2e-tests/
├── tests/
│   └── quick-course/
│       ├── quick-course-real-data.spec.ts              # 功能测试
│       ├── quick-course-crud-roundtrip-pbt.spec.ts     # CRUD 往返属性测试
│       ├── quick-course-list-consistency-pbt.spec.ts   # 列表一致性属性测试
│       ├── quick-course-details-consistency-pbt.spec.ts # 详情一致性属性测试
│       ├── quick-course-student-enrollment-pbt.spec.ts  # 学生注册属性测试
│       ├── quick-course-code-uniqueness-pbt.spec.ts    # 课程代码唯一性测试
│       └── quick-course-publish-status-pbt.spec.ts     # 发布状态属性测试
├── helpers/
│   └── quick-course/
│       ├── quick-course-test-helper.ts                 # 测试辅助类
│       ├── course-data-generator.ts                    # 数据生成器
│       ├── test-data-extensions.ts                     # 数据管理扩展
│       └── course-consistency-validator.ts             # 一致性验证器
└── fixtures/
    └── quick-course/                                   # 测试数据
```

## 运行测试

### 运行所有快速课程测试

```bash
cd e2e-tests
npx playwright test tests/quick-course/
```

### 运行特定测试文件

```bash
# 运行功能测试
npx playwright test tests/quick-course/quick-course-real-data.spec.ts

# 运行属性测试
npx playwright test tests/quick-course/quick-course-crud-roundtrip-pbt.spec.ts
```

### 运行特定测试用例

```bash
npx playwright test tests/quick-course/quick-course-real-data.spec.ts -g "课程创建"
```

### 使用不同浏览器运行

```bash
# 使用 Chrome
npx playwright test tests/quick-course/ --project=chrome

# 使用 Firefox
npx playwright test tests/quick-course/ --project=firefox

# 使用 WebKit
npx playwright test tests/quick-course/ --project=webkit
```

### 调试模式运行

```bash
# 使用 headed 模式（显示浏览器）
npx playwright test tests/quick-course/ --headed

# 使用调试模式
npx playwright test tests/quick-course/ --debug
```

### 查看测试报告

```bash
# 生成并打开 HTML 报告
npx playwright show-report e2e-tests/reports/html
```

## 测试类型

### 1. 功能测试 (Functional Tests)

功能测试验证快速课程的核心功能是否正常工作。

**文件**: `quick-course-real-data.spec.ts`

**测试内容**:
- 课程创建功能
- 课程列表显示
- 课程详情显示
- 课程更新功能
- 课程删除功能
- 学生管理功能
- 课程发布功能

**运行**:
```bash
npx playwright test tests/quick-course/quick-course-real-data.spec.ts
```

### 2. 属性测试 (Property-Based Tests)

属性测试使用 fast-check 生成随机测试数据，验证通用正确性属性。

**文件**: `*-pbt.spec.ts`

**测试属性**:
- **Property 1**: 课程 CRUD 完整往返一致性
- **Property 2**: 课程列表与数据库完全一致性
- **Property 3**: 课程详情与数据库完全一致性
- **Property 4-7**: 学生注册相关属性
- **Property 8**: 课程代码全局唯一性
- **Property 9**: 课程发布状态往返一致性

**运行所有属性测试**:
```bash
npx playwright test tests/quick-course/ --grep "@pbt"
```

**运行特定属性测试**:
```bash
npx playwright test tests/quick-course/quick-course-list-consistency-pbt.spec.ts
```

## 测试数据管理

### TestDataManager

`TestDataManager` 负责创建、管理和清理测试数据。

**使用示例**:

```typescript
import { TestDataManager } from '../../helpers/test-data-manager';
import { QuickCourseTestDataExtensions } from '../../helpers/quick-course';

// 初始化
const testDataManager = new TestDataManager();
await testDataManager.initialize();

const dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

// 创建测试教师
const teacherId = await dataExtensions.createTestTeacher();

// 创建测试课程
const courseId = await dataExtensions.createTestCourse({
    name: '测试课程',
    teacher_id: teacherId
});

// 清理数据
await dataExtensions.cleanupTeacher(teacherId);
await testDataManager.close();
```

### 数据隔离

每个测试必须使用独立的测试数据，确保测试之间不会相互干扰：

```typescript
test('我的测试', async ({ page }) => {
    let testDataManager: TestDataManager | null = null;
    
    try {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
        
        // 创建独立的测试数据
        const teacherId = await dataExtensions.createTestTeacher();
        
        // 执行测试...
        
    } finally {
        // 确保清理数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    }
});
```

### 自动清理

所有测试必须使用 `try-finally` 确保测试数据总是被清理，即使测试失败：

```typescript
try {
    // 测试逻辑
} finally {
    // 清理数据
    await dataExtensions.cleanupTeacher(teacherId);
    await testDataManager.close();
}
```

## 调试失败的测试

### 1. 查看测试输出

测试失败时，Playwright 会提供详细的错误信息：

```bash
npx playwright test tests/quick-course/quick-course-real-data.spec.ts --reporter=list
```

### 2. 查看截图和视频

失败的测试会自动生成截图和视频：

```
e2e-tests/test-results/
├── screenshots/
└── videos/
```

### 3. 使用调试模式

```bash
# 逐步调试
npx playwright test tests/quick-course/quick-course-real-data.spec.ts --debug

# 使用 Playwright Inspector
PWDEBUG=1 npx playwright test tests/quick-course/quick-course-real-data.spec.ts
```

### 4. 查看数据库状态

如果测试失败，可以直接查询数据库验证数据：

```bash
# 连接到 MySQL
mysql -u root -p study_system

# 查询课程
SELECT * FROM course WHERE name LIKE '%测试%';

# 查询学生注册
SELECT * FROM course_student WHERE course_id = ?;
```

### 5. 属性测试失败

属性测试失败时，fast-check 会提供导致失败的具体输入：

```
Error: Property failed after 15 tests
Counterexample: [{"courseCount": 5}]
```

使用这个输入重现问题：

```typescript
test('重现失败', async ({ page }) => {
    const courseCount = 5; // 使用失败的输入
    // 重现测试逻辑...
});
```

## 添加新测试

### 1. 添加功能测试

在 `quick-course-real-data.spec.ts` 中添加新的测试用例：

```typescript
test('新功能测试', async ({ page }) => {
    let testDataManager: TestDataManager | null = null;
    let db: DatabaseHelper | null = null;
    
    try {
        // 初始化
        db = new DatabaseHelper();
        await db.connect();
        
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
        
        // 创建测试数据
        // ...
        
        // 执行测试
        // ...
        
        // 验证结果
        // ...
        
    } finally {
        // 清理
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
        if (db) await db.disconnect();
    }
});
```

### 2. 添加属性测试

创建新的 PBT 文件或在现有文件中添加：

```typescript
/**
 * Feature: quick-course-e2e-testing, Property N: [属性描述]
 * 
 * **Validates: Requirements X.Y**
 */
test('Property N: [属性描述]', async ({ page }) => {
    await fc.assert(
        fc.asyncProperty(
            fc.integer({ min: 1, max: 10 }), // 生成随机数据
            async (testData) => {
                // 测试逻辑
                return true;
            }
        ),
        { numRuns: 50, verbose: true }
    );
});
```

### 3. 添加辅助方法

在 `QuickCourseTestHelper` 中添加新的辅助方法：

```typescript
// e2e-tests/helpers/quick-course/quick-course-test-helper.ts

async myNewHelper(param: string): Promise<void> {
    // 实现辅助逻辑
}
```

## 最佳实践

### 1. 测试独立性

- 每个测试应该能够独立运行
- 不依赖其他测试的执行顺序或结果
- 使用独立的测试数据

### 2. 数据清理

- 始终使用 `try-finally` 确保数据清理
- 清理顺序：关联数据 → 主数据
- 即使测试失败也要清理数据

### 3. 断言清晰

- 使用描述性的断言消息
- 验证关键字段而不是所有字段
- 使用 `expect` 而不是 `assert`

```typescript
// 好的断言
expect(course.name).toContain('测试课程');
expect(course.status).toBe('PUBLISHED');

// 避免
expect(course).toEqual(expectedCourse); // 太严格
```

### 4. 等待策略

- 使用 Playwright 的自动等待
- 避免使用固定的 `setTimeout`
- 使用 `waitForLoadState` 等待页面加载

```typescript
// 好的等待
await page.waitForLoadState('networkidle');
await page.waitForSelector('.course-card');

// 避免
await page.waitForTimeout(5000); // 固定等待
```

### 5. 错误处理

- 捕获并记录所有错误
- 提供详细的调试信息
- 使用有意义的错误消息

```typescript
try {
    const course = await quickCourseHelper.getCourseById(courseId);
    expect(course).toBeTruthy();
} catch (error) {
    console.error(`Failed to get course ${courseId}:`, error);
    throw error;
}
```

### 6. 属性测试配置

- 使用适当的迭代次数（50-100次）
- 使用 `verbose: true` 查看详细输出
- 记录失败的输入以便重现

```typescript
await fc.assert(
    fc.asyncProperty(/* ... */),
    {
        numRuns: 50,
        verbose: true,
        endOnFailure: true
    }
);
```

### 7. 性能优化

- 避免不必要的数据库查询
- 使用批量操作
- 复用数据库连接

```typescript
// 好的做法
const courses = await quickCourseHelper.getCourseList(teacherId);

// 避免
for (const courseId of courseIds) {
    const course = await quickCourseHelper.getCourseById(courseId);
}
```

## 常见问题

### Q: 测试失败但本地运行正常？

A: 检查以下几点：
1. 数据库状态是否一致
2. 是否有残留的测试数据
3. 环境变量是否正确配置
4. 浏览器版本是否一致

### Q: 属性测试偶尔失败？

A: 这可能是真正的 bug！
1. 记录失败的输入
2. 使用该输入重现问题
3. 分析是测试问题还是代码问题

### Q: 测试数据没有被清理？

A: 确保：
1. 使用 `try-finally` 块
2. 调用 `cleanupAllTestData()`
3. 检查清理方法的实现

### Q: 如何加速测试执行？

A: 可以：
1. 并行运行测试（使用 workers）
2. 减少属性测试的迭代次数（开发时）
3. 使用更快的浏览器（Chrome）
4. 跳过不必要的等待

## 相关文档

- [Playwright 文档](https://playwright.dev/)
- [fast-check 文档](https://fast-check.dev/)
- [测试数据管理器文档](./helpers/test-data-manager.ts)
- [快速课程测试辅助类文档](./helpers/quick-course/quick-course-test-helper.ts)

## 联系和支持

如有问题或建议，请联系测试团队或提交 Issue。
