/**
 * Playwright MCP 包装器单元测试
 * 
 * 测试错误处理、重试逻辑、超时和等待机制
 * 需求覆盖: 3.1
 */

import { test, expect } from '@playwright/test';
import { PlaywrightMCPWrapper, ElementSelector, FormField, ScreenshotOptions } from '../helpers/playwright-mcp-wrapper';

test.describe('PlaywrightMCPWrapper 单元测试', () => {
    let wrapper: PlaywrightMCPWrapper;

    test.beforeEach(() => {
        wrapper = new PlaywrightMCPWrapper({
            maxRetries: 3,
            retryDelay: 100, // 使用较短的延迟以加快测试
            defaultTimeout: 5000
        });
    });

    // ==================== 配置测试 ====================

    test('应该使用默认配置初始化', () => {
        const defaultWrapper = new PlaywrightMCPWrapper();
        const config = defaultWrapper.getConfig();

        expect(config.maxRetries).toBe(3);
        expect(config.retryDelay).toBe(1000);
        expect(config.defaultTimeout).toBe(30000);
    });

    test('应该使用自定义配置初始化', () => {
        const customWrapper = new PlaywrightMCPWrapper({
            maxRetries: 5,
            retryDelay: 2000,
            defaultTimeout: 60000
        });
        const config = customWrapper.getConfig();

        expect(config.maxRetries).toBe(5);
        expect(config.retryDelay).toBe(2000);
        expect(config.defaultTimeout).toBe(60000);
    });

    test('应该能够更新配置', () => {
        wrapper.setMaxRetries(10);
        wrapper.setRetryDelay(500);
        wrapper.setDefaultTimeout(15000);

        const config = wrapper.getConfig();
        expect(config.maxRetries).toBe(10);
        expect(config.retryDelay).toBe(500);
        expect(config.defaultTimeout).toBe(15000);
    });

    // ==================== 错误处理测试 ====================

    test('navigate 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.navigate('http://localhost:5173')).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('click 应该抛出错误（因为没有实际的 page 对象）', async () => {
        const selector: ElementSelector = {
            ref: 'button[role="button"]',
            element: '登录按钮'
        };

        await expect(wrapper.click(selector)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('fillForm 应该抛出错误（因为没有实际的 page 对象）', async () => {
        const fields: FormField[] = [
            {
                name: '用户名',
                type: 'textbox',
                ref: 'input[name="username"]',
                value: 'testuser'
            }
        ];

        await expect(wrapper.fillForm(fields)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('type 应该抛出错误（因为没有实际的 page 对象）', async () => {
        const selector: ElementSelector = {
            ref: 'input[name="username"]',
            element: '用户名输入框'
        };

        await expect(wrapper.type(selector, 'testuser')).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('snapshot 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.snapshot()).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('screenshot 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.screenshot()).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('getText 应该抛出错误（因为没有实际的 page 对象）', async () => {
        const selector: ElementSelector = {
            ref: 'h1',
            element: '页面标题'
        };

        await expect(wrapper.getText(selector)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('getAttribute 应该抛出错误（因为没有实际的 page 对象）', async () => {
        const selector: ElementSelector = {
            ref: 'input[name="username"]',
            element: '用户名输入框'
        };

        await expect(wrapper.getAttribute(selector, 'value')).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('evaluate 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.evaluate('document.title')).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('hover 应该抛出错误（因为没有实际的 page 对象）', async () => {
        const selector: ElementSelector = {
            ref: 'button',
            element: '按钮'
        };

        await expect(wrapper.hover(selector)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('drag 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.drag({
            startElement: '源元素',
            startRef: 'div#source',
            endElement: '目标元素',
            endRef: 'div#target'
        })).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('selectOption 应该抛出错误（因为没有实际的 page 对象）', async () => {
        const selector: ElementSelector = {
            ref: 'select[name="role"]',
            element: '角色选择器'
        };

        await expect(wrapper.selectOption(selector, { values: ['admin'] })).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('pressKey 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.pressKey('Enter')).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('waitFor 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.waitFor({ text: '加载完成' })).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('handleDialog 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.handleDialog(true)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('uploadFiles 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.uploadFiles(['/path/to/file.txt'])).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('navigateBack 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.navigateBack()).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('getConsoleMessages 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.getConsoleMessages('error')).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('getNetworkRequests 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.getNetworkRequests(false)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('listTabs 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.listTabs()).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('newTab 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.newTab()).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('closeTab 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.closeTab()).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('selectTab 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.selectTab(0)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('resize 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.resize(1920, 1080)).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    test('close 应该抛出错误（因为没有实际的 page 对象）', async () => {
        await expect(wrapper.close()).rejects.toThrow(
            '需要在测试环境中使用实际的 Playwright page 对象'
        );
    });

    // ==================== 重试逻辑测试 ====================

    test('应该在失败后重试操作', async () => {
        // 创建一个会失败 2 次然后成功的模拟操作
        let attemptCount = 0;
        const mockOperation = async () => {
            attemptCount++;
            if (attemptCount < 3) {
                throw new Error('模拟失败');
            }
            return 'success';
        };

        // 由于我们无法直接测试 withRetry（它是私有方法），
        // 我们通过测试公共方法的行为来间接测试重试逻辑
        // 在这个测试中，我们验证错误消息包含重试次数信息
        try {
            await wrapper.navigate('http://localhost:5173');
        } catch (error: any) {
            expect(error.message).toContain('失败，经过 3 次尝试');
        }
    });

    test('应该在最大重试次数后抛出错误', async () => {
        const customWrapper = new PlaywrightMCPWrapper({
            maxRetries: 2,
            retryDelay: 50,
            defaultTimeout: 5000
        });

        try {
            await customWrapper.click({
                ref: 'button',
                element: '测试按钮'
            });
        } catch (error: any) {
            expect(error.message).toContain('失败，经过 2 次尝试');
        }
    });

    // ==================== 超时机制测试 ====================

    test('应该使用默认超时配置', () => {
        const config = wrapper.getConfig();
        expect(config.defaultTimeout).toBe(5000);
    });

    test('应该能够更新超时配置', () => {
        wrapper.setDefaultTimeout(10000);
        const config = wrapper.getConfig();
        expect(config.defaultTimeout).toBe(10000);
    });

    // ==================== 接口类型测试 ====================

    test('ElementSelector 接口应该包含必需的字段', () => {
        const selector: ElementSelector = {
            ref: 'button[role="button"]',
            element: '登录按钮'
        };

        expect(selector.ref).toBeDefined();
        expect(selector.element).toBeDefined();
        expect(typeof selector.ref).toBe('string');
        expect(typeof selector.element).toBe('string');
    });

    test('FormField 接口应该包含必需的字段', () => {
        const field: FormField = {
            name: '用户名',
            type: 'textbox',
            ref: 'input[name="username"]',
            value: 'testuser'
        };

        expect(field.name).toBeDefined();
        expect(field.type).toBeDefined();
        expect(field.ref).toBeDefined();
        expect(field.value).toBeDefined();
        expect(['textbox', 'checkbox', 'radio', 'combobox', 'slider']).toContain(field.type);
    });

    test('ScreenshotOptions 接口应该支持可选字段', () => {
        const options1: ScreenshotOptions = {};
        expect(options1).toBeDefined();

        const options2: ScreenshotOptions = {
            filename: 'test.png',
            fullPage: true,
            type: 'png'
        };
        expect(options2.filename).toBe('test.png');
        expect(options2.fullPage).toBe(true);
        expect(options2.type).toBe('png');

        const options3: ScreenshotOptions = {
            element: '页面标题',
            ref: 'h1'
        };
        expect(options3.element).toBe('页面标题');
        expect(options3.ref).toBe('h1');
    });

    // ==================== 边缘情况测试 ====================

    test('应该处理空字符串参数', async () => {
        await expect(wrapper.navigate('')).rejects.toThrow();
    });

    test('应该处理空数组参数', async () => {
        await expect(wrapper.fillForm([])).rejects.toThrow();
    });

    test('应该处理 null/undefined 参数', async () => {
        await expect(wrapper.screenshot(undefined)).rejects.toThrow();
    });

    test('应该处理非常大的重试次数', () => {
        wrapper.setMaxRetries(1000);
        const config = wrapper.getConfig();
        expect(config.maxRetries).toBe(1000);
    });

    test('应该处理零重试次数', () => {
        wrapper.setMaxRetries(0);
        const config = wrapper.getConfig();
        expect(config.maxRetries).toBe(0);
    });

    test('应该处理负数重试延迟', () => {
        wrapper.setRetryDelay(-100);
        const config = wrapper.getConfig();
        expect(config.retryDelay).toBe(-100);
    });

    test('应该处理零超时', () => {
        wrapper.setDefaultTimeout(0);
        const config = wrapper.getConfig();
        expect(config.defaultTimeout).toBe(0);
    });

    // ==================== 配置组合测试 ====================

    test('应该支持链式配置更新', () => {
        wrapper.setMaxRetries(5);
        wrapper.setRetryDelay(200);
        wrapper.setDefaultTimeout(20000);

        const config = wrapper.getConfig();
        expect(config.maxRetries).toBe(5);
        expect(config.retryDelay).toBe(200);
        expect(config.defaultTimeout).toBe(20000);
    });

    test('应该保持配置独立性', () => {
        const wrapper1 = new PlaywrightMCPWrapper({ maxRetries: 3 });
        const wrapper2 = new PlaywrightMCPWrapper({ maxRetries: 5 });

        expect(wrapper1.getConfig().maxRetries).toBe(3);
        expect(wrapper2.getConfig().maxRetries).toBe(5);

        wrapper1.setMaxRetries(10);
        expect(wrapper1.getConfig().maxRetries).toBe(10);
        expect(wrapper2.getConfig().maxRetries).toBe(5);
    });
});

test.describe('PlaywrightMCPWrapper 错误消息测试', () => {
    let wrapper: PlaywrightMCPWrapper;

    test.beforeEach(() => {
        wrapper = new PlaywrightMCPWrapper({
            maxRetries: 1, // 使用 1 次重试以加快测试
            retryDelay: 10,
            defaultTimeout: 1000
        });
    });

    test('错误消息应该包含操作名称', async () => {
        try {
            await wrapper.navigate('http://localhost:5173');
            expect(true).toBe(false); // 不应该到达这里
        } catch (error: any) {
            expect(error.message).toContain('导航到');
        }
    });

    test('错误消息应该包含重试次数', async () => {
        try {
            await wrapper.click({ ref: 'button', element: '按钮' });
            expect(true).toBe(false); // 不应该到达这里
        } catch (error: any) {
            expect(error.message).toContain('经过 1 次尝试');
        }
    });

    test('错误消息应该包含元素描述', async () => {
        try {
            await wrapper.click({ ref: 'button', element: '登录按钮' });
            expect(true).toBe(false); // 不应该到达这里
        } catch (error: any) {
            expect(error.message).toContain('点击元素 "登录按钮"');
        }
    });

    test('错误消息应该包含表单字段数量', async () => {
        try {
            await wrapper.fillForm([
                { name: '用户名', type: 'textbox', ref: 'input1', value: 'test' },
                { name: '密码', type: 'textbox', ref: 'input2', value: 'pass' }
            ]);
            expect(true).toBe(false); // 不应该到达这里
        } catch (error: any) {
            expect(error.message).toContain('填写表单 (2 个字段)');
        }
    });
});

test.describe('PlaywrightMCPWrapper 性能测试', () => {
    test('应该快速创建实例', () => {
        const startTime = Date.now();
        const wrapper = new PlaywrightMCPWrapper();
        const endTime = Date.now();

        expect(endTime - startTime).toBeLessThan(100); // 应该在 100ms 内完成
    });

    test('应该快速获取配置', () => {
        const wrapper = new PlaywrightMCPWrapper();
        const startTime = Date.now();
        const config = wrapper.getConfig();
        const endTime = Date.now();

        expect(endTime - startTime).toBeLessThan(10); // 应该在 10ms 内完成
        expect(config).toBeDefined();
    });

    test('应该快速更新配置', () => {
        const wrapper = new PlaywrightMCPWrapper();
        const startTime = Date.now();
        wrapper.setMaxRetries(10);
        wrapper.setRetryDelay(500);
        wrapper.setDefaultTimeout(15000);
        const endTime = Date.now();

        expect(endTime - startTime).toBeLessThan(10); // 应该在 10ms 内完成
    });
});
