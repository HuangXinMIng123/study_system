/**
 * 错误处理辅助工具类
 * 
 * 提供测试执行错误处理、系统错误检测、重试机制等功能
 */

import { Page, TestInfo } from '@playwright/test';

export interface TestContext {
    page: Page;
    testInfo: TestInfo;
}

export interface SystemError {
    type: ErrorType;
    message: string | null;
    consoleErrors: string[];
    networkErrors: NetworkError[];
    timestamp: Date;
}

export interface NetworkError {
    url: string;
    status: number;
    statusText: string;
    method: string;
}

export type ErrorType = 'Network' | 'Authentication' | 'JavaScript' | 'UI' | 'Performance' | 'Unknown';

export interface RetryOptions {
    maxRetries?: number;
    delay?: number;
    backoff?: number;
}

export class ErrorHandler {
    private consoleErrors: string[] = [];
    private networkErrors: NetworkError[] = [];

    /**
     * 初始化错误监听
     * @param page 页面对象
     */
    async initializeErrorListeners(page: Page): Promise<void> {
        // 监听控制台错误
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                this.consoleErrors.push(msg.text());
            }
        });

        // 监听页面错误
        page.on('pageerror', (error) => {
            this.consoleErrors.push(`Page Error: ${error.message}`);
        });

        // 监听网络请求失败
        page.on('response', (response) => {
            if (response.status() >= 400) {
                this.networkErrors.push({
                    url: response.url(),
                    status: response.status(),
                    statusText: response.statusText(),
                    method: response.request().method()
                });
            }
        });

        // 监听请求失败
        page.on('requestfailed', (request) => {
            this.networkErrors.push({
                url: request.url(),
                status: 0,
                statusText: 'Request Failed',
                method: request.method()
            });
        });
    }

    /**
     * 处理测试执行错误
     * @param error 错误对象
     * @param context 测试上下文
     */
    async handleTestError(error: Error, context: TestContext): Promise<void> {
        const { page, testInfo } = context;

        try {
            // 1. 捕获截图
            const screenshotPath = await this.captureScreenshot(page, testInfo);

            // 2. 收集日志
            const logs = await this.collectLogs(page);

            // 3. 记录错误详情
            await this.logError(error, context, logs, screenshotPath);

            // 4. 尝试恢复（如果可能）
            await this.attemptRecovery(context);
        } catch (recoveryError) {
            console.error('Error during error handling:', recoveryError);
        }
    }

    /**
     * 检测系统错误
     * @param page 页面对象
     * @returns 系统错误信息或null
     */
    async detectSystemError(page: Page): Promise<SystemError | null> {
        // 检查页面错误消息
        const errorMessage = await this.getPageErrorMessage(page);

        // 获取收集的错误
        const consoleErrors = [...this.consoleErrors];
        const networkErrors = [...this.networkErrors];

        if (errorMessage || consoleErrors.length > 0 || networkErrors.length > 0) {
            return {
                type: this.categorizeError(errorMessage, consoleErrors, networkErrors),
                message: errorMessage,
                consoleErrors,
                networkErrors,
                timestamp: new Date()
            };
        }

        return null;
    }

    /**
     * 错误分类
     * @param message 错误消息
     * @param consoleErrors 控制台错误
     * @param networkErrors 网络错误
     * @returns 错误类型
     */
    categorizeError(
        message: string | null,
        consoleErrors: string[],
        networkErrors: NetworkError[]
    ): ErrorType {
        // 网络错误
        if (networkErrors.length > 0) {
            return 'Network';
        }

        // 认证错误
        if (message?.includes('认证') || message?.includes('登录') || message?.includes('unauthorized')) {
            return 'Authentication';
        }

        // JavaScript错误
        if (consoleErrors.some(e =>
            e.includes('TypeError') ||
            e.includes('ReferenceError') ||
            e.includes('SyntaxError')
        )) {
            return 'JavaScript';
        }

        // UI错误
        if (message?.includes('元素') || message?.includes('定位') || message?.includes('element')) {
            return 'UI';
        }

        // 性能错误
        if (message?.includes('timeout') || message?.includes('超时')) {
            return 'Performance';
        }

        return 'Unknown';
    }

    /**
     * 捕获截图
     * @param page 页面对象
     * @param testInfo 测试信息
     * @returns 截图路径
     */
    private async captureScreenshot(page: Page, testInfo: TestInfo): Promise<string> {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const screenshotPath = `reports/screenshots/error-${timestamp}.png`;

        try {
            await page.screenshot({
                path: screenshotPath,
                fullPage: true
            });

            // 附加到测试报告
            await testInfo.attach('error-screenshot', {
                path: screenshotPath,
                contentType: 'image/png'
            });

            return screenshotPath;
        } catch (error) {
            console.error('Failed to capture screenshot:', error);
            return '';
        }
    }

    /**
     * 收集日志
     * @param page 页面对象
     * @returns 日志数组
     */
    private async collectLogs(page: Page): Promise<string[]> {
        const logs: string[] = [];

        // 添加控制台错误
        logs.push(...this.consoleErrors.map(error => `Console: ${error}`));

        // 添加网络错误
        logs.push(...this.networkErrors.map(error =>
            `Network: ${error.method} ${error.url} - ${error.status} ${error.statusText}`
        ));

        // 获取页面URL和标题
        try {
            logs.push(`Page URL: ${page.url()}`);
            logs.push(`Page Title: ${await page.title()}`);
        } catch (error) {
            logs.push(`Failed to get page info: ${error}`);
        }

        return logs;
    }

    /**
     * 记录错误详情
     * @param error 错误对象
     * @param context 测试上下文
     * @param logs 日志数组
     * @param screenshotPath 截图路径
     */
    private async logError(
        error: Error,
        context: TestContext,
        logs: string[],
        screenshotPath: string
    ): Promise<void> {
        const errorDetails = {
            testName: context.testInfo.title,
            error: {
                name: error.name,
                message: error.message,
                stack: error.stack
            },
            logs,
            screenshotPath,
            timestamp: new Date().toISOString()
        };

        console.error('Test Error Details:', JSON.stringify(errorDetails, null, 2));
    }

    /**
     * 尝试恢复
     * @param context 测试上下文
     */
    private async attemptRecovery(context: TestContext): Promise<void> {
        const { page } = context;

        try {
            // 尝试刷新页面
            await page.reload({ waitUntil: 'networkidle' });

            // 清除错误状态
            this.clearErrors();
        } catch (error) {
            console.error('Recovery attempt failed:', error);
        }
    }

    /**
     * 获取页面错误消息
     * @param page 页面对象
     * @returns 错误消息或null
     */
    private async getPageErrorMessage(page: Page): Promise<string | null> {
        try {
            // 尝试多种错误消息选择器
            const errorSelectors = [
                '.error-message',
                '.alert-error',
                '.notification-error',
                '[data-testid="error-message"]',
                '.ant-message-error',
                '.el-message--error'
            ];

            for (const selector of errorSelectors) {
                const element = page.locator(selector).first();
                if (await element.isVisible()) {
                    return await element.textContent();
                }
            }

            return null;
        } catch (error) {
            return null;
        }
    }

    /**
     * 清除错误状态
     */
    clearErrors(): void {
        this.consoleErrors = [];
        this.networkErrors = [];
    }

    /**
     * 获取错误统计
     * @returns 错误统计信息
     */
    getErrorStats(): {
        consoleErrorCount: number;
        networkErrorCount: number;
        totalErrors: number;
    } {
        return {
            consoleErrorCount: this.consoleErrors.length,
            networkErrorCount: this.networkErrors.length,
            totalErrors: this.consoleErrors.length + this.networkErrors.length
        };
    }
}

/**
 * 重试处理器
 */
export class RetryHandler {
    /**
     * 重试操作
     * @param operation 操作函数
     * @param options 重试选项
     * @returns 操作结果
     */
    async retryOperation<T>(
        operation: () => Promise<T>,
        options: RetryOptions = {}
    ): Promise<T> {
        const {
            maxRetries = 3,
            delay = 1000,
            backoff = 2
        } = options;

        let lastError: Error;

        for (let i = 0; i < maxRetries; i++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error as Error;

                if (i < maxRetries - 1) {
                    const waitTime = delay * Math.pow(backoff, i);
                    await this.wait(waitTime);
                }
            }
        }

        throw lastError!;
    }

    /**
     * 等待指定时间
     * @param ms 毫秒数
     */
    private async wait(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}