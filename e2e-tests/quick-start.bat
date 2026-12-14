@echo off
REM E2E 测试环境快速启动脚本
REM 自动执行清理、诊断和验证流程

echo ========================================
echo E2E 测试环境快速启动
echo ========================================
echo.

REM 步骤 1: 停止残留进程
echo [1/5] 停止残留的 Node.js 进程...
taskkill /F /IM node.exe >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   ✓ Node.js 进程已停止
) else (
    echo   ℹ️  没有发现运行中的 Node.js 进程
)
echo.

REM 步骤 2: 检查 MySQL 服务
echo [2/5] 检查 MySQL 服务状态...
sc query MySQL80 | find "RUNNING" >nul
if %ERRORLEVEL% EQU 0 (
    echo   ✓ MySQL 服务正在运行
) else (
    echo   ⚠ MySQL 服务未运行，尝试启动...
    net start MySQL80 >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo   ✓ MySQL 服务已启动
    ) else (
        echo   ✗ MySQL 服务启动失败，请手动启动
        echo   命令: net start MySQL80
        pause
        exit /b 1
    )
)
echo.

REM 步骤 3: 运行诊断脚本
echo [3/5] 运行环境诊断...
node diagnose-environment.js
set DIAG_EXIT_CODE=%ERRORLEVEL%

if %DIAG_EXIT_CODE% EQU 0 (
    echo.
    echo   ✅ 诊断通过！环境正常
) else if %DIAG_EXIT_CODE% EQU 2 (
    echo.
    echo   ⚠️  诊断发现警告，但可以继续
    echo   建议运行清理脚本: node cleanup-test-environment.js
) else (
    echo.
    echo   ❌ 诊断发现严重问题，请查看上面的错误信息
    echo.
    echo   常见解决方案:
    echo   1. 检查数据库连接: mysql -h localhost -P 3306 -u root -p
    echo   2. 运行清理脚本: node cleanup-test-environment.js
    echo   3. 查看诊断指南: DIAGNOSTIC_GUIDE.md
    echo.
    pause
    exit /b 1
)
echo.

REM 步骤 4: 询问是否清理测试数据
if %DIAG_EXIT_CODE% EQU 2 (
    echo [4/5] 发现测试数据残留
    set /p CLEANUP="是否清理测试数据? (Y/N): "
    if /i "%CLEANUP%"=="Y" (
        echo   运行清理脚本...
        node cleanup-test-environment.js
        if %ERRORLEVEL% EQU 0 (
            echo   ✓ 清理完成
        ) else (
            echo   ⚠ 清理过程中出现错误
        )
    ) else (
        echo   ℹ️  跳过清理
    )
) else (
    echo [4/5] 环境清洁，无需清理
)
echo.

REM 步骤 5: 询问是否运行验证测试
echo [5/5] 准备运行验证测试
set /p RUN_TEST="是否运行验证测试? (Y/N): "
if /i "%RUN_TEST%"=="Y" (
    echo.
    echo   运行配置验证测试...
    echo   ========================================
    npx playwright test tests/config/config-validation.spec.ts --reporter=list
    
    if %ERRORLEVEL% EQU 0 (
        echo.
        echo   ✅ 验证测试通过！
        echo.
        echo   你现在可以运行完整测试套件:
        echo   - npm test                    (运行所有测试)
        echo   - npm run test:properties     (运行属性测试)
        echo   - npm run test:unit           (运行单元测试)
        echo   - npm run report              (查看测试报告)
    ) else (
        echo.
        echo   ⚠️  验证测试失败
        echo   请查看上面的错误信息并解决问题
    )
) else (
    echo   ℹ️  跳过验证测试
    echo.
    echo   环境已准备就绪，你可以手动运行测试:
    echo   - npm test
    echo   - npm run test:properties
    echo   - npm run test:unit
)

echo.
echo ========================================
echo 快速启动完成
echo ========================================
echo.
pause
