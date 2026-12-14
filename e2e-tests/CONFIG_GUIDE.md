# 测试配置指南

本文档说明如何配置真实数据 E2E 测试环境。

## 快速开始

1. **复制配置文件**
   ```bash
   cp .env.example .env
   ```

2. **配置数据库连接**
   
   编辑 `.env` 文件，设置数据库连接参数：
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=123456
   DB_NAME=smart_teaching_system
   ```

3. **配置应用 URL**
   
   确保前端和后端服务正在运行，并配置正确的 URL：
   ```env
   FRONTEND_URL=http://localhost:5173
   BACKEND_URL=http://localhost:8080
   ```

4. **运行测试**
   ```bash
   npm test
   ```

## 配置项说明

### 数据库配置

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| `DB_HOST` | 数据库主机地址 | `localhost` |
| `DB_PORT` | 数据库端口 | `3306` |
| `DB_USER` | 数据库用户名 | `root` |
| `DB_PASSWORD` | 数据库密码 | `123456` |
| `DB_NAME` | 数据库名称 | `smart_teaching_system` |
| `TEST_DATA_PREFIX` | 测试数据前缀 | `test_` |

**注意：** 测试数据前缀用于标识测试数据，测试完成后会自动清理带有此前缀的数据。

### 应用 URL 配置

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| `FRONTEND_URL` | 前端应用 URL | `http://localhost:5173` |
| `BACKEND_URL` | 后端 API URL | `http://localhost:8080` |

### 测试数据配置

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| `CLEANUP_ON_SUCCESS` | 测试成功后是否清理数据 | `true` |
| `CLEANUP_ON_FAILURE` | 测试失败后是否清理数据 | `false` |
| `ISOLATION_STRATEGY` | 数据隔离策略 | `prefix` |

**数据隔离策略：**
- `prefix`: 使用前缀标识测试数据（推荐）
- `database`: 使用独立的测试数据库
- `schema`: 使用独立的数据库模式

### Playwright 配置

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| `HEADLESS` | 是否无头模式运行 | `true` |
| `PLAYWRIGHT_TIMEOUT` | 测试超时时间（毫秒） | `30000` |
| `PLAYWRIGHT_RETRIES` | 失败重试次数 | `2` |
| `PLAYWRIGHT_WORKERS` | 并发工作进程数 | `4` |

### 报告配置

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| `REPORT_DIR` | 报告输出目录 | `reports` |
| `CAPTURE_SCREENSHOTS` | 是否捕获截图 | `true` |
| `CAPTURE_TRACES` | 是否捕获 Playwright 跟踪 | `false` |
| `GENERATE_HTML_REPORT` | 是否生成 HTML 报告 | `true` |

## 环境配置示例

### 开发环境

```env
# 开发环境配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=123456
DB_NAME=smart_teaching_system

FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:8080

HEADLESS=false
PLAYWRIGHT_WORKERS=2
CAPTURE_TRACES=true
```

### CI/CD 环境

```env
# CI/CD 环境配置
DB_HOST=mysql-test-server
DB_PORT=3306
DB_USER=ci_user
DB_PASSWORD=${CI_DB_PASSWORD}
DB_NAME=smart_teaching_system_ci

FRONTEND_URL=http://test-frontend:5173
BACKEND_URL=http://test-backend:8080

HEADLESS=true
PLAYWRIGHT_WORKERS=4
CAPTURE_SCREENSHOTS=true
CAPTURE_TRACES=false
CLEANUP_ON_SUCCESS=true
CLEANUP_ON_FAILURE=true
```

## 配置验证

测试系统会在启动时自动验证配置。如果配置有误，会显示详细的错误信息：

```
配置验证失败:
  - 数据库主机 (DB_HOST) 未配置
  - 前端 URL (FRONTEND_URL) 格式无效

请参考 .env.example 文件配置所需参数。
```

## 数据库准备

### 1. 创建数据库

```sql
CREATE DATABASE IF NOT EXISTS smart_teaching_system 
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;
```

### 2. 创建测试用户（可选）

```sql
CREATE USER IF NOT EXISTS 'test_user'@'localhost' 
  IDENTIFIED BY 'test_password';

GRANT ALL PRIVILEGES ON smart_teaching_system.* 
  TO 'test_user'@'localhost';

FLUSH PRIVILEGES;
```

### 3. 运行数据库迁移

确保数据库表结构已创建。如果使用后端项目的迁移脚本：

```bash
cd ../backend
npm run migrate
```

## 故障排除

### 数据库连接失败

**错误信息：**
```
数据库连接失败: connect ECONNREFUSED 127.0.0.1:3306
```

**解决方案：**
1. 检查 MySQL 服务是否运行
2. 验证数据库连接参数是否正确
3. 检查防火墙设置
4. 确认数据库用户权限

### 配置文件未找到

**错误信息：**
```
配置文件不存在: /path/to/.env，使用环境变量
```

**解决方案：**
1. 确保已复制 `.env.example` 为 `.env`
2. 检查文件路径是否正确
3. 可以直接设置环境变量作为替代方案

### 测试数据清理失败

**错误信息：**
```
部分测试数据未能清理。详情请查看 cleanup-failures.json
```

**解决方案：**
1. 检查 `cleanup-failures.json` 文件了解详情
2. 手动清理残留的测试数据
3. 检查数据库外键约束
4. 确认测试数据前缀配置正确

## 高级配置

### 使用环境变量

除了 `.env` 文件，也可以直接设置环境变量：

**Linux/Mac:**
```bash
export DB_HOST=localhost
export DB_PASSWORD=123456
npm test
```

**Windows:**
```cmd
set DB_HOST=localhost
set DB_PASSWORD=123456
npm test
```

### 配置优先级

配置加载优先级（从高到低）：
1. 环境变量
2. `.env` 文件
3. 默认值

### 编程方式使用配置

```typescript
import { configManager } from './helpers/config-manager';

// 加载配置
const config = await configManager.loadConfig();

// 获取数据库配置
const dbConfig = configManager.getDatabaseConfig();

// 打印配置摘要
configManager.printConfigSummary();
```

## 相关文档

- [测试数据管理指南](./TEST_DATA_GUIDE.md)
- [Playwright MCP 使用指南](./PLAYWRIGHT_MCP_GUIDE.md)
- [属性测试编写指南](./PROPERTY_TESTING_GUIDE.md)

## 支持

如有问题，请查看：
- [需求文档](../.kiro/specs/real-data-e2e-testing/requirements.md)
- [设计文档](../.kiro/specs/real-data-e2e-testing/design.md)
- [任务列表](../.kiro/specs/real-data-e2e-testing/tasks.md)
