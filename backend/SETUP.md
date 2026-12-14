# 课堂考勤与互动系统 - 后端开发手册

- **Last Updated**: 2026-04-04
- **Maintainers**: 项目团队、Antigravity (AI Assistant)

## 项目简介与架构特色

本项目后端致力于构建一个功能完备、高扩展的**课堂考勤与互动辅助平台**。在部分架构思想和代码结构设计上，项目吸取了开源框架 **AgileBoot** 的分层规范与解耦理念（如统一的结果封装、全流程的日志异常处理、以及清晰的 DTO/Entity 上下层隔离规则），以降低复杂度并提高大型系统重构时的维护性。

不同于 AgileBoot 强绑定的 MyBatis 栈，本项目在**数据持久化策略上采用了标准化、高度抽象的 Spring Data JPA**，并配合 Flyway 完全掌控数据库迭代记录，使得业务开发更贴近面向对象开发思维。

### 核心技术栈基建

| 领域 | 核心技术 | 说明 |
| :--- | :--- | :--- |
| **基础框架** | **Spring Boot 3.2.0** + **Java 17** | 完全基于高版本 JDK，支持最新特性 |
| **持久层生态** | **Spring Data JPA** + **Hibernate** | 对象关系映射，规避过度手写 SQL |
| **安全与认证** | **Spring Security** + **自研轻量级 JWT** | `javax.crypto` 实现的无外部依赖 Token 解析 |
| **数据库引擎** | **MySQL 8.0** | 稳定关系型数据库支持 |
| **存储缓存层** | **Redis 7.0** + **MinIO 8.5** | Redis 处理高频鉴权心跳；MinIO 构建分布式文件上传网关 |
| **接口文档** | **SpringDoc (OpenAPI 3)** | 替代原生 Swagger，高度兼容 Spring 3 的动态注解注入 |
| **项目管理** | **Maven 3.8+** | 构建控制、依懒分析 |

---

## 核心目录解析

当前项目的物理划分严格遵循高内聚低耦合原则，核心资源集中于 `backend/src/main/java/com/study_system/`：

```text
backend/
├── src/main/java/com/study_system/
│   ├── config/           # 【配置层】(WebMvc, Security, JWT, MinIO, 跨域隔离配置等)
│   ├── controller/       # 【入口层】RESTful API接口，负责接参、分发并封装 DTO 返回
│   ├── service/          # 【业务层】所有业务逻辑核心区域的接口定义
│   │   └── impl/         # 业务层的具体逻辑落地实现
│   ├── repository/       # 【映射层】基于 Repository (JPA 操作) 的 DB 操作
│   ├── entity/           # 【实体映射模型】与数据库表完全镜面对齐的数据对象
│   ├── dto/              # 【DTO数据包裹层】网络层外露的高隐秘、轻量请求/响应封装结构
│   ├── exception/        # 全局统一拦截器 (GlobalExceptionHandler) 与异常定义
│   └── security/         # 自研的安全过滤管线及 JWT 解析类引擎
├── src/main/resources/
│   ├── application.yml       # 多环境主配置引擎
│   └── db/migration/         # Flyway 的 V(版本) 迭代演进补丁 SQL 等存留区
└── pom.xml               # 全局依赖调度与清理精简管控
```

---

## 环境部署与运行方法

### 1. 服务与基础设施拉起

项目根目录配备了一键启动集成环境配置（含 MySQL 8.0、Redis 7、MinIO）。
您必须安装有 Docker 引擎：

```bash
# 在项目根目录（study_system/）下启动一切依赖基础中间件：
docker-compose up -d

# 查看各系统状态确保健康 (Health)
docker-compose ps
```

基础设施端口（与 `docker-compose.yml` 对齐）：

| 服务 | 宿主机端口 | 容器端口 | 账号/说明 |
| :--- | :--- | :--- | :--- |
| MySQL | 3307 | 3306 | root / 123456，DB=study_system |
| Redis | 6379 | 6379 | 无密码（开发环境） |
| MinIO API | 9000 | 9000 | minioadmin / minioadmin123 |
| MinIO Console | 9001 | 9001 | 控制台 |

### 2. 数据库安全迁移及检查

项目整合了 `Flyway`。应用首次起步会自动把 `db/migration` 下全部记录以差分补丁的形式执行入 MySQL `study_system` 中，**无需手动执行建表脚本！** （历史手动建表 SQL 我们已逐步清理屏蔽，您只需关注 V1、V2... V10 脚本）。

### 3. MinIO 服务手动初始化 (首次必须)

文件上传服务和课件云盘高度依赖 MinIO Bucket。起步后需初始化。
1. 在浏览器访问： `http://localhost:9001` (宿主机控制台)
2. 账号：`minioadmin`，密码：`minioadmin123`
3. 创建名为 **`course-resources`** 的存储桶（Bucket），并将可见性策略（Access Policy）置为 `Public`，即完成文件路由准备。

### 4. 项目本地调试启动

由于大部分环境变量（如端口密码）依赖安全降级，推荐直接进入对应目录起步。

```bash
cd backend
mvn clean compile
mvn spring-boot:run
```

- 后端主监听端口服务分配：**8081**
- 文档测试及调试入口 Swagger 控制台：[http://localhost:8081/swagger-ui.html](http://localhost:8081/swagger-ui.html)

常用地址：

| 类型 | 地址 |
| :--- | :--- |
| API Base | `http://localhost:8081/api` |
| Health（前端离线/网络检测会用到） | `GET /api/health`（若路径不同以实际 Controller 为准） |

### 5. 前端调试建议 (Teacher Endpoint)

如果您还需要调试教师端视角页面：

```bash
cd frontend/teacher_app
npm install
npm run dev
```

教师端前端（`frontend/teacher_app`）关键约定：

- 使用 Vite dev server：`http://localhost:5173`
- Vite 代理：将 `/api` 转发到 `http://localhost:8081`
- Token：`localStorage.teacher_token`（401 时前端会清除并跳转登录）

---

## 前端增强API客户端 (enhancedClient.ts)

教师端前端应用现在提供了一个增强的API客户端模块，位于 `frontend/teacher_app/src/shared/api/enhancedClient.ts`。该模块在标准的 axios 客户端基础上提供了高级功能，包括缓存、自动重试、批量请求和请求去重。

### 核心功能

1. **智能缓存**：基于 LRU（最近最少使用）策略的内存缓存，支持 TTL 过期和基于模式的缓存失效
2. **自动重试**：对网络错误和 5xx 服务器错误自动重试，使用指数退避策略
3. **请求去重**：防止对同一端点的并发相同请求，提高性能
4. **批量请求**：支持一次性执行多个 API 请求
5. **身份验证集成**：自动注入 JWT token，处理 401 认证错误

### 使用示例

```typescript
import { createEnhancedAPIClient } from '@/shared/api/enhancedClient';

// 创建客户端实例
const client = createEnhancedAPIClient({
  baseURL: 'http://localhost:8081/api',
  timeout: 30000,
  cache: {
    enabled: true,
    ttl: 5 * 60 * 1000,  // 5分钟
    maxSize: 100
  },
  retry: {
    maxRetries: 3,
    retryDelay: 1000
  },
  getAuthToken: () => localStorage.getItem('teacher_token'),
  onAuthError: () => {
    localStorage.removeItem('teacher_token');
    window.location.href = '/login';
  }
});

// 使用缓存的 GET 请求
const courses = await client.get('/courses');

// 跳过缓存
const freshData = await client.get('/courses', { skipCache: true });

// POST 请求（自动失效相关缓存）
await client.post('/courses', { name: '新课程' });

// 批量请求
const results = await client.batch([
  { url: '/courses', method: 'GET' },
  { url: '/students', method: 'GET' },
  { url: '/homework', method: 'GET' }
]);

// 预取数据
await client.prefetch('/courses/123');

// 缓存管理
client.invalidateCache('/courses');  // 失效特定模式
const stats = client.getCacheStats();  // 获取缓存统计
```

### 配置选项

- `baseURL`: API 基础 URL
- `timeout`: 请求超时时间（毫秒）
- `cache.enabled`: 是否启用缓存
- `cache.ttl`: 缓存生存时间（毫秒）
- `cache.maxSize`: 最大缓存条目数
- `retry.maxRetries`: 最大重试次数
- `retry.retryDelay`: 重试延迟（毫秒）
- `getAuthToken`: 获取认证 token 的函数
- `onAuthError`: 401 错误处理回调

### 最佳实践

1. **使用单例模式**：通过 `enhancedClientInstance.ts` 获取全局共享实例
2. **合理配置缓存**：对频繁访问且变化不频繁的数据启用缓存
3. **批量请求优化**：使用 `batch()` 方法减少网络往返
4. **预取关键数据**：使用 `prefetch()` 提前加载用户可能需要的数据
5. **缓存失效策略**：在修改数据后及时失效相关缓存

---

## 自动化测试与已知错误信息追踪

在 2026-04-11 的 Playwright E2E 自动化测试中，暴露出以下与后端架构相关的已知控制台报错（Console Errors），开发人员在维护功能时需要特别留意：

1. **CORS 配置冲突错误**
   - **错误表现**：在测试消息中心和作业管理交互时出现大规模 `HTTP 400` 报错，报错指纹为 `When allowCredentials is true, allowedOrigins cannot contain the special value "*"` 
   - **根本原因**：`WebConfig.java` 和 `SecurityConfig.java` 已经配置了全局的 `.allowedOriginPatterns()` 和 `.allowCredentials(true)`，但是 `MessageController` 和 `StatisticsController` 仍然残留局部的 `@CrossOrigin(origins = "*")` 注解。
   - **处理方法**：当前版本已将相关控制器中的残留 `@CrossOrigin` 注解剔除，未来开发新接口请勿随意使用该注解，一律走 `WebConfig` 全局跨域规则。

## 开发最佳实践要求 (AgileBoot Style)

1. **绝对禁止反向污染**：绝不允许在 `Controller` 直接 return 暴露 `Entity` 本身！必须包装进 `DTO` 或者带有统一定义错误码的业务包。
2. **全局抛出异常优于 `try-catch` 包裹**：请充分信任我们写在 `exception` 包的统一异常拦截接盘器。遇到逻辑断裂，直接 `throw new ResourceNotFoundException("...")`。
3. **接口标准化文档书写**：只要开发 `Controller` 全新端点，必须附带 `@Operation(summary="xx说明")` 注解配合 SpringDoc 使用！
4. **统一注释标准**：如您直接手建 `.java` 文件，可运行 `backend/scripts/clean-and-add-headers.py` 工具为其补齐并校准文件头部注释说明。
