/**
 * 测试辅助函数
 */

import { Page, expect } from '@playwright/test';
import { TIMEOUTS, SELECTORS } from '../fixtures/test-data';

/**
 * 等待页面完全加载
 */
export async function waitForPageLoad(page: Page, timeout = TIMEOUTS.navigation) {
    await page.waitForLoadState('networkidle', { timeout });
    await page.waitForLoadState('domcontentloaded', { timeout });
}

/**
 * 检查控制台错误
 */
export function setupConsoleErrorTracking(page: Page): string[] {
    const consoleErrors: string[] = [];

    page.on('console', msg => {
        if (msg.type() === 'error') {
            consoleErrors.push(`[Console Error] ${msg.text()}`);
        }
    });

    page.on('pageerror', error => {
        consoleErrors.push(`[Page Error] ${error.message}`);
    });

    return consoleErrors;
}

/**
 * 检查网络请求失败
 */
export function setupNetworkErrorTracking(page: Page): Array<{ url: string, status: number }> {
    const networkErrors: Array<{ url: string, status: number }> = [];

    page.on('response', response => {
        if (response.status() >= 400) {
            networkErrors.push({
                url: response.url(),
                status: response.status()
            });
        }
    });

    page.on('requestfailed', request => {
        networkErrors.push({
            url: request.url(),
            status: 0
        });
    });

    return networkErrors;
}

/**
 * 截图并保存
 */
export async function takeScreenshot(
    page: Page,
    name: string,
    fullPage = false
): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `test-results/screenshots/${name}-${timestamp}.png`;

    await page.screenshot({
        path: filename,
        fullPage
    });

    return filename;
}

/**
 * 等待并点击元素
 */
export async function clickElement(
    page: Page,
    selector: string,
    timeout = TIMEOUTS.medium
) {
    await page.waitForSelector(selector, { timeout, state: 'visible' });
    await page.click(selector);
}

/**
 * 填写表单字段
 */
export async function fillForm(
    page: Page,
    fields: Record<string, string>
) {
    for (const [selector, value] of Object.entries(fields)) {
        await page.waitForSelector(selector, { state: 'visible' });
        await page.fill(selector, value);
    }
}

/**
 * 检查元素是否可见
 */
export async function isElementVisible(
    page: Page,
    selector: string,
    timeout = TIMEOUTS.short
): Promise<boolean> {
    try {
        await page.waitForSelector(selector, { timeout, state: 'visible' });
        return true;
    } catch {
        return false;
    }
}

/**
 * 等待导航完成
 */
export async function waitForNavigation(
    page: Page,
    action: () => Promise<void>
) {
    await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle' }),
        action()
    ]);
}

/**
 * 检查响应式布局
 */
export async function checkResponsiveLayout(
    page: Page,
    viewports: Array<{ width: number, height: number, name: string }>
): Promise<Array<{ viewport: string, issues: string[] }>> {
    const results: Array<{ viewport: string, issues: string[] }> = [];

    for (const viewport of viewports) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.waitForTimeout(500); // 等待布局调整

        const issues: string[] = [];

        // 检查水平滚动条
        const hasHorizontalScroll = await page.evaluate(() => {
            return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });

        if (hasHorizontalScroll) {
            issues.push('存在水平滚动条');
        }

        // 检查元素溢出
        const overflowElements = await page.evaluate(() => {
            const elements = document.querySelectorAll('*');
            const overflowing: string[] = [];

            elements.forEach(el => {
                const rect = el.getBoundingClientRect();
                if (rect.right > window.innerWidth) {
                    overflowing.push(el.tagName + (el.className ? '.' + el.className : ''));
                }
            });

            return overflowing.slice(0, 5); // 只返回前5个
        });

        if (overflowElements.length > 0) {
            issues.push(`元素溢出: ${overflowElements.join(', ')}`);
        }

        results.push({
            viewport: viewport.name,
            issues
        });
    }

    return results;
}

/**
 * 模拟慢速网络
 */
export async function simulateSlowNetwork(page: Page) {
    const client = await page.context().newCDPSession(page);
    await client.send('Network.emulateNetworkConditions', {
        offline: false,
        downloadThroughput: 50 * 1024, // 50 KB/s
        uploadThroughput: 20 * 1024,   // 20 KB/s
        latency: 500                    // 500ms
    });
}

/**
 * 检查可访问性问题
 */
export async function checkAccessibility(page: Page): Promise<string[]> {
    const issues: string[] = [];

    // 检查图片 alt 属性
    const imagesWithoutAlt = await page.evaluate(() => {
        const images = document.querySelectorAll('img');
        return Array.from(images).filter(img => !img.alt).length;
    });

    if (imagesWithoutAlt > 0) {
        issues.push(`${imagesWithoutAlt} 个图片缺少 alt 属性`);
    }

    // 检查表单标签
    const inputsWithoutLabels = await page.evaluate(() => {
        const inputs = document.querySelectorAll('input, textarea, select');
        return Array.from(inputs).filter(input => {
            const id = input.id;
            if (!id) return true;
            return !document.querySelector(`label[for="${id}"]`);
        }).length;
    });

    if (inputsWithoutLabels > 0) {
        issues.push(`${inputsWithoutLabels} 个表单字段缺少标签`);
    }

    return issues;
}
