import { BasePage } from './BasePage';

export type MessageTab = 'all' | 'system' | 'student' | 'qa';

/**
 * MessagesPage - 消息中心页面对象
 *
 * 路由: /messages
 */
export class MessagesPage extends BasePage {
    private readonly title = 'h1:has-text("消息中心")';
    private readonly markAllReadButton = 'button:has-text("全部已读")';

    async waitForLoad(): Promise<void> {
        await super.waitForLoad();
        await this.page.waitForSelector(this.title, { timeout: 15000 });
    }

    async switchTab(tab: MessageTab): Promise<void> {
        const labelMap: Record<MessageTab, string> = {
            all: '全部',
            system: '系统通知',
            student: '学生消息',
            qa: '问答'
        };

        const name = labelMap[tab];
        await this.page.getByRole('button', { name, exact: true }).click();
        await this.page.waitForLoadState('networkidle');
    }

    async markAllAsRead(): Promise<void> {
        await this.click(this.markAllReadButton);
        await this.page.waitForLoadState('networkidle');
    }

    async getUnreadBadgesCount(): Promise<number> {
        const badges = this.page.locator('button span:has-text("0")').filter({ hasText: '' });
        return await badges.count();
    }

    async hasMessages(): Promise<boolean> {
        // message rows are divs with sender name bold and content line
        const rows = this.page.locator('div:has(p.font-bold):has(p:text-matches(".*", "i"))').first();
        return await rows.isVisible().catch(() => false);
    }
}
