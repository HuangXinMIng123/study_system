2026/4/11  GPT5.2
# Teacher App（教师端前端）

本目录为教师端前端工程（React + TypeScript + Vite）。项目级的“启动、端口、接口速查、整体架构”以 `docs/teacher/README.md` 为准；本 README 提供 **teacher_app 目录内的就近说明**，避免新成员需要跨目录查找。

## 0. 快速导航（Quick Links）

### 0.1 业务页面说明（`src/features/*`）

- [仪表盘](src/features/dashboard/%E4%BB%AA%E8%A1%A8%E7%9B%98.md)
- [登录](src/features/auth/%E7%99%BB%E5%BD%95.md)
- [课程管理](src/features/courses/%E8%AF%BE%E7%A8%8B%E7%AE%A1%E7%90%86.md)
- [课堂控制台](src/features/classroom/%E8%AF%BE%E5%A0%82%E6%8E%A7%E5%88%B6%E5%8F%B0.md)
- [学生管理](src/features/students/%E5%AD%A6%E7%94%9F%E7%AE%A1%E7%90%86.md)
- [作业管理](src/features/homework/%E4%BD%9C%E4%B8%9A%E7%AE%A1%E7%90%86.md)
- [学情分析](src/features/analytics/%E5%AD%A6%E6%83%85%E5%88%86%E6%9E%90.md)
- [消息中心](src/features/messages/%E6%B6%88%E6%81%AF%E4%B8%AD%E5%BF%83.md)
- [AI出题](src/features/ai/AI%E5%87%BA%E9%A2%98.md)
- [快速建课](src/features/quickCourse/%E5%BF%AB%E9%80%9F%E5%BB%BA%E8%AF%BE.md)
- [系统设置](src/features/settings/%E7%B3%BB%E7%BB%9F%E8%AE%BE%E7%BD%AE.md)

### 0.2 基础设施说明（`src/shared/*`）

- [API 错误处理与最佳实践](src/shared/api/API_ERROR_HANDLING_README.md)
- [Cache（LRU/TTL）](src/shared/cache/README.md)
- [Components（通用组件）](src/shared/components/README.md)
- [Components/Data（数据展示组件）](src/shared/components/data/README.md)
- [Components/Error（错误展示组件）](src/shared/components/error/README.md)
- [Integration（系统集成指南）](src/shared/integration/INTEGRATION_GUIDE.md)
- [Monitoring（监控与埋点）](src/shared/monitoring/README.md)
- [Offline（离线与队列）](src/shared/offline/README.md)
- [Optimistic（乐观更新）](src/shared/optimistic/README.md)
- [WebSocket（实时通信）](src/shared/websocket/README.md)
- [Workflows（前端工作流说明）](src/shared/workflows/WORKFLOWS_GUIDE.md)

## 1. 运行与调试

### 1.1 前置条件

- Node.js（建议 LTS）
- 后端 API：默认 `http://localhost:8081/api`

### 1.2 本地启动

```bash
npm install
npm run dev
```

默认访问：`http://localhost:5173`

### 1.3 端口与代理约定

- Vite Dev Server：`http://localhost:5173`
- API Base（后端）：`http://localhost:8081/api`
- 开发期代理：前端请求以 `/api/*` 为前缀，Vite 代理到 `http://localhost:8081`

## 2. 代码与文件夹结构（核心入口）

主要代码位于 `src/`：

```text
src/
├── main.tsx                 # 入口：挂载 React 根节点
├── app.tsx                  # 路由表 + Provider + 鉴权守卫
├── features/                # 业务页面（按页面/模块划分）
│   ├── auth/                # 登录
│   ├── dashboard/           # 仪表盘
│   ├── courses/             # 课程管理
│   ├── classroom/           # 课堂控制台
│   ├── students/            # 学生管理
│   ├── homework/            # 作业管理
│   ├── analytics/           # 数据分析
│   ├── messages/            # 消息中心
│   ├── ai/                  # AI 出题
│   └── quickcourse_temp/    # 快速建课（模板）
└── shared/                  # 共享基础设施
    ├── api/                 # client/enhancedClient + modules
    ├── store/               # Redux store / slices / optimistic update
    ├── query/               # React Query client / keys
    ├── websocket/           # WebSocket manager + hooks
    ├── offline/             # Offline manager + queue + network status
    ├── cache/               # LRU/TTL cache manager
    ├── monitoring/          # 性能与运行时监控
    ├── integration/         # 系统集成初始化
    └── components/          # 通用组件（Layout/Loading/Modal 等）
```

## 3. API 接口请求说明（约定）

### 3.1 Token 与鉴权

- Token 存储：`localStorage.teacher_token`
- 401：前端会清除 token 并跳转登录

### 3.2 API 模块

API 统一封装在 `src/shared/api/modules/`，每个模块对应一组后端资源：

- `auth.ts` → `/api/auth/*`
- `courses.ts` → `/api/courses/*`
- `students.ts` → `/api/students/*`
- `homework.ts` → `/api/homework/*`
- `attendance.ts` / `session.ts` → `/api/attendance/*`、`/api/sessions/*`
- `teacher.ts` / `stats.ts` → `/api/teacher/*`
- `ai.ts` → `/api/ai/*`

完整接口以 `docs/api/teacher-api.md` 与 Swagger 为准。

### 3.3 请求/响应约定

- 前端发起：页面/Hook → API module → `client.ts`（注入 token、超时、错误统一处理）
- 后端返回：若后端统一为 `{ code, data, message }`，`client.ts` 会做脱壳（以实现为准）

## 4. 前后端交互逻辑（数据流）

一个典型请求链路：

```text
页面组件 → API 模块函数 → client.ts(JWT注入+超时) → Vite代理(/api→8081)
    → Spring Controller → Service → Repository(JPA) → MySQL
    → 返回 → client.ts 统一处理/脱壳 → 页面更新 UI/缓存
```

涉及状态时：

- 客户端状态：Redux（UI/会话/局部交互状态）
- 服务端状态：React Query（拉取/缓存/失效/后台刷新）

## 5. 自动化测试与前端 UI 报错追踪

在 2026-04-11 开展的功能完备性自动化测试 (E2E) 流程中，我们捕获了由前端引发的一系列功能性规范异常，**尤其是前端业务层标准没有完成的 UI 功能**。

1. **Dashboard 初始加载异常 (21个报错)**
   - **错误特征**：组件生命周期或网络请求相关的红色终端报错，且持续存在。
   - **定位**：`dashboard` 目录下可能有组件未正确接管 API 异常或解构失败。
2. **"退出登录" (Logout) 缺失**
   - **错误特征**：测试期望能在 Header Avatar 点击后触发退出，但在 DOM 结构中未能找到包含“退出登录”文本或行为的菜单节点。
   - **定位**：Avatar 仅做了 UI 占位（`MainLayout.tsx`），需要完善其 Dropdown 组件。
3. **Playwright 剧本兼容性警告**
   - **错误特征**：频繁遇到 `has-text engine expects a single string` 报错。
   - **影响**：此项为测试框架侧使用方式警告，请在编写测试脚本或封装 DOM 查询方法时，避免使用多端点的不严谨字符串。

## 6. 开发标准与注意事项

### 5.1 页面内“功能代码 / 框架(UI)代码”隔离

复杂页面组件（例如 `classroomconsole.tsx`）在单文件内部需要按两类逻辑分区：

#### A. 功能代码（Functional Code）

- 状态推导与业务逻辑（可抽离 hooks/service）
- 副作用与业务定时器（`useEffect` 心跳/轮询/初始化请求）
- Socket/通信事件监听与转发
- 业务动作函数（例如 `handleStartAttendance` / `handlePublishQuiz`）

#### B. 框架代码（UI / Framework Code）

- 页面骨架布局（Header/Sidebar/Main/Grid）
- 渲染块切换（基于 `activeTab` 等状态）
- 复杂 UI 块拆分为组件（通过 props 注入动作回调）

规范要求：

- 必须使用显式分隔注释（例如 `// ================= 功能代码：xxx =================`）分开两类代码
- 禁止在渲染块的内联事件（例如 `onClick`）里编写包含条件判断 + 请求 + 状态更新的复杂逻辑

### 5.2 常见问题

- 依赖缓存导致的模块解析异常：可清理 `node_modules/.vite` 后重启 dev server
- 测试在 JSDOM 失败：优先检查 `ResizeObserver` polyfill、Offline/WebSocket mock、定时器是否需要 fake timers

