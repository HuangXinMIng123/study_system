@echo off
REM =====================================================
REM 应用V5数据库迁移脚本
REM 教师系统关键问题修复
REM =====================================================

echo ========================================
echo 应用V5数据库迁移
echo ========================================
echo.

REM 设置数据库连接参数
set DB_HOST=localhost
set DB_PORT=3306
set DB_NAME=study_system
set DB_USER=root
set DB_PASSWORD=123456

echo 连接信息:
echo 主机: %DB_HOST%:%DB_PORT%
echo 数据库: %DB_NAME%
echo 用户: %DB_USER%
echo.

echo 正在应用迁移脚本...
mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% < V5-migration-teacher-system-critical-fixes.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo 迁移成功完成！
    echo ========================================
) else (
    echo.
    echo ========================================
    echo 迁移失败！请检查错误信息。
    echo ========================================
)

echo.
pause
