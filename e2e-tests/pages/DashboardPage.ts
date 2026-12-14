import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * 统计数据接口
 */
export interface Statistics {
    totalCourses: number;
    totalStudents: number;
    totalHomework: number;
    attendanceRate: string;
}

/**
 * DashboardPage - 仪表板页面对象
 * 
 * 封装仪表板页面的元素和操作:
 * - 统计数据卡片元素
 * - 快速操作按钮
 * - 数据获取方法
 * - 导航验证方法
 * 
 * 验证需求: 2.1, 2.2, 2.3
 */
export class DashboardPage extends BasePage {
    // 元素选择器 - 基于实际Dashboard组件的结构
    private readonly statsSection = 'text=课程总数';
    private readonly statsCards = 'div:has(span:has-text("课程总数"))';
    private readonly quickActionsSection = 'h3:has-text("快捷操作")';
    private readonly quickActions = 'button:has-text("创建课程"), button:has-text("发布作业"), button:has-text("学情分析"), button:has-text("资源库")';
    private readonly loadingIndicator = '.animate-spin';

    // 统计数据选择器 - 基于实际的label文本
    private readonly totalCoursesSelector = 'span:has-text("课程总数")';
    private readonly totalStudentsSelector = 'span:has-text("学生总数")';
    private readonly totalHomeworkSelector = 'span:has-text("待批改作业")';
    private readonly attendanceRateSelector = 'span:has-text("平均出勤率")';

    // 快速操作选择器 - 基于实际的按钮文本
    private readonly quickActionSelectors: Record<string, string> = {
        '创建课程': 'button:has-text("创建课程")',
        '发布作业': 'button:has-text("发布作业")',
        '学情分析': 'button:has-text("学情分析")',
        '资源库': 'button:has-text("资源库")'
    };

    /**
     * 获取仪表板统计数据
     * 从页面上的统计卡片中提取数据
     * @returns 统计数据对象
     */
    async getStatistics(): Promise<Statistics> {
        // 等待统计卡片加载
        await this.page.waitForSelector(this.statsSection, { timeout: 10000 });

        // 提取各项统计数据
        const totalCourses = await this.extractStatValue(this.totalCoursesSelector);
        const totalStudents = await this.extractStatValue(this.totalStudentsSelector);
        const totalHomework = await this.extractStatValue(this.totalHomeworkSelector);
        const attendanceRate = await this.extractStatText(this.attendanceRateSelector);

        return {
            totalCourses,
            totalStudents,
            totalHomework,
            attendanceRate
        };
    }

    /**
     * 从统计卡片中提取数值
     * @param selector - 统计卡片选择器
     * @returns 提取的数值
     */
    private async extractStatValue(selector: string): Promise<number> {
        try {
            // 找到包含label的元素
            const labelElement = this.page.locator(selector).first();

            // 找到父容器（包含label和数值的卡片）
            const parentCard = labelElement.locator('xpath=ancestor::div[2]').first();

            // 在父卡片中查找数值（p标签中的数字）
            const valueElement = parentCard.locator('p').first();
            const text = await valueElement.textContent();

            if (!text) {
                return 0;
            }

            // 提取数字 (支持各种格式: "123", "123%", 等)
            const match = text.match(/\d+/);
            return match ? parseInt(match[0], 10) : 0;
        } catch (error) {
            console.error(`Failed to extract stat value for ${selector}:`, error);
            return 0;
        }
    }

    /**
     * 从统计卡片中提取文本值（如百分比）
     * @param selector - 统计卡片选择器
     * @returns 提取的文本
     */
    private async extractStatText(selector: string): Promise<string> {
        try {
            // 找到包含label的元素
            const labelElement = this.page.locator(selector).first();

            // 找到父容器（包含label和数值的卡片）
            const parentCard = labelElement.locator('xpath=ancestor::div[2]').first();

            // 在父卡片中查找数值（p标签中的文本）
            const valueElement = parentCard.locator('p').first();
            const text = await valueElement.textContent();

            return text?.trim() || '0';
        } catch (error) {
            console.error(`Failed to extract stat text for ${selector}:`, error);
            return '0';
        }
    }

    /**
     * 点击快速操作按钮
     * @param action - 快速操作名称 (例如: '创建课程', '发布作业', '学情分析', '资源库')
     */
    async clickQuickAction(action: string): Promise<void> {
        const selector = this.quickActionSelectors[action];

        if (!selector) {
            throw new Error(`未知的快速操作: ${action}`);
        }

        // 等待按钮可见
        await this.page.waitForSelector(selector, { timeout: 5000 });

        // 点击按钮
        await this.click(selector);

        // 等待导航完成
        await this.page.waitForLoadState('networkidle');
    }

    /**
     * 验证仪表板数据是否已加载
     * 检查统计卡片和快速操作按钮是否都已显示
     * @returns 数据是否已加载
     */
    async verifyDataLoaded(): Promise<boolean> {
        try {
            // 等待加载指示器消失
            const loadingVisible = await this.isVisible(this.loadingIndicator);
            if (loadingVisible) {
                await this.page.waitForSelector(this.loadingIndicator, { state: 'hidden', timeout: 15000 });
            }

            // 检查统计卡片是否可见
            const statsVisible = await this.isVisible(this.statsSection);

            // 检查快速操作区域是否可见
            const actionsVisible = await this.isVisible(this.quickActionsSection);

            // 检查是否有错误消息
            const hasError = await this.hasError();

            return statsVisible && actionsVisible && !hasError;
        } catch (error) {
            console.error('Failed to verify data loaded:', error);
            return false;
        }
    }

    /**
     * 等待仪表板数据加载完成
     * @param timeout - 超时时间（毫秒），默认 30s 以降低仪表板测试超时（BUG-003）
     */
    async waitForDataLoad(timeout: number = 30000): Promise<void> {
        // 等待加载指示器消失
        try {
            await this.page.waitForSelector(this.loadingIndicator, { state: 'hidden', timeout: 10000 });
        } catch {
            // 如果没有加载指示器，继续
        }

        // 等待统计区域出现
        await this.page.waitForSelector(this.statsSection, { timeout });

        // 等待快速操作区域出现
        await this.page.waitForSelector(this.quickActionsSection, { timeout });

        // 等待网络空闲
        await this.waitForLoad();
    }

    /**
     * 获取快速操作按钮列表
     * @returns 可用的快速操作名称列表
     */
    async getAvailableQuickActions(): Promise<string[]> {
        const actions: string[] = [];

        for (const [actionName, selector] of Object.entries(this.quickActionSelectors)) {
            const isVisible = await this.isVisible(selector);
            if (isVisible) {
                actions.push(actionName);
            }
        }

        return actions;
    }
}
