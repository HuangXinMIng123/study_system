/**
 * Playwright MCP 包装器
 * 
 * 封装所有 Playwright MCP 工具函数，提供统一的浏览器自动化接口
 * 需求覆盖: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6
 */

// ==================== 接口定义 ====================

export interface ElementSelector {
    ref: string;           // Playwright MCP 元素引用
    element: string;       // 人类可读的元素描述
}

export interface FormField {
    name: string;
    type: 'textbox' | 'checkbox' | 'radio' | 'combobox' | 'slider';
    ref: string;
    value: string;
}

export interface PageSnapshot {
    content: string;
    timestamp: Date;
}

export interface ScreenshotOptions {
    filename?: string;
    fullPage?: boolean;
    type?: 'png' | 'jpeg';
    element?: string;
    ref?: string;
}

export interface WaitOptions {
    timeout?: number;
    text?: string;
    textGone?: string;
    time?: number;
}

export interface ClickOptions {
    button?: 'left' | 'right' | 'middle';
    doubleClick?: boolean;
    modifiers?: Array<'Alt' | 'Control' | 'ControlOrMeta' | 'Meta' | 'Shift'>;
}

export interface TypeOptions {
    slowly?: boolean;
    submit?: boolean;
}

export interface DragOptions {
    startElement: string;
    startRef: string;
    endElement: string;
    endRef: string;
}

export interface SelectOptions {
    values: string[];
}

// ==================== Playwright MCP 包装器类 ====================

export class PlaywrightMCPWrapper {
    private maxRetries: number;
    private retryDelay: number;
    private defaultTimeout: number;

    constructor(options: {
        maxRetries?: number;
        retryDelay?: number;
        defaultTimeout?: number;
    } = {}) {
        this.maxRetries = options.maxRetries || 3;
        this.retryDelay = options.retryDelay || 1000;
        this.defaultTimeout = options.defaultTimeout || 30000;
    }

    // ==================== 导航方法 ====================

    /**
     * 导航到指定 URL
     * 需求：3.2
     * @param url 目标 URL
     */
    async navigate(url: string): Promise<void> {
        return this.withRetry(
            async () => {
                // 注意：这里我们不能直接调用 MCP 工具，因为它们是通过 Kiro 的工具系统调用的
                // 在实际测试中，这些方法会被 Playwright 的 page 对象替代
                // 这个包装器主要是为了提供统一的接口和错误处理
                throw new Error('PlaywrightMCPWrapper.navigate() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `导航到 ${url}`
        );
    }

    /**
     * 返回上一页
     */
    async navigateBack(): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.navigateBack() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '返回上一页'
        );
    }

    // ==================== 交互方法 ====================

    /**
     * 点击元素
     * 需求：3.3
     * @param selector 元素选择器
     * @param options 点击选项
     */
    async click(selector: ElementSelector, options: ClickOptions = {}): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.click() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `点击元素 "${selector.element}"`
        );
    }

    /**
     * 填写表单
     * 需求：3.4
     * @param fields 表单字段数组
     */
    async fillForm(fields: FormField[]): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.fillForm() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `填写表单 (${fields.length} 个字段)`
        );
    }

    /**
     * 输入文本
     * @param selector 元素选择器
     * @param text 输入文本
     * @param options 输入选项
     */
    async type(selector: ElementSelector, text: string, options: TypeOptions = {}): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.type() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `在 "${selector.element}" 中输入文本`
        );
    }

    /**
     * 悬停在元素上
     * @param selector 元素选择器
     */
    async hover(selector: ElementSelector): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.hover() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `悬停在 "${selector.element}" 上`
        );
    }

    /**
     * 拖拽元素
     * @param options 拖拽选项
     */
    async drag(options: DragOptions): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.drag() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `拖拽 "${options.startElement}" 到 "${options.endElement}"`
        );
    }

    /**
     * 选择下拉选项
     * @param selector 元素选择器
     * @param options 选择选项
     */
    async selectOption(selector: ElementSelector, options: SelectOptions): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.selectOption() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `在 "${selector.element}" 中选择选项`
        );
    }

    /**
     * 按键
     * @param key 按键名称
     */
    async pressKey(key: string): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.pressKey() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `按下按键 "${key}"`
        );
    }

    // ==================== 页面状态方法 ====================

    /**
     * 获取页面快照
     * 需求：3.5
     * @param filename 可选的文件名，用于保存快照
     * @returns 页面快照
     */
    async snapshot(filename?: string): Promise<PageSnapshot> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.snapshot() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '获取页面快照'
        );
    }

    /**
     * 截图
     * 需求：3.6
     * @param options 截图选项
     * @returns 截图 Buffer
     */
    async screenshot(options: ScreenshotOptions = {}): Promise<Buffer> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.screenshot() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '截图'
        );
    }

    /**
     * 获取控制台消息
     * @param level 消息级别
     * @param filename 可选的文件名，用于保存消息
     * @returns 控制台消息
     */
    async getConsoleMessages(level: 'error' | 'warning' | 'info' | 'debug' = 'info', filename?: string): Promise<string> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.getConsoleMessages() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '获取控制台消息'
        );
    }

    /**
     * 获取网络请求
     * @param includeStatic 是否包含静态资源
     * @param filename 可选的文件名，用于保存请求
     * @returns 网络请求
     */
    async getNetworkRequests(includeStatic: boolean = false, filename?: string): Promise<string> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.getNetworkRequests() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '获取网络请求'
        );
    }

    // ==================== 等待方法 ====================

    /**
     * 等待元素或文本
     * @param options 等待选项
     */
    async waitFor(options: WaitOptions): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.waitFor() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '等待条件满足'
        );
    }

    // ==================== 数据提取方法 ====================

    /**
     * 获取元素文本
     * @param selector 元素选择器
     * @returns 元素文本
     */
    async getText(selector: ElementSelector): Promise<string> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.getText() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `获取 "${selector.element}" 的文本`
        );
    }

    /**
     * 获取元素属性
     * @param selector 元素选择器
     * @param attribute 属性名
     * @returns 属性值
     */
    async getAttribute(selector: ElementSelector, attribute: string): Promise<string> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.getAttribute() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `获取 "${selector.element}" 的属性 "${attribute}"`
        );
    }

    /**
     * 执行 JavaScript
     * @param script JavaScript 代码
     * @param element 可选的元素选择器
     * @returns 执行结果
     */
    async evaluate(script: string, element?: ElementSelector): Promise<any> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.evaluate() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '执行 JavaScript'
        );
    }

    // ==================== 对话框处理 ====================

    /**
     * 处理对话框
     * @param accept 是否接受对话框
     * @param promptText 提示文本（用于 prompt 对话框）
     */
    async handleDialog(accept: boolean, promptText?: string): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.handleDialog() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `处理对话框 (${accept ? '接受' : '取消'})`
        );
    }

    // ==================== 文件上传 ====================

    /**
     * 上传文件
     * @param paths 文件路径数组
     */
    async uploadFiles(paths: string[]): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.uploadFiles() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `上传 ${paths.length} 个文件`
        );
    }

    // ==================== 标签页管理 ====================

    /**
     * 列出所有标签页
     * @returns 标签页列表
     */
    async listTabs(): Promise<any[]> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.listTabs() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '列出标签页'
        );
    }

    /**
     * 创建新标签页
     */
    async newTab(): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.newTab() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '创建新标签页'
        );
    }

    /**
     * 关闭标签页
     * @param index 标签页索引（可选）
     */
    async closeTab(index?: number): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.closeTab() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `关闭标签页${index !== undefined ? ` (索引: ${index})` : ''}`
        );
    }

    /**
     * 选择标签页
     * @param index 标签页索引
     */
    async selectTab(index: number): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.selectTab() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `选择标签页 (索引: ${index})`
        );
    }

    // ==================== 浏览器管理 ====================

    /**
     * 调整浏览器窗口大小
     * @param width 宽度
     * @param height 高度
     */
    async resize(width: number, height: number): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.resize() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            `调整浏览器窗口大小 (${width}x${height})`
        );
    }

    /**
     * 关闭浏览器
     */
    async close(): Promise<void> {
        return this.withRetry(
            async () => {
                throw new Error('PlaywrightMCPWrapper.close() 需要在测试环境中使用实际的 Playwright page 对象');
            },
            '关闭浏览器'
        );
    }

    // ==================== 错误处理和重试机制 ====================

    /**
     * 带重试的操作执行
     * @param operation 要执行的操作
     * @param operationName 操作名称（用于日志）
     * @returns 操作结果
     */
    private async withRetry<T>(
        operation: () => Promise<T>,
        operationName: string
    ): Promise<T> {
        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error as Error;

                console.warn(`${operationName} 失败 (尝试 ${attempt}/${this.maxRetries}):`, {
                    error: lastError.message
                });

                if (attempt === this.maxRetries) {
                    // 最后一次尝试失败，尝试截图
                    try {
                        await this.screenshot({
                            filename: `error-${operationName.replace(/[^a-zA-Z0-9]/g, '-')}-${Date.now()}.png`
                        });
                    } catch (screenshotError) {
                        console.warn('无法捕获错误截图:', screenshotError);
                    }

                    throw new Error(
                        `${operationName} 失败，经过 ${this.maxRetries} 次尝试。\n` +
                        `最后错误: ${lastError.message}`
                    );
                }

                // 等待后重试
                await this.sleep(this.retryDelay * attempt);
            }
        }

        // 这行代码理论上不会执行到，但为了类型安全
        throw lastError || new Error(`${operationName} 失败`);
    }

    /**
     * 睡眠指定毫秒数
     * @param ms 毫秒数
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // ==================== 配置方法 ====================

    /**
     * 设置最大重试次数
     * @param maxRetries 最大重试次数
     */
    setMaxRetries(maxRetries: number): void {
        this.maxRetries = maxRetries;
    }

    /**
     * 设置重试延迟
     * @param retryDelay 重试延迟（毫秒）
     */
    setRetryDelay(retryDelay: number): void {
        this.retryDelay = retryDelay;
    }

    /**
     * 设置默认超时
     * @param defaultTimeout 默认超时（毫秒）
     */
    setDefaultTimeout(defaultTimeout: number): void {
        this.defaultTimeout = defaultTimeout;
    }

    /**
     * 获取配置
     * @returns 当前配置
     */
    getConfig(): { maxRetries: number; retryDelay: number; defaultTimeout: number } {
        return {
            maxRetries: this.maxRetries,
            retryDelay: this.retryDelay,
            defaultTimeout: this.defaultTimeout
        };
    }
}
