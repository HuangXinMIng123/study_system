# 课堂考勤与互动系统 - 教师端操作说明书 (teacher-guide.md)

> **技术栈概述**：React 18 + TypeScript + Vite 4 + Redux Toolkit + React Query + Ant Design 5

---

## 一、核心功能模块与业务逻辑

### 1.1 用户认证模块 (auth)
- **页面组件**：`Login.tsx`
- **业务逻辑**：
  1. 用户在登录表单输入工号和密码。
  2. 前端调用 `/api/auth/login` 接口，请求体包含 `{ username, password }`。
  3. 后端验证通过后返回 JWT 令牌，前端将令牌存储至 `localStorage.teacher_token`。
  4. 系统自动跳转至仪表盘页面，后续所有 API 请求在请求头注入 `Authorization: Bearer <token>`。
  5. 若接收到 401 响应码，前端清除本地令牌并重定向至登录页。
- **技术实现**：使用 axios 拦截器统一注入认证令牌，通过 React Router 的路由守卫拦截未授权访问。

### 1.2 仪表盘模块 (dashboard)
- **页面组件**：`Dashboard.tsx`
- **业务逻辑**：
  1. 页面加载时并发请求多个统计接口：`/api/teacher/stats`（教师统计）、`/api/courses/summary`（课程概览）、`/api/homework/pending`（待批改作业）。
  2. 使用 React Query 的 `useQueries` 批量管理请求状态，设置 5 分钟缓存时效。
  3. 数据返回后渲染卡片组件：课程总数、学生总数、待批改作业数、本周课时数。
  4. 底部展示近期课程列表，点击课程卡片跳转至课程详情页。
  5. 右侧展示待办事项列表，通过 WebSocket 订阅 `/topic/teacher/{teacherId}/tasks` 接收实时任务推送。
- **技术实现**：采用 Grid 布局分割统计卡片区域，使用 LRU 缓存策略减少重复请求，WebSocket 连接通过心跳机制保持活跃。

### 1.3 课程管理模块 (courses)
- **页面组件**：`CourseList.tsx`（课程列表页）、`CourseDetail.tsx`（课程详情页）、`CourseEdit.tsx`（课程编辑页）
- **业务逻辑**：
  - **课程列表页**：页面初始化调用 `/api/courses?page=1&size=10` 获取分页数据。支持按课程名称、学期筛选，触发防抖请求（300ms 延迟）。点击"新建课程"提交后调用 `POST /api/courses` 创建课程，并使用乐观更新策略：立即在列表头部插入新课程，同时失效 `/api/courses` 缓存触发后台重新拉取。
  - **课程详情页**：根据路由参数 `courseId` 获取课程详细信息。页面分为三个 Tab：基本信息、章节管理、学生名单。章节管理支持拖拽排序，排序后调用 `PUT /api/chapters/reorder` 更新顺序。学生名单支持 Excel 导出功能，调用 `/api/courses/{id}/students/export` 下载文件流。
- **技术实现**：使用 React Query 的 `useMutation` 处理增删改操作，配合 `queryClient.invalidateQueries` 实现缓存失效。拖拽功能基于 `react-dnd` 库实现，文件导出通过 Blob 对象触发浏览器下载。

### 1.4 课堂控制台模块 (classroom)
- **页面组件**：`ClassroomConsole.tsx`
- **业务逻辑**：
  1. 页面加载时建立 WebSocket 连接至 `/ws/classroom/{sessionId}`，订阅课堂事件频道。
  2. 左侧边栏展示功能菜单：考勤、随机点名、发布测验、课堂讨论、资源分享。
  3. **考勤功能**：点击"开始考勤"按钮调用 `POST /api/attendance/start`，后端通过 WebSocket 向学生端推送考勤通知，实时接收学生签到消息并更新签到列表。
  4. **随机点名**：前端从当前课程学生列表随机抽取一名学生，通过 WebSocket 发送 `CALL_STUDENT` 事件至学生端，被点名学生设备会高亮提示。
  5. **发布测验**：选择题目，点击"发布"按钮调用 `POST /api/quiz/publish`，学生端实时接收测验，教师端通过 WebSocket 接收学生答题结果，实时更新答题统计图表。
- **技术实现**：WebSocket 连接使用心跳包（30 秒间隔）保持连接，断线后自动重连（指数退避策略）。消息队列采用离线队列机制，网络恢复后自动重发失败消息。图表渲染使用 ECharts 库。

### 1.5 学生管理模块 (students)
- **页面组件**：`StudentList.tsx`（学生列表页）、`StudentDetail.tsx`（学生详情页）
- **业务逻辑**：
  - **学生列表页**：调用 `/api/students?page=1&size=20` 获取学生分页数据。支持批量导入功能：点击"导入学生"按钮上传 Excel 文件，调用 `POST /api/students/import`，后端解析文件后返回导入结果。
  - **学生详情页**：根据 `studentId` 获取学生基本信息。页面分为四个 Tab：基本信息、选课记录、作业记录、考勤记录（使用日历组件展示出勤情况，绿色表示出勤，红色表示缺勤，黄色表示迟到）。
- **技术实现**：Excel 导入使用 FormData 上传文件，前端通过 `FileReader` API 预览文件内容。日历组件基于 `react-big-calendar` 库实现。

### 1.6 作业管理模块 (homework)
- **页面组件**：`HomeworkList.tsx`（作业列表页）、`HomeworkGrade.tsx`（作业批改页）
- **业务逻辑**：
  - **作业列表页**：调用 `/api/homework?status=pending&page=1&size=10` 获取待批改作业列表。点击"创建作业"填写作业标题、描述、截止时间、附件，调用 `POST /api/homework` 创建作业。
  - **作业批改页**：根据 `homeworkId` 获取学生提交列表。左侧展示学生列表，点击切换右侧批改区域，展示学生提交内容（文字答案、附件下载链接），教师填写分数和评语并调用 `PUT /api/homework/submissions/{id}/grade` 提交。
- **技术实现**：附件预览支持图片、PDF 格式，使用 `react-pdf` 库渲染 PDF。

### 1.7 学情分析模块 (analytics)
- **页面组件**：`Analytics.tsx`
- **业务逻辑**：
  1. 调用 `/api/analytics/course/{courseId}?startDate=xxx&endDate=xxx` 获取分析数据。
  2. 第一行展示四个统计卡片：平均出勤率、平均作业完成率、平均成绩、活跃学生数。
  3. 第二行展示两个图表：出勤趋势折线图、作业提交趋势柱状图。
  4. 底部展示学生排名表格，支持点击"导出报告"调用后端生成 PDF 报告并返回下载链接。
- **技术实现**：图表使用 ECharts 库渲染，数据更新时使用 `setOption` 方法增量更新。

### 1.8 AI 出题模块 (ai)
- **页面组件**：`AIQuestion.tsx`
- **业务逻辑**：
  1. 教师在表单中输入题目要求：题型、知识点、难度等级、题目数量。
  2. 点击"生成题目"按钮调用 `POST /api/ai/generate-questions`。
  3. 后端调用 AI 服务生成题目，前端显示加载动画。
  4. 教师可编辑题目内容，点击"保存到题库"按钮批量保存题目。
- **技术实现**：AI 生成过程使用轮询机制（每 2 秒调用 `/api/ai/task/{taskId}/status` 查询任务状态），任务完成后获取结果。

---

## 二、技术架构与数据流

### 2.1 前端架构分层
- `features/`：业务页面模块，每个模块包含页面组件、业务逻辑 Hook、API 调用函数。
- `shared/api/`：API 客户端封装，包含 axios 实例配置、请求/响应拦截器、API 模块定义。
- `shared/store/`：Redux 状态管理，包含 slice 定义、action 创建函数、selector 函数。
- `shared/query/`：React Query 配置，包含 QueryClient 实例、查询键定义、缓存策略配置。
- `shared/websocket/`：WebSocket 管理器，包含连接管理、事件订阅、心跳机制、断线重连。
- `shared/components/`：通用 UI 组件（布局组件、表格组件、表单组件、错误边界等）。

### 2.2 缓存与性能优化
- **HTTP 缓存**：`enhancedClient` 基于 LRU 策略缓存 GET 请求，默认 TTL 为 5 分钟，最大缓存 100 条记录。
- **React Query 缓存**：查询结果缓存在内存中，支持后台自动刷新（staleTime 为 5 分钟，cacheTime 为 10 分钟）。
- **虚拟滚动**：消息列表、学生列表等长列表使用 `react-window` 库实现虚拟滚动，仅渲染可见区域。
- **代码分割**：使用 `React.lazy` 和 `Suspense` 实现路由级代码分割，按需加载页面组件。
