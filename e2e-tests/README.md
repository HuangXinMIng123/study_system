# 教师端智慧教学系统 - 端到端自动化测试

## 概述

本测试套件使用 Playwright 框架对教师端智慧教学系统进行全面的端到端自动化测试。测试使用**真实数据库数据**而非模拟数据，确保前后端集成的完整性验证。测试覆盖所有核心功能模块，支持多浏览器和移动设备测试，并生成详细的测试报告。

### 测试方法

- ✅ **真实数据测试**：使用 TestDataManager 在数据库中创建和管理测试数据
- ✅ **数据一致性验证**：使用 DataConsistencyValidator 验证 UI 与数据库的一致性
- ✅ **属性测试**：使用 fast-check 进行基于属性的测试，验证通用正确性属性
- ✅ **自动清理**：测试完成后自动清理所有测试数据
- ✅ **数据隔离**：每个测试使用唯一的数据前缀，确保并发测试不互相干扰

## 目录结构

```
e2e-tests/
├── tests/                      # 测试用例
│   ├── login.spec.ts          # 登录测试
│   ├── dashboard.spec.ts      # 仪表板测试
│   ├── courses.spec.ts        # 课程管理测试
│   ├── quick-course.spec.ts   # 快速建课测试
│   ├── students.spec.ts       # 学生管理测试
│   ├── homework.spec.ts       # 作业管理测试
│   ├── messages.spec.ts       # 消息中心测试
│   └── analytics.spec.ts      # 数据分析测试
├── pages/                      # 页面对象
│   ├── BasePage.ts            # 基础页面类
│   ├── LoginPage.ts           # 登录页面
│   ├── DashboardPage.ts       # 仪表板页面
│   ├── CoursesPage.ts         # 课程管理页面
│   └── ...                    # 其他页面对象
├── helpers/                    # 工具函数
│   ├── auth.ts                # 认证相关
│   ├── api.ts                 # API交互
│   ├── database.ts            # 数据库操作
│   ├── screenshot.ts          # 截图工具
│   └── report.ts              # 报告生成
├── fixtures/                   # 测试数据（已弃用，保留用于参考）
│   ├── users.ts               # 用户数据（已迁移到 TestDataManager）
│   ├── courses.ts             # 课程数据（已迁移到 TestDataManager）
│   ├── students.ts            # 学生数据（已迁移到 TestDataManager）
│   └── homework.ts            # 作业数据（已迁移到 TestDataManager）
├── reports/                    # 测试报告输出
│   ├── html/                  # HTML报告
│   ├── json/                  # JSON报告
│   └── screenshots/           # 截图
├── playwright.config.ts        # Playwright配置（根目录）
├── tsconfig.json              # TypeScript配置
├── package.json               # 依赖配置
└── README.md                  # 本文档
```

## 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- MySQL >= 8.0（**必需**：用于真实数据测试）
- 教师端系统运行在 http://localhost:5173
- 后端 API 运行在 http://localhost:8080

**重要**：本测试套件使用真实数据库进行测试，必须配置数据库连接才能运行测试。

## 快速开始

### 一键启动（推荐）

```cmd
cd e2e-tests
quick-start.bat
```

这个脚本会自动：
1. ✅ 停止残留进程
2. ✅ 检查 MySQL 服务
3. ✅ 运行环境诊断
4. ✅ 清理测试数据（可选）
5. ✅ 运行验证测试（可选）

### 手动步骤

#### 1. 诊断环境
```cmd
node diagnose-environment.js
```

#### 2. 清理测试数据（如果需要）
```cmd
node cleanup-test-environment.js
```

#### 3. 运行验证测试
```cmd
npm test -- tests/config/config-validation.spec.ts --reporter=list
```

### 常用命令

```cmd
# 运行所有测试
npm test

# 运行属性测试
npm run test:properties

# 运行单元测试
npm run test:unit

# 查看测试报告
npm run report

# 清理报告
npm run clean
```

### 遇到问题？

1. 运行诊断脚本查看具体问题
2. 查看 [诊断指南](DIAGNOSTIC_GUIDE.md) 中的故障排除部分
3. 检查 MySQL 服务是否运行: `net start | findstr MySQL`
4. 验证数据库连接: `mysql -h localhost -P 3306 -u root -p`

## 配置

### 快速配置

1. 复制配置文件：
```bash
cp .env.example .env
```

2. 编辑 `.env` 文件，配置数据库连接：
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=123456
DB_NAME=study_system
```

3. 配置应用 URL（如果不同于默认值）：
```env
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:8080
```

### 详细配置指南

完整的配置说明请参考 [配置指南](./CONFIG_GUIDE.md)。

配置系统支持：
- 数据库连接配置
- 应用 URL 配置
- 测试数据管理配置
- Playwright 执行配置
- 报告生成配置

配置优先级：环境变量 > .env 文件 > 默认值

## 安装

1. 安装依赖：
```bash
npm install
```

2. 安装 Playwright 浏览器：
```bash
npx playwright install
```

## 运行测试

### 运行所有测试
```bash
npm test
```

### 运行特定浏览器测试
```bash
# Chromium（当前设备）
npm run test:chromium

# 移动设备
npm run test:mobile
```

### 调试模式
```bash
# 有界面模式运行
npm run test:headed

# 调试模式
npm run test:debug

# UI 模式
npm run test:ui
```

### 查看测试报告
```bash
npm run report
```

## 测试覆盖

### 功能模块
- ✅ 登录认证
- ✅ 仪表板
- ✅ 课程管理
- ✅ 快速建课
- ✅ 学生管理
- ✅ 作业管理
- ✅ 消息中心
- ✅ 数据分析

### 浏览器支持
- ✅ Chromium (Chrome, Edge)
- ✅ Firefox
- ✅ WebKit (Safari)

### 设备支持
- ✅ 桌面设备 (1920x1080)
- ✅ 移动设备 (Pixel 5, iPhone 12)

## 测试策略

### 正确性属性验证

测试系统验证以下正确性属性：

1. **认证成功后的状态一致性** - 验证登录后的token存储、用户信息和页面重定向
2. **认证失败的错误处理** - 验证无效凭证和网络错误的处理
3. **未认证用户的访问控制** - 验证受保护路由的访问控制
4. **UI数据与API数据的一致性** - 验证前端显示与后端数据的一致性
5. **导航操作的正确性** - 验证所有导航操作的目标正确性
6. **CRUD操作的完整性** - 验证创建、读取、更新、删除操作的完整性
7. **数据持久化** - 验证数据库操作的持久化
8. **跨浏览器行为一致性** - 验证不同浏览器上的行为一致性

### 测试执行配置

- **并行执行**: 4个工作进程（CI环境为2个）
- **失败重试**: CI环境重试2次
- **超时设置**: 30秒测试超时，5秒断言超时
- **截图**: 失败时自动截图
- **视频**: 失败时保留视频
- **追踪**: 首次重试时启用追踪

## 报告输出

测试完成后，报告将生成在以下位置：

- **HTML报告**: `e2e-tests/reports/html/index.html`
- **JSON报告**: `e2e-tests/reports/json/results.json`
- **JUnit报告**: `e2e-tests/reports/junit/results.xml`
- **截图**: `e2e-tests/reports/screenshots/`

## 开发指南

### 添加新测试

1. 在 `tests/` 目录创建新的测试文件
2. 使用页面对象模式封装页面交互
3. 编写清晰的测试用例描述
4. 添加适当的断言验证

### 创建页面对象

1. 在 `pages/` 目录创建新的页面对象类
2. 继承 `BasePage` 基类
3. 定义页面元素选择器
4. 实现页面操作方法

### 添加测试数据

测试数据通过 `TestDataManager` 在数据库中动态创建：

```typescript
const testDataManager = new TestDataManager();
await testDataManager.initialize();

const testData = await testDataManager.createTestData({
  users: [{
    username: 'test_user',
    password: '$2a$10$...',  // BCrypt hash
    real_name: '测试用户',
    role: 'TEACHER'
  }],
  courses: [{
    name: '测试课程',
    semester: '2024春季',
    course_type: '必修',
    credit: 3,
    total_hours: 48
  }]
});

// 测试完成后自动清理
await testDataManager.cleanupAllTestData();
await testDataManager.close();
```

## 面向前端开发：如何使用这份测试数据修复前端 Bug

本章节面向业务前端开发人员，目标是让你能用 **E2E 测试数据（fixtures）+ Playwright 路由拦截（mock）**，把“偶发/环境相关/依赖后端状态”的问题变成 **可重复、可回归** 的最小用例，从而快速定位并修复。

### 1. 你在修什么：把 Bug 从“线上现象”变成“可重复用例”

前端 Bug 往往难修不是因为逻辑复杂，而是因为：

- **后端数据不稳定**：不同账号/不同时间返回不同数据。
- **依赖时序**：页面加载、重定向、接口并发导致 race。
- **跨浏览器差异**：Safari/WebKit 对 navigation、滚动、渲染触发的行为更敏感。

这套 `e2e-tests` 的核心价值：

- 通过 `page.route()` 固定 API 响应，**在没有后端/后端不稳定**时仍可复现 UI。
- 用 `fixtures/` 的数据作为**稳定输入**，保证不同机器/浏览器跑出来结果一致。
- 修复后把用例固化为 regression test，防止回归。

### 2. 先跑起来：确认你能在本机稳定执行

前置条件：

- 教师端前端运行在 `http://localhost:5173`
-（如果你要跑不 mock 的用例）后端运行在约定端口（测试里常见 `http://localhost:8080`）

常用命令（在 `e2e-tests/` 目录执行）：

- **全量**：`npm test`
- **跑某个浏览器**：
  - `npm run test:chromium`
  - `npm run test:firefox`
  - `npm run test:webkit`
  - `npm run test:mobile`
- **调试**：
  - `npm run test:headed`
  - `npm run test:debug`
  - `npm run test:ui`

建议日常修 bug：先用 `--project=chromium` 快速迭代，最后用 `webkit`/`mobile-safari` 做兜底验证。

### 3. 测试数据（fixtures）怎么用：稳定输入的来源

`fixtures/` 目录提供模块化的“可复用数据片段”，用于组装 mock 的响应体。

- `fixtures/users.ts`：用户（用于登录成功/失败、角色等）
- `fixtures/courses.ts`：课程列表（课程卡片、学期、状态、统计依赖）
- `fixtures/students.ts`：学生列表（编号、姓名、邮箱等，常用于 strict selector 冲突排查）
- `fixtures/homework.ts`：作业/提交/批改数据（移动端滚动、按钮可见性问题常在这里暴露）

开发使用建议：

- **先用现成 fixtures 复现**：不要一上来抓真实后端数据。
- **最小化数据集**：只留能触发 bug 的 1-3 条数据（降低噪音，定位更快）。
- **把“异常边界值”固化**：比如空字符串、超长文本、极大/极小数值、重复名称、特殊字符等。

### 4. 路由 mock（page.route）怎么用：把后端响应固定下来

在测试里，你会看到大量类似：

- `page.route('**/api/auth/login', ...)`：mock 登录，避免依赖真实鉴权
- `page.route('**/api/courses**', ...)`：mock 课程 CRUD
- `page.route('**/api/students**', ...)`：mock 学生 CRUD
- `page.route('**/api/homework**', ...)`：mock 作业/提交/批改

核心原则：

- **只 mock 你要控制的接口**：其它接口用 `route.fallback()` 交给真实实现。
- **mock 要区分 method + pathname**：GET/POST/PUT/DELETE 行为不同，避免误伤。
- **mock 输出要符合前端真实接口格式**：例如常见 `{ code: 200, message: 'ok', data: ... }`。

#### 4.1 用 mock 复现“数据导致的 UI bug”

典型场景：课程列表某个字段渲染异常、某个按钮在特定状态不展示、搜索/筛选出错。

做法：

1. 找到对应模块的测试文件（例如课程在 `tests/courses-*.spec.ts`）。
2. 在用例里用 `page.route('**/api/courses**', ...)` 返回一份最小课程列表：
   - 保留触发 bug 的字段组合
   - 其它字段给合理默认值
3. 断言 UI：
   - 如果是“是否渲染/是否存在”：优先 `toHaveCount(1)`
   - 如果是“必须可见”：用 `toBeVisible`，必要时先 `scrollIntoViewIfNeeded()`

#### 4.2 用 mock 复现“时序导致的 bug / 跳转问题”

典型场景：

- 登录后偶发卡在中间态
- `waitForURL` 在 WebKit/mobile-safari 超时

做法建议：

- **不要依赖 `page.waitForURL('**/#/...')`**（WebKit 对 load 触发更敏感）
- 使用：`await expect(page).toHaveURL(/#\/dashboard/, { timeout: 30000 })`
- 同时补一个关键 UI 元素断言（例如登录页的“登录”按钮可见）来确认页面真的完成了渲染

### 5. 从“失败报告”快速定位：截图、视频、trace、网络请求

当你本地复现失败后，最有价值的信息通常按优先级排序：

- **失败截图 / 视频**：在 `test-results/` 下对应用例目录里
- **trace（追踪）**：重试时自动生成（配置里已启用）
- **HTML 报告**：`npm run report` 打开

排查建议（按顺序）：

1. 先看截图：确认是 **页面没跳转** / **元素没渲染** / **元素被遮挡** / **断言选错元素**。
2. 再看视频：确认操作顺序是否符合预期（尤其移动端滚动/点击）。
3. 打开 trace：
   - 看 network：接口是否发出、是否命中 mock、响应体是什么
   - 看 actions：点击是否发生、是否被拦截、是否 strict mode 命中多个元素

### 6. 用这套数据修复前端 Bug 的标准流程（推荐）

把下面流程当作“修 bug checklist”：

1. **把问题变成稳定复现**
   - 新增/修改一个 E2E 用例
   - 用 `page.route()` + fixtures 构造稳定响应
   - 让用例能 100% 复现该 bug（至少在 chromium）

2. **把用例最小化**
   - 删除多余数据，只保留触发 bug 的最少条目
   - 删除无关步骤，只保留必要的 UI 操作链路

3. **定位根因**
   - 如果是渲染问题：检查组件的条件分支、key、列表 diff、状态管理
   - 如果是请求问题：检查接口调用时机、依赖的 query/params、并发/取消请求
   - 如果是跨浏览器：重点用 `webkit`/`mobile-safari` 复现，注意 scroll/click/URL 等差异

4. **修复 + 回归**
   - 修复代码
   - 跑：`npm run test:chromium`
   - 再跑：`npm run test:webkit` 或 `npm run test:mobile`（视问题范围）

5. **固化为回归测试**
   - 用例名称里明确 bug 现象
   - mock 数据写清楚“为什么这样构造”
   - 断言尽量针对用户可见行为（不要过度依赖实现细节 className）

### 7. 常见坑（来自真实跨浏览器稳定性问题）

- **strict mode selector 冲突**：
  - 症状：`strict mode violation`，一个定位器匹配多个节点
  - 解法：优先 `getByRole(..., { name, exact: true })` 或加 `.first()`/更精确的容器限定

- **移动端元素“存在但不可见”**：
  - 症状：`toBeVisible()` 超时，但 DOM 里确实有
  - 解法：
    - 断言存在用 `toHaveCount(1)`
    - 交互前用 `scrollIntoViewIfNeeded()`
    - 极端情况下用 DOM click：`locator.evaluate(el => (el as any).click())`

- **WebKit/mobile-safari 的 URL 等待**：
  - 症状：`page.waitForURL` 超时
  - 解法：用 `expect(page).toHaveURL(/#\/xxx/, { timeout: 30000 })`，避免等待 load 事件

### 8. 当你不确定该 mock 哪些接口

建议做法：

1. 先在 trace 的 network 面板里看页面进入时打了哪些 `/api/...`。
2. 只把“你需要稳定控制的那几个”接口 mock 掉（通常登录 + 当前页面的列表/详情接口）。
3. 如果页面还在打其它接口且导致噪音，再逐步补 mock。

如果你告诉我：

- **Bug 发生在哪个页面/功能点**
- **需要的最小数据特征**（比如“课程学期为空”“学生学号重复”“作业标题超长”）
- **是否与移动端/ Safari 相关**

我可以帮你把对应的 mock/fixtures 组合成一个“最小可复现用例”，并把断言写成跨浏览器稳定的形式。

## 故障排查

### 测试失败
1. 查看失败截图和视频
2. 检查测试日志
3. 使用调试模式重新运行

### 浏览器问题
```bash
# 重新安装浏览器
npx playwright install --force
```

### 超时问题
- 检查网络连接
- 确认系统正在运行
- 调整超时配置

## 持续集成

测试可以集成到 CI/CD 流程中：

```yaml
# GitHub Actions 示例
- name: Install dependencies
  run: npm ci
  
- name: Install Playwright browsers
  run: npx playwright install --with-deps
  
- name: Run tests
  run: npm test
  
- name: Upload test results
  uses: actions/upload-artifact@v3
  with:
    name: playwright-report
    path: e2e-tests/reports/
```

## 维护

- 定期更新 Playwright 版本
- 保持页面对象与UI同步
- 审查和优化测试用例
- 监控测试执行时间

## 联系方式

如有问题或建议，请联系测试团队。
