@echo off
REM Apply schema fixes using Docker MySQL container

echo ========================================
echo Applying Schema Fixes via Docker
echo ========================================
echo.

echo Fixing course.course_code column...
docker exec study_system_mysql mysql -u root -p123456 study_system -e "ALTER TABLE course MODIFY COLUMN course_code VARCHAR(100);"

if %errorlevel% equ 0 (
    echo [OK] course.course_code updated to VARCHAR(100)
) else (
    echo [ERROR] Failed to update course.course_code
    pause
    exit /b 1
)

echo.
echo Fixing user.username column...
docker exec study_system_mysql mysql -u root -p123456 study_system -e "ALTER TABLE user MODIFY COLUMN username VARCHAR(100);"

if %errorlevel% equ 0 (
    echo [OK] user.username updated to VARCHAR(100)
) else (
    echo [ERROR] Failed to update user.username
    pause
    exit /b 1
)

echo.
echo ========================================
echo Schema fixes applied successfully!
echo ========================================
echo.
pause
