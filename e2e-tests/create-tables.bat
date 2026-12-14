@echo off
REM 创建缺失的数据库表

echo ========================================
echo 创建缺失的数据库表
echo ========================================
echo.

REM 尝试常见的 MySQL 安装路径
set MYSQL_PATHS="C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysql.exe" "C:\MySQL\bin\mysql.exe"

set MYSQL_FOUND=0

for %%p in (%MYSQL_PATHS%) do (
    if exist %%p (
        set MYSQL_CMD=%%p
        set MYSQL_FOUND=1
        goto :found
    )
)

:found
if %MYSQL_FOUND%==0 (
    echo ✗ 未找到 MySQL 命令行工具
    echo.
    echo 请手动执行以下 SQL 脚本:
    echo   文件: create-missing-tables.sql
    echo.
    echo 或者在 MySQL Workbench 中执行该脚本
    pause
    exit /b 1
)

echo 找到 MySQL: %MYSQL_CMD%
echo.
echo 正在创建表...
echo.

%MYSQL_CMD% -h localhost -P 3306 -u root -p123456 study_system < create-missing-tables.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✓ 表创建成功！
    echo.
    echo 已创建以下表:
    echo   - attendance (考勤表)
    echo   - grade (成绩表)
    echo   - message (消息表)
    echo.
    echo 现在可以重新运行诊断脚本验证:
    echo   node diagnose-environment.js
) else (
    echo.
    echo ✗ 表创建失败
    echo.
    echo 请检查:
    echo   1. MySQL 服务是否运行
    echo   2. 数据库连接参数是否正确
    echo   3. 用户是否有创建表的权限
)

echo.
pause
