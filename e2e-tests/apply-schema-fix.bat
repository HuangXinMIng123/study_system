@echo off
REM Apply schema fixes for Quick Course E2E Tests
REM This script applies the necessary database schema changes

echo ========================================
echo Applying Schema Fixes for E2E Tests
echo ========================================
echo.

REM Check if MySQL is accessible
mysql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: MySQL client not found in PATH
    echo Please install MySQL client or add it to your PATH
    pause
    exit /b 1
)

echo Connecting to database: study_system
echo Host: localhost:3306
echo User: root
echo.

REM Apply the schema fixes
mysql -h localhost -P 3306 -u root -p123456 study_system < fix-schema-for-tests.sql

if %errorlevel% equ 0 (
    echo.
    echo ========================================
    echo Schema fixes applied successfully!
    echo ========================================
    echo.
    echo The following changes were made:
    echo - course.course_code: VARCHAR(100)
    echo - user.username: VARCHAR(100)
    echo.
    echo You can now run the E2E tests.
) else (
    echo.
    echo ========================================
    echo ERROR: Failed to apply schema fixes
    echo ========================================
    echo.
    echo Please check:
    echo 1. MySQL server is running
    echo 2. Database credentials are correct
    echo 3. You have ALTER TABLE permissions
)

echo.
pause
