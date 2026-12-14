# 手动清理环境指南

在运行诊断脚本之前，建议先手动清理环境以确保干净的测试状态。

## 🛑 步骤 1: 停止所有残留进程

### Windows (CMD)

```cmd
REM 查看所有 Node.js 进程
tasklist | findstr node.exe

REM 停止所有 Node.js 进程
taskkill /F /IM node.exe

REM 确认进程已停止
tasklist | findstr node.exe
```

### Windows (PowerShell)

```powershell
# 查看所有 Node.js 进程
Get-Process -Name node -ErrorAction SilentlyContinue

# 停止所有 Node.js 进程
Stop-Process -Name node -Force -ErrorAction SilentlyContinue

# 确认进程已停止
Get-Process -Name node -ErrorAction SilentlyContinue
```

## 🗄️ 步骤 2: 验证 MySQL 服务状态

### 检查 MySQL 服务

```cmd
REM 查看 MySQL 服务状态
net start | findstr MySQL

REM 或使用 sc 命令
sc query MySQL80
```

### 启动 MySQL 服务（如果未运行）

```cmd
REM 启动 MySQL 服务
net start MySQL80

REM 或使用 sc 命令
sc start MySQL80
```

### 验证数据库连接

```cmd
REM 测试连接（会提示输入密码：123456）
mysql -h localhost -P 3306 -u root -p

REM 或直接在命令中指定密码（不安全，仅用于测试）
mysql -h localhost -P 3306 -u root -p123456 -e "SELECT VERSION();"
```

## 🧹 步骤 3: 清理测试数据

### 方法 1: 使用清理脚本（推荐）

```cmd
cd e2e-tests
node cleanup-test-environment.js
```

### 方法 2: 手动 SQL 清理

```cmd
REM 连接到数据库
mysql -h localhost -P 3306 -u root -p123456 study_system
```

然后执行以下 SQL 命令：

```sql
-- 按依赖关系逆序删除测试数据

-- 1. 删除作业提交（依赖作业和学生）
DELETE FROM homework_submission 
WHERE homework_id IN (
    SELECT id FROM homework WHERE course_id IN (
        SELECT id FROM course WHERE name LIKE 'test_%'
    )
);

-- 2. 删除作业（依赖课程）
DELETE FROM homework 
WHERE course_id IN (
    SELECT id FROM course WHERE name LIKE 'test_%'
);

-- 3. 删除课程-学生关联
DELETE FROM course_student 
WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%')
   OR student_id IN (SELECT id FROM student WHERE student_id LIKE 'test_%');

-- 4. 删除考勤记录
DELETE FROM attendance 
WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%')
   OR student_id IN (SELECT id FROM student WHERE student_id LIKE 'test_%');

-- 5. 删除成绩记录
DELETE FROM grade 
WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%')
   OR student_id IN (SELECT id FROM student WHERE student_id LIKE 'test_%');

-- 6. 删除消息
DELETE FROM message 
WHERE sender_id IN (SELECT id FROM user WHERE username LIKE 'test_%')
   OR receiver_id IN (SELECT id FROM user WHERE username LIKE 'test_%');

-- 7. 删除课程
DELETE FROM course WHERE name LIKE 'test_%';

-- 8. 删除学生
DELETE FROM student WHERE student_id LIKE 'test_%';

-- 9. 删除用户
DELETE FROM user WHERE username LIKE 'test_%';

-- 验证清理结果
SELECT 'user' as table_name, COUNT(*) as test_data_count 
FROM user WHERE username LIKE 'test_%'
UNION ALL
SELECT 'course', COUNT(*) FROM course WHERE name LIKE 'test_%'
UNION ALL
SELECT 'student', COUNT(*) FROM student WHERE student_id LIKE 'test_%';
```

### 方法 3: 快速清理（一键命令）

```cmd
mysql -h localhost -P 3306 -u root -p123456 study_system -e "DELETE FROM homework_submission WHERE homework_id IN (SELECT id FROM homework WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%%')); DELETE FROM homework WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%%'); DELETE FROM course_student WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%%') OR student_id IN (SELECT id FROM student WHERE student_id LIKE 'test_%%'); DELETE FROM attendance WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%%') OR student_id IN (SELECT id FROM student WHERE student_id LIKE 'test_%%'); DELETE FROM grade WHERE course_id IN (SELECT id FROM course WHERE name LIKE 'test_%%') OR student_id IN (SELECT id FROM student WHERE student_id LIKE 'test_%%'); DELETE FROM message WHERE sender_id IN (SELECT id FROM user WHERE username LIKE 'test_%%') OR receiver_id IN (SELECT id FROM user WHERE username LIKE 'test_%%'); DELETE FROM course WHERE name LIKE 'test_%%'; DELETE FROM student WHERE student_id LIKE 'test_%%'; DELETE FROM user WHERE username LIKE 'test_%%';"
```

## 📁 步骤 4: 清理测试报告和工件

```cmd
cd e2e-tests

REM 清理 Playwright 报告
npm run clean

REM 或手动删除
rmdir /S /Q reports\html
rmdir /S /Q reports\json
rmdir /S /Q reports\junit
rmdir /S /Q reports\screenshots
rmdir /S /Q test-results
```

## ✅ 步骤 5: 验证清理结果

### 验证进程

```cmd
REM 应该没有 node.exe 进程
tasklist | findstr node.exe
```

### 验证数据库

```cmd
mysql -h localhost -P 3306 -u root -p123456 study_system -e "SELECT COUNT(*) as test_users FROM user WHERE username LIKE 'test_%'; SELECT COUNT(*) as test_courses FROM course WHERE name LIKE 'test_%'; SELECT COUNT(*) as test_students FROM student WHERE student_id LIKE 'test_%';"
```

预期输出：所有计数都应该为 0

### 验证文件系统

```cmd
REM 检查报告目录是否为空
dir e2e-tests\reports\html
dir e2e-tests\test-results
```

## 🔍 步骤 6: 运行诊断脚本

清理完成后，运行诊断脚本验证环境：

```cmd
cd e2e-tests
node diagnose-environment.js
```

预期结果：
- 退出代码 0：一切正常
- 退出代码 1：发现严重问题（需要解决）
- 退出代码 2：发现警告（可以继续，但建议解决）

## 🚀 步骤 7: 运行验证测试

环境清理并验证通过后，运行简单的验证测试：

```cmd
cd e2e-tests

REM 运行配置验证测试
npm test -- tests/config/config-validation.spec.ts --reporter=list

REM 如果通过，运行数据管理器测试
npm test -- tests/test-data-manager.spec.ts --reporter=list --grep="数据库连接管理"
```

## ⚠️ 常见问题

### 问题 1: 无法停止 Node 进程

**症状**: `taskkill` 命令失败或进程仍在运行

**解决方案**:
```cmd
REM 使用管理员权限运行 CMD
REM 然后执行
taskkill /F /IM node.exe /T
```

### 问题 2: MySQL 服务无法启动

**症状**: `net start MySQL80` 失败

**解决方案**:
```cmd
REM 检查服务状态
sc query MySQL80

REM 查看错误日志
type "C:\ProgramData\MySQL\MySQL Server 8.0\Data\*.err"

REM 尝试重启服务
net stop MySQL80
net start MySQL80
```

### 问题 3: 数据库连接被拒绝

**症状**: `ERROR 1045 (28000): Access denied`

**解决方案**:
1. 验证密码是否正确（默认：123456）
2. 检查用户权限：
   ```sql
   mysql -u root -p
   SELECT user, host FROM mysql.user WHERE user='root';
   SHOW GRANTS FOR 'root'@'localhost';
   ```

### 问题 4: 外键约束错误

**症状**: `Cannot delete or update a parent row: a foreign key constraint fails`

**解决方案**:
```sql
-- 临时禁用外键检查
SET FOREIGN_KEY_CHECKS = 0;

-- 执行清理操作
DELETE FROM user WHERE username LIKE 'test_%';
-- ... 其他删除操作

-- 重新启用外键检查
SET FOREIGN_KEY_CHECKS = 1;
```

### 问题 5: 测试数据无法完全清理

**症状**: 诊断脚本仍报告有测试数据残留

**解决方案**:
```sql
-- 查看具体的残留数据
SELECT id, username, real_name FROM user WHERE username LIKE 'test_%';
SELECT id, name, course_code FROM course WHERE name LIKE 'test_%';
SELECT id, student_id, name FROM student WHERE student_id LIKE 'test_%';

-- 手动删除特定记录
DELETE FROM user WHERE id IN (具体ID);
```

## 📋 清理检查清单

完成以下检查后，环境应该已经清理干净：

- [ ] 所有 Node.js 进程已停止
- [ ] MySQL 服务正在运行
- [ ] 可以连接到数据库
- [ ] 所有测试数据已删除（user, course, student 表中无 test_ 前缀数据）
- [ ] 所有关联数据已删除（homework_submission, attendance, grade, message）
- [ ] 测试报告目录已清空
- [ ] 诊断脚本运行成功（退出代码 0 或 2）

## 🎯 下一步

环境清理完成后，你可以：

1. **运行完整测试套件**
   ```cmd
   npm test
   ```

2. **运行特定模块测试**
   ```cmd
   npm test -- tests/homework-real-data.spec.ts
   ```

3. **运行属性测试**
   ```cmd
   npm run test:properties
   ```

4. **查看测试报告**
   ```cmd
   npm run report
   ```

## 📚 相关文档

- [诊断指南](DIAGNOSTIC_GUIDE.md)
- [配置指南](CONFIG_GUIDE.md)
- [TestDataManager 修复](TESTDATAMANAGER_FIXES.md)
- [完成总结](REAL_DATA_MIGRATION_COMPLETE.md)

---

**提示**: 建议在每次运行测试前都执行快速清理，以确保测试环境的一致性。
