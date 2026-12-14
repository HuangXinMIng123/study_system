-- Active: 1773632689733@@127.0.0.1@3306@study_system
-- Active: 1773632689733@@127.0.0.1@3306@classroom_game
# 数据库迁移指南

> [!IMPORTANT]
> **当前数据库信息**
> - **数据库类型**: MySQL 8.0 (Schema: `study_system`)
> - **数据版本**: V10 (Latest)
> - **添加/确认时间**: 2026-04-04 15:05 (CST)
> - **操作人员**: Antigravity (AI Assistant)

- Last updated: 2026-04-04
- Maintainers: Antigravity

## 概述

本指南说明如何应用V5数据库迁移，该迁移为教师系统关键问题修复项目添加必要的数据库表结构。

## 迁移方式选择

根据您的环境和需求，选择以下任一方式：

### 方式1: 使用Flyway自动迁移（推荐用于开发环境）

**优点**:
- 自动化，无需手动操作
- 版本控制，可追踪迁移历史
- 支持回滚和重复执行

**步骤**:

1. **启用Flyway**

编辑 `backend/src/main/resources/application.yml`，将Flyway启用：

```yaml
spring:
  flyway:
    enabled: true  # 改为true
    baseline-on-migrate: true
    locations: classpath:db/migration
    encoding: UTF-8
```

2. **启动应用**

```bash
cd backend
mvn spring-boot:run
```

Flyway会自动检测并执行V5迁移脚本。

3. **验证迁移**

查看应用日志，确认迁移成功：

```
INFO  o.f.core.internal.command.DbMigrate - Successfully applied 1 migration to schema `study_system`
```

### 方式2: 使用批处理脚本（推荐用于生产环境）

**优点**:
- 可控性强，可在维护窗口执行
- 不依赖应用启动
- 适合生产环境部署

**步骤**:

1. **配置数据库连接**

编辑 `backend/scripts/apply-v5-migration.bat`，修改数据库连接参数：

```batch
set DB_HOST=localhost
set DB_PORT=3306
set DB_NAME=study_system
set DB_USER=root
set DB_PASSWORD=123456
```

2. **执行迁移**

```bash
cd backend/scripts
apply-v5-migration.bat
```

3. **验证迁移**

```bash
mysql -h localhost -u root -p study_system < verify-v5-migration.sql
```

### 方式3: 手动执行SQL（用于特殊情况）

**适用场景**:
- 需要自定义迁移过程
- 数据库权限受限
- 需要分步执行

**步骤**:

1. **连接数据库**

```bash
mysql -h localhost -u root -p
```

2. **选择数据库**

```sql
USE study_system;
```

3. **执行迁移脚本**

```sql
SOURCE /path/to/backend/scripts/V5-migration-teacher-system-critical-fixes.sql;
```

或者直接：

```bash
mysql -h localhost -u root -p study_system < backend/scripts/V5-migration-teacher-system-critical-fixes.sql
```