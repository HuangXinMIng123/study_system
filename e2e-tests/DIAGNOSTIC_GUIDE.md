# 测试环境诊断指南

本指南帮助你诊断和解决 E2E 测试环境的问题。

## 🔍 诊断工具

### 1. 环境诊断脚本 (`diagnose-environment.js`)

全面检查测试环境的各个方面，识别潜在问题。

**运行方式:**
```cmd
cd e2e-tests
node diagnose-environment.js
```

**检查项目:**
- ✅ 环境变量配置
- ✅ 必需文件存在性
- ✅ 数据库连接
- ✅ 数据库表结构
- ✅ 测试数据残留
- ✅ 外键约束
- ✅ 索引配置
- ✅ 数据完整性
- ✅ Node.js 和依赖
- ✅ Playwright 配置

**退出代码:**
- `0`: 一切正常
- `1`: 发现严重问题
- `2`: 发现警告（非严重）

### 2. 环境清理脚本 (`cleanup-test-environment.js`)

清理测试数据残留和停止残留进程。

**运行方式:**
```cmd
cd e2e-tests
node cleanup-test-environment.js
```

**清理内容:**
- 🧹 检查残留的 Node.js 进程
- 🧹 按依赖关系逆序删除测试数据
- 🧹 验证清理结果

### 3. 简单验证脚本 (`verify-setup.js`)

快速验证基本配置是否正确。

**运行方式:**
```cmd
cd e2e-tests
node verify-setup.js
```

## 📋 常见问题诊断流程

### 问题 1: 测试超时或挂起

**症状:**
- 测试运行后长时间无响应
- 出现 "Serving HTML report at http://localhost:9323" 后卡住

**诊断步骤:**

1. **检查是否有残留进程:**
   ```cmd
   tasklist | findstr node.exe
   ```

2. **停止所有 Node 进程:**
   ```cmd
   taskkill /F /IM node.exe
   ```

3. **运行诊断脚本:**
   ```cmd
   node diagnose-environment.js
   ```

4. **检查数据库连接:**
   - 确认 MySQL 服务正在运行
   - 验证 `.env` 文件中的数据库配置

### 问题 2: 数据库连接失败

**症状:**
- `ECONNREFUSED` 错误
- `ER_ACCESS_DENIED_ERROR` 错误
- `ER_BAD_DB_ERROR` 错误

**诊断步骤:**

1. **检查 MySQL 服务状态:**
   ```cmd
   net start | findstr MySQL
   ```

2. **启动 MySQL 服务:**
   ```cmd
   net start MySQL80
   ```

3. **验证数据库连接参数:**
   ```cmd
   mysql -h localhost -P 3306 -u root -p
   ```

4. **检查数据库是否存在:**
   ```sql
   SHOW DATABASES LIKE 'study_system';
   ```

5. **如果数据库不存在，创建它:**
   ```sql
   CREATE DATABASE study_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

### 问题 3: 数据库表缺失

**症状:**
- `ER_NO_SUCH_TABLE` 错误
- 诊断脚本报告表不存在

**解决方案:**

1. **运行 Flyway 迁移:**
   ```cmd
   cd backend
   mvn flyway:migrate
   ```

2. **或手动执行 SQL 脚本:**
   ```cmd
   mysql -h localhost -P 3306 -u root -p study_system < backend/src/main/resources/db/migration/V1__Create_quick_course_tables.sql
   mysql -h localhost -P 3306 -u root -p study_system < backend/src/main/resources/db/migration/V2__Create_student_and_homework_tables.sql
   mysql -h localhost -P 3306 -u root -p study_system < backend/src/main/resources/db/migration/V3__Create_user_tables.sql
   ```

### 问题 4: 测试数据残留

**症状:**
- 诊断脚本报告有测试数据残留
- 测试失败因为数据冲突

**解决方案:**

1. **运行清理脚本:**
   ```cmd
   node cleanup-test-environment.js
   ```

2. **或手动清理:**
   ```sql
   DELETE FROM user WHERE username LIKE 'test_%';
   DELETE FROM course WHERE name LIKE 'test_%';
   DELETE FROM student WHERE student_id LIKE 'test_%';
   ```

### 问题 5: 环境变量未配置

**症状:**
- 诊断脚本报告环境变量缺失
- 测试使用默认值而非预期值

**解决方案:**

1. **检查 `.env` 文件是否存在:**
   ```cmd
   dir e2e-tests\.env
   ```

2. **如果不存在，从示例创建:**
   ```cmd
   copy e2e-tests\.env.example e2e-tests\.env
   ```

3. **编辑 `.env` 文件，设置正确的值:**
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=123456
   DB_NAME=study_system
   TEST_DATA_PREFIX=test_
   ```

## 🚀 完整诊断流程

按以下顺序执行，逐步排查问题：

### 步骤 1: 停止所有残留进程
```cmd
taskkill /F /IM node.exe
```

### 步骤 2: 运行诊断脚本
```cmd
cd e2e-tests
node diagnose-environment.js
```

### 步骤 3: 根据诊断结果采取行动

**如果退出代码为 0:**
- ✅ 环境正常，可以运行测试

**如果退出代码为 1（严重问题）:**
- 按照诊断脚本的建议解决问题
- 重新运行诊断脚本验证

**如果退出代码为 2（警告）:**
- 可以运行测试，但建议解决警告
- 运行清理脚本清理测试数据残留

### 步骤 4: 清理测试数据（如果需要）
```cmd
node cleanup-test-environment.js
```

### 步骤 5: 运行简单测试验证
```cmd
npm test -- tests/config/config-validation.spec.ts --reporter=list
```

### 步骤 6: 如果测试通过，运行完整测试套件
```cmd
npm test
```

## 📊 诊断脚本输出解读

### 环境变量检查
- ✓ 绿色：变量已设置且有效
- ⚠ 黄色：变量未设置但有默认值
- ✗ 红色：必需变量未设置

### 数据库连接
- ✓ 绿色：连接成功
- ✗ 红色：连接失败（查看错误信息）

### 表结构检查
- ✓ 绿色：表存在且可访问
- ✗ 红色：表不存在或无法访问

### 测试数据残留
- ✓ 绿色：无残留数据
- ⚠ 黄色：有残留数据（建议清理）

### 外键约束
- ✓ 绿色：约束存在
- ⚠ 黄色：约束缺失（可能影响数据完整性）

### 数据完整性
- ✓ 绿色：无孤立记录
- ⚠ 黄色：发现孤立记录（需要清理）

## 🔧 高级诊断

### 检查特定表的结构
```cmd
mysql -h localhost -P 3306 -u root -p study_system -e "DESCRIBE homework;"
```

### 检查外键约束
```cmd
mysql -h localhost -P 3306 -u root -p study_system -e "
SELECT 
    TABLE_NAME,
    CONSTRAINT_NAME,
    REFERENCED_TABLE_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE 
    TABLE_SCHEMA = 'study_system' 
    AND REFERENCED_TABLE_NAME IS NOT NULL;
"
```

### 检查索引
```cmd
mysql -h localhost -P 3306 -u root -p study_system -e "SHOW INDEX FROM homework;"
```

### 查看测试数据
```cmd
mysql -h localhost -P 3306 -u root -p study_system -e "
SELECT username, real_name, role FROM user WHERE username LIKE 'test_%' LIMIT 10;
"
```

## 📝 日志和报告

### Playwright 测试报告
- HTML 报告: `e2e-tests/reports/html/index.html`
- JSON 报告: `e2e-tests/reports/json/results.json`
- JUnit 报告: `e2e-tests/reports/junit/results.xml`

### 查看 HTML 报告
```cmd
cd e2e-tests
npm run report
```

### 清理旧报告
```cmd
cd e2e-tests
npm run clean
```

## 🆘 获取帮助

如果诊断脚本无法解决你的问题：

1. **查看详细错误信息**
   - 诊断脚本会提供详细的错误信息和建议

2. **检查日志文件**
   - Playwright 日志
   - MySQL 错误日志

3. **手动验证每个组件**
   - 数据库连接
   - 表结构
   - 环境变量
   - 依赖安装

4. **重新安装依赖**
   ```cmd
   cd e2e-tests
   npm install
   npx playwright install
   ```

## 📚 相关文档

- [配置指南](CONFIG_GUIDE.md)
- [测试数据管理器文档](helpers/test-data-manager.ts)
- [完成总结](REAL_DATA_MIGRATION_COMPLETE.md)
- [任务列表](../.kiro/specs/real-data-e2e-testing/tasks.md)

---

**提示:** 定期运行诊断脚本可以帮助你及早发现问题，保持测试环境的健康状态。
