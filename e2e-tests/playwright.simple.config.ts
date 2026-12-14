import { defineConfig } from '@playwright/test';

/**
 * 简单测试配置 - 用于快速验证
 */
export default defineConfig({
    testDir: './tests',
    timeout: 10 * 1000,
    fullyParallel: false,
    workers: 1,
    reporter: 'list',
    use: {
        actionTimeout: 5000,
    },
    projects: [
        {
            name: 'simple',
            testMatch: '**/simple-verification.spec.ts',
        },
    ],
});
