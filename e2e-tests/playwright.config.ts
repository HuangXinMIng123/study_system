import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '.env') });

/**
 * Playwright 配置文件
 * 教师端智慧教学系统端到端自动化测试
 * 
 * 需求覆盖:
 * - 9.1: 支持Chromium浏览器测试
 * - 9.2: 支持Firefox浏览器测试
 * - 9.3: 支持WebKit浏览器测试
 * - 9.4: 支持移动设备测试
 * - 15.1: 配置测试执行参数
 * - 15.2: 配置并行执行和重试策略
 * - 15.3: 配置HTML报告输出
 * - 15.4: 配置JSON报告输出
 */
export default defineConfig({
    // 测试目录
    testDir: './tests',

    // 测试超时设置
    timeout: 30 * 1000,
    expect: {
        timeout: 5000
    },

    // 并行执行配置
    fullyParallel: true,
    forbidOnly: !!process.env.CI,

    // 失败重试策略
    retries: process.env.CI ? 2 : 0,

    // 并行工作进程数
    workers: process.env.CI ? 2 : 4,

    // 报告配置
    reporter: [
        ['html', { outputFolder: 'reports/html' }],
        ['json', { outputFile: 'reports/json/results.json' }],
        ['junit', { outputFile: 'reports/junit/results.xml' }],
        ['list']
    ],

    // 全局设置
    use: {
        // 基础 URL - 教师端系统
        baseURL: process.env.BASE_URL || 'http://localhost:5173',

        // 截图设置
        screenshot: 'only-on-failure',

        // 视频录制
        video: 'retain-on-failure',

        // 追踪
        trace: 'on-first-retry',

        // 浏览器上下文选项
        ignoreHTTPSErrors: true,

        // 等待设置
        actionTimeout: 10000,
        navigationTimeout: 30000,
    },

    // 全局预检（数据库/后端连通性）
    globalSetup: './global-setup.ts',

    // 测试项目配置 - 多浏览器和设备支持
    projects: [
        // 使用系统安装的 Google Chrome（非 Playwright 自带 Chromium）
        {
            name: 'chrome',
            use: {
                ...devices['Desktop Chrome'],
                channel: 'chrome',
                viewport: { width: 1920, height: 1080 }
            }
        },

        // 需求 9.1: Chromium浏览器测试
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1920, height: 1080 }
            },
        },

        // 需求 9.2: Firefox浏览器测试
        {
            name: 'firefox',
            use: {
                ...devices['Desktop Firefox'],
                viewport: { width: 1920, height: 1080 }
            },
        },

        // 需求 9.3: WebKit浏览器测试
        {
            name: 'webkit',
            use: {
                ...devices['Desktop Safari'],
                viewport: { width: 1920, height: 1080 }
            },
        },

        // 需求 9.4: 移动设备测试
        {
            name: 'mobile-chrome',
            use: { ...devices['Pixel 5'] },
        },
        {
            name: 'mobile-safari',
            use: { ...devices['iPhone 12'] },
        },
    ],

    // Web 服务器配置（如果需要自动启动）
    webServer: {
        command: 'cd ../teachrt_systrm && npm run dev',
        url: process.env.BASE_URL || 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000,
    },
});
