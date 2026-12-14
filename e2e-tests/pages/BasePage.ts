import { Page } from '@playwright/test';
import { ErrorHandler, RetryHandler } from '../helpers/error-handler';

/**
 * BasePage - 页面对象基类
 * 
 * 提供所有页面对象的通用功能:
 * - 导航方法 (goto, waitForLoad)
 * - 通用操作方法 (click, fill, getText, isVisible)
 * - 错误检测方法 (getErrorMessage, hasError)
 * - 与ErrorHandler和BugReporter的集成
 * 
 * 所有页面对象类都应该继承此基类
 */
export class BasePage {
    protected page: Page;
    protected baseURL: string;
    protected errorHandler: ErrorHandler;
    protected retryHandler: RetryHandler;

    constructor(page: Page) {
        this.page = page;
        this.baseURL = process.env.BASE_URL || 'http://localhost:5173';
        this.errorHandler = new ErrorHandler();
        this.retryHandler = new RetryHandler();

        // 初始化错误监听
        this.initializeErrorHandling();
    }

    /**
     * 初始化错误处理
     */
    private async initializeErrorHandling(): Promise<void> {
        await this.errorHandler.initializeErrorListeners(this.page);
    }

    /**
     * 导航到指定路径
     * @param path - 相对路径 (例如: '/login', '/dashboard')
     * @param options - 导航选项
     */
    async goto(path: string, options?: { waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' }): Promise<void> {
        const url = this.buildUrl(path);

        try {
            await this.retryHandler.retryOperation(async () => {
                await this.page.goto(url, {
                    waitUntil: options?.waitUntil || 'domcontentloaded',
                    timeout: 30000
                });
            }, { maxRetries: 3, delay: 1000 });

            // 等待页面稳定
            await this.waitForLoad();

        } catch (error) {
            throw new Error(`Failed to navigate to ${url}: ${error}`);
        }
    }

    /**
     * 构建导航URL
     * teachrt_systrm 前端使用 HashRouter，路由需要形如 /#/login
     */
    private buildUrl(path: string): string {
        // 绝对URL直接返回
        if (path.startsWith('http://') || path.startsWith('https://')) {
            return path;
        }

        // 规范化相对路径
        const normalizedPath = path.startsWith('/') ? path : `/${path}`;

        // 如果已经包含 hash（例如 /#/login 或 #/login），不重复添加
        if (normalizedPath.startsWith('/#/') || normalizedPath === '/#') {
            return `${this.baseURL}${normalizedPath}`;
        }
        if (normalizedPath.startsWith('/#')) {
            return `${this.baseURL}${normalizedPath}`;
        }

        // 默认：HashRouter 路由
        return `${this.baseURL}/#${normalizedPath}`;
    }

    /**
     * 等待页面加载完成
     * 等待网络空闲和DOM内容加载完成，并检查是否有错误
     */
    async waitForLoad(): Promise<void> {
        try {
            // 等待DOM内容加载
            await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 });

            // 等待网络空闲
            await this.page.waitForLoadState('networkidle', { timeout: 10000 });

            // 检查页面是否有JavaScript错误
            const systemError = await this.errorHandler.detectSystemError(this.page);
            if (systemError && systemError.type === 'JavaScript') {
                console.warn('JavaScript errors detected on page load:', systemError.consoleErrors);
            }

        } catch (error) {
            // 如果等待超时，仍然继续，但记录警告
            console.warn(`Page load timeout: ${error}`);
        }
    }

    /**
     * 点击元素
     * @param selector - CSS选择器
     * @param options - 点击选项
     */
    async click(selector: string, options?: { timeout?: number; force?: boolean }): Promise<void> {
        try {
            await this.retryHandler.retryOperation(async () => {
                const element = this.page.locator(selector);

                // 等待元素可见和可点击
                await element.waitFor({
                    state: 'visible',
                    timeout: options?.timeout || 10000
                });

                // 滚动到元素位置
                await element.scrollIntoViewIfNeeded();

                // 点击元素
                await element.click({
                    timeout: options?.timeout || 10000,
                    force: options?.force || false
                });

            }, { maxRetries: 2, delay: 500 });

        } catch (error) {
            throw new Error(`Failed to click element "${selector}": ${error}`);
        }
    }

    /**
     * 填充输入框
     * @param selector - CSS选择器
     * @param value - 要填充的值
     * @param options - 填充选项
     */
    async fill(selector: string, value: string, options?: { timeout?: number; clear?: boolean }): Promise<void> {
        try {
            await this.retryHandler.retryOperation(async () => {
                const element = this.page.locator(selector);

                // 等待元素可见
                await element.waitFor({
                    state: 'visible',
                    timeout: options?.timeout || 10000
                });

                // 清空输入框（如果需要）
                if (options?.clear !== false) {
                    await element.clear();
                }

                // 填充值
                await element.fill(value, { timeout: options?.timeout || 10000 });

                // 验证值是否正确填充
                const actualValue = await element.inputValue();
                if (actualValue !== value) {
                    throw new Error(`Fill verification failed. Expected: "${value}", Actual: "${actualValue}"`);
                }

            }, { maxRetries: 2, delay: 500 });

        } catch (error) {
            throw new Error(`Failed to fill element "${selector}" with value "${value}": ${error}`);
        }
    }

    /**
     * 获取元素文本内容
     * @param selector - CSS选择器
     * @param options - 获取选项
     * @returns 元素的文本内容
     */
    async getText(selector: string, options?: { timeout?: number }): Promise<string> {
        try {
            return await this.retryHandler.retryOperation(async () => {
                const element = this.page.locator(selector);

                // 等待元素存在
                await element.waitFor({
                    state: 'attached',
                    timeout: options?.timeout || 10000
                });

                const text = await element.textContent();
                return text?.trim() || '';

            }, { maxRetries: 2, delay: 500 });

        } catch (error) {
            throw new Error(`Failed to get text from element "${selector}": ${error}`);
        }
    }

    /**
     * 检查元素是否可见
     * @param selector - CSS选择器
     * @param options - 检查选项
     * @returns 元素是否可见
     */
    async isVisible(selector: string, options?: { timeout?: number }): Promise<boolean> {
        try {
            const element = this.page.locator(selector);
            return await element.isVisible({ timeout: options?.timeout || 5000 });
        } catch {
            return false;
        }
    }

    /**
     * 等待元素出现
     * @param selector - CSS选择器
     * @param options - 等待选项
     */
    async waitForElement(selector: string, options?: {
        state?: 'attached' | 'detached' | 'visible' | 'hidden';
        timeout?: number;
    }): Promise<void> {
        try {
            const element = this.page.locator(selector);
            await element.waitFor({
                state: options?.state || 'visible',
                timeout: options?.timeout || 10000
            });
        } catch (error) {
            throw new Error(`Element "${selector}" did not appear within timeout: ${error}`);
        }
    }

    /**
     * 等待元素消失
     * @param selector - CSS选择器
     * @param timeout - 超时时间（毫秒）
     */
    async waitForElementToDisappear(selector: string, timeout: number = 10000): Promise<void> {
        try {
            const element = this.page.locator(selector);
            await element.waitFor({ state: 'hidden', timeout });
        } catch (error) {
            throw new Error(`Element "${selector}" did not disappear within timeout: ${error}`);
        }
    }

    /**
     * 获取错误消息
     * 尝试从常见的错误消息元素中获取错误文本
     * @param options - 获取选项
     * @returns 错误消息文本，如果没有错误则返回null
     */
    async getErrorMessage(options?: { timeout?: number }): Promise<string | null> {
        const errorSelectors = [
            '.error-message',
            '.error',
            '[role="alert"]',
            '.alert-error',
            '.message-error',
            '.ant-message-error',
            '.el-message--error',
            '[data-testid="error-message"]',
            '.notification-error',
            '.toast-error'
        ];

        for (const selector of errorSelectors) {
            try {
                const element = this.page.locator(selector).first();

                // 使用较短的超时时间检查错误消息
                const isVisible = await element.isVisible({
                    timeout: options?.timeout || 2000
                });

                if (isVisible) {
                    const text = await element.textContent();
                    if (text && text.trim()) {
                        return text.trim();
                    }
                }
            } catch {
                // 继续尝试下一个选择器
                continue;
            }
        }

        // 检查系统级错误
        const systemError = await this.errorHandler.detectSystemError(this.page);
        if (systemError && systemError.message) {
            return systemError.message;
        }

        return null;
    }

    /**
     * 检查页面是否有错误
     * @param options - 检查选项
     * @returns 是否存在错误
     */
    async hasError(options?: { timeout?: number; includeConsoleErrors?: boolean }): Promise<boolean> {
        const errorMessage = await this.getErrorMessage(options);

        // 只有在明确要求检查控制台错误时才检查系统错误
        if (options?.includeConsoleErrors) {
            const systemError = await this.errorHandler.detectSystemError(this.page);
            return errorMessage !== null || systemError !== null;
        }

        return errorMessage !== null;
    }

    /**
     * 获取页面标题
     * @returns 页面标题
     */
    async getTitle(): Promise<string> {
        return await this.page.title();
    }

    /**
     * 获取当前URL
     * @returns 当前页面URL
     */
    async getCurrentUrl(): Promise<string> {
        return this.page.url();
    }

    /**
     * 刷新页面
     * @param options - 刷新选项
     */
    async refresh(options?: { waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' }): Promise<void> {
        try {
            await this.page.reload({
                waitUntil: options?.waitUntil || 'networkidle',
                timeout: 30000
            });
            await this.waitForLoad();
        } catch (error) {
            throw new Error(`Failed to refresh page: ${error}`);
        }
    }

    /**
     * 截图
     * @param name - 截图名称
     * @param options - 截图选项
     * @returns 截图路径
     */
    async takeScreenshot(name: string, options?: {
        fullPage?: boolean;
        path?: string;
    }): Promise<string> {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `${name}-${timestamp}.png`;
        const screenshotPath = options?.path || `reports/screenshots/${filename}`;

        try {
            await this.page.screenshot({
                path: screenshotPath,
                fullPage: options?.fullPage || true
            });
            return screenshotPath;
        } catch (error) {
            throw new Error(`Failed to take screenshot: ${error}`);
        }
    }

    /**
     * 等待并验证页面加载成功
     * @param expectedUrl - 期望的URL（可选）
     * @param expectedTitle - 期望的标题（可选）
     */
    async verifyPageLoaded(expectedUrl?: string, expectedTitle?: string): Promise<void> {
        await this.waitForLoad();

        // 检查是否有错误
        const hasError = await this.hasError({ timeout: 2000 });
        if (hasError) {
            const errorMessage = await this.getErrorMessage();
            throw new Error(`Page loaded with error: ${errorMessage}`);
        }

        // 验证URL（如果提供）
        if (expectedUrl) {
            const currentUrl = await this.getCurrentUrl();
            if (!currentUrl.includes(expectedUrl)) {
                throw new Error(`URL verification failed. Expected: "${expectedUrl}", Actual: "${currentUrl}"`);
            }
        }

        // 验证标题（如果提供）
        if (expectedTitle) {
            const currentTitle = await this.getTitle();
            if (!currentTitle.includes(expectedTitle)) {
                throw new Error(`Title verification failed. Expected: "${expectedTitle}", Actual: "${currentTitle}"`);
            }
        }
    }

    /**
     * 清理错误状态
     */
    clearErrors(): void {
        this.errorHandler.clearErrors();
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
        return this.errorHandler.getErrorStats();
    }
}
