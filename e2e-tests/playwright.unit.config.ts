import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '.env') });

/**
 * Playwright 配置文件 - 仅用于单元测试和属性测试
 * 不启动 web 服务器，用于测试核心组件
 */
export default defineConfig({
    testDir: './tests',
    timeout: 60 * 1000,
    expect: {
        timeout: 10000
    },
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: 0,
    workers: 1,
    reporter: [
        ['list'],
        ['html', { outputFolder: 'reports/html-unit' }],
        ['json', { outputFile: 'reports/json/unit-results.json' }]
    ],
    use: {
        screenshot: 'only-on-failure',
        trace: 'on-first-retry',
        actionTimeout: 10000,
    },
    projects: [
        {
            name: 'unit-tests',
            testMatch: [
                '**/test-data-manager-unit.spec.ts',
                '**/test-data-manager.spec.ts',
                '**/test-data-manager-pbt.spec.ts',
                '**/test-data-cleanup-isolation-pbt.spec.ts',
                '**/test-data-create-pbt.spec.ts',
                '**/playwright-mcp-wrapper-unit.spec.ts',
                '**/data-consistency-validator-pbt.spec.ts',
                '**/data-consistency-list-validation-pbt.spec.ts',
                '**/data-consistency-aggregation-pbt.spec.ts',
                '**/config/*.spec.ts'
            ],
        },
        {
            name: 'e2e-pbt-tests',
            testMatch: [
                '**/auth-login-token-storage-pbt.spec.ts',
                '**/auth-login-failure-pbt.spec.ts',
                '**/auth-user-creation-integrity-pbt.spec.ts',
                '**/students-list-consistency-pbt.spec.ts',
                '**/students-enrollment-integrity-pbt.spec.ts'
            ],
            use: {
                baseURL: 'http://localhost:5173',
            }
        },
    ],
});
