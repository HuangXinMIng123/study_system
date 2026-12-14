# 修复缺失的数据库表

## 问题

诊断脚本发现以下表缺失：
- ❌ `attendance` (考勤表)
- ❌ `grade` (成绩表)
- ❌ `message` (消息表)

这些表是测试所需的，但不在原始的数据库迁移脚本中。

## 解决方案

### 方法 1: 使用批处理脚本（推荐）

```cmd
cd e2e-tests
create-tables.bat
```

这个脚本会：
1. 自动查找 MySQL 命令行工具
2. 执行 SQL 脚本创建表
3. 验证创建结果

### 方法 2: 使用 MySQL Workbench

1. 打开 MySQL Workbench
2. 连接到 `study_system` 数据库
3. 打开文件 `e2e-tests/create-missing-tables.sql`
4. 执行脚本

### 方法 3: 手动执行 SQL

如果你的 MySQL 在 PATH 中：

```cmd
cd e2e-tests
mysql -h localhost -P 3306 -u root -p123456 study_system < create-missing-tables.sql
```

### 方法 4: 使用 Flyway 迁移

如果你有 Maven：

```cmd
cd backend
mvn flyway:migrate
```

这会执行新创建的迁移脚本 `V4__Create_attendance_grade_message_tables.sql`

## 表结构说明

### attendance (考勤表)

```sql
CREATE TABLE attendance (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,           -- 课程ID
    student_id BIGINT NOT NULL,          -- 学生ID
    date DATE NOT NULL,                  -- 考勤日期
    status VARCHAR(20) NOT NULL,         -- 状态: present, absent, late, excused
    check_in_time DATETIME,              -- 签到时间
    notes TEXT,                          -- 备注
    create_time DATETIME NOT NULL,
    update_time DATETIME NOT NULL,
    FOREIGN KEY (course_id) REFERENCES course (id),
    FOREIGN KEY (student_id) REFERENCES student (id)
);
```

### grade (成绩表)

```sql
CREATE TABLE grade (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL,           -- 课程ID
    student_id BIGINT NOT NULL,          -- 学生ID
    grade_type VARCHAR(20) NOT NULL,     -- 类型: homework, exam, quiz, project, final
    score DECIMAL(5,2) NOT NULL,         -- 得分
    max_score DECIMAL(5,2) NOT NULL,     -- 满分
    weight DECIMAL(3,2) NOT NULL,        -- 权重
    notes TEXT,                          -- 备注
    create_time DATETIME NOT NULL,
    update_time DATETIME NOT NULL,
    FOREIGN KEY (course_id) REFERENCES course (id),
    FOREIGN KEY (student_id) REFERENCES student (id)
);
```

### message (消息表)

```sql
CREATE TABLE message (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sender_id BIGINT NOT NULL,           -- 发送者ID
    receiver_id BIGINT NOT NULL,         -- 接收者ID
    title VARCHAR(200) NOT NULL,         -- 标题
    content TEXT NOT NULL,               -- 内容
    type VARCHAR(20) NOT NULL,           -- 类型: system, personal, announcement
    status VARCHAR(20) NOT NULL,         -- 状态: unread, read, archived
    sent_at DATETIME NOT NULL,           -- 发送时间
    read_at DATETIME,                    -- 阅读时间
    create_time DATETIME NOT NULL,
    update_time DATETIME NOT NULL,
    FOREIGN KEY (sender_id) REFERENCES user (id),
    FOREIGN KEY (receiver_id) REFERENCES user (id)
);
```

## 验证

创建表后，运行诊断脚本验证：

```cmd
cd e2e-tests
node diagnose-environment.js
```

预期输出应该显示：
```
✓ attendance: 0 条记录, 10 个字段
✓ grade: 0 条记录, 10 个字段
✓ message: 0 条记录, 12 个字段
```

## 为什么需要这些表？

### attendance (考勤表)
- 任务 14: 迁移考勤测试到真实数据
- 测试文件: `attendance-real-data.spec.ts`, `attendance-crud-pbt.spec.ts`

### grade (成绩表)
- 用于存储学生的各类成绩
- 支持多种成绩类型（作业、考试、测验、项目、期末）
- TestDataManager 已支持创建和清理

### message (消息表)
- 任务 16: 迁移消息中心测试到真实数据
- 支持系统消息、个人消息、公告
- TestDataManager 已支持创建和清理

## 故障排除

### 问题 1: MySQL 命令行工具未找到

**解决方案**:
1. 使用 MySQL Workbench 手动执行 SQL
2. 或将 MySQL bin 目录添加到 PATH:
   ```cmd
   set PATH=%PATH%;C:\Program Files\MySQL\MySQL Server 8.0\bin
   ```

### 问题 2: 外键约束错误

**症状**: `Cannot add foreign key constraint`

**解决方案**:
确保 `user`, `course`, `student` 表已存在：
```sql
SHOW TABLES LIKE 'user';
SHOW TABLES LIKE 'course';
SHOW TABLES LIKE 'student';
```

### 问题 3: 表已存在

**症状**: `Table 'attendance' already exists`

**解决方案**:
这是正常的，SQL 脚本使用 `CREATE TABLE IF NOT EXISTS`，不会报错。

### 问题 4: 权限不足

**症状**: `Access denied for user 'root'@'localhost'`

**解决方案**:
1. 验证密码是否正确（默认：123456）
2. 检查用户权限：
   ```sql
   SHOW GRANTS FOR 'root'@'localhost';
   ```

## 下一步

表创建成功后：

1. **重新运行诊断**
   ```cmd
   node diagnose-environment.js
   ```

2. **运行测试验证**
   ```cmd
   npm test -- tests/test-data-manager.spec.ts --reporter=list
   ```

3. **运行完整测试套件**
   ```cmd
   npm test
   ```

## 相关文件

- `e2e-tests/create-missing-tables.sql` - SQL 脚本
- `e2e-tests/create-tables.bat` - 批处理脚本
- `backend/src/main/resources/db/migration/V4__Create_attendance_grade_message_tables.sql` - Flyway 迁移脚本
- `e2e-tests/helpers/test-data-manager.ts` - 已支持这些表

---

**提示**: 创建表后，TestDataManager 将能够完整支持所有测试数据的创建和清理。
