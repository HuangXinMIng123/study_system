import { BasePage } from './BasePage';

/**
 * AnalyticsPage - 学情分析页面对象
 *
 * 路由: /analytics
 */
export class AnalyticsPage extends BasePage {
    private readonly title = 'h1:has-text("学情分析报告")';

    private readonly radarTitle = 'h3:has-text("能力掌握雷达图")';
    private readonly barTitle = 'h3:has-text("成绩分布直方图")';
    private readonly weakPointsTitle = 'h3:has-text("薄弱知识点分析")';

    async waitForLoad(): Promise<void> {
        await super.waitForLoad();
        await this.page.waitForSelector(this.title, { timeout: 15000 });
    }

    async verifyChartsPresent(): Promise<boolean> {
        const radar = await this.isVisible(this.radarTitle);
        const bar = await this.isVisible(this.barTitle);
        const weak = await this.isVisible(this.weakPointsTitle);
        return radar && bar && weak;
    }
}
