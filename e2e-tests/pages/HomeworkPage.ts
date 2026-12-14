import { BasePage } from './BasePage';

export interface HomeworkListItem {
    title: string;
    deadlineText: string;
}

/**
 * HomeworkPage - 作业管理页面对象
 *
 * 路由: /homework
 */
export class HomeworkPage extends BasePage {
    private readonly title = 'h1:has-text("作业管理")';
    private readonly publishButton = 'button:has-text("发布作业")';

    private readonly courseSelect = 'select';

    private readonly homeworkListPanelTitle = 'h2:has-text("作业列表")';
    private readonly homeworkCards = 'div:has(h3):has(span:has-text("份提交"))';

    // create dialog
    private readonly createDialogTitle = 'h2:has-text("发布作业")';
    private readonly formTitleInput = 'input[type="text"][required]';
    private readonly formPublishButton = 'button[type="submit"]:has-text("发布")';

    async waitForLoad(): Promise<void> {
        await super.waitForLoad();
        await this.page.waitForSelector(this.title, { timeout: 15000 });
        await this.page.waitForSelector(this.homeworkListPanelTitle, { timeout: 15000 });
    }

    async selectCourseByIndex(index: number): Promise<void> {
        const select = this.page.locator(this.courseSelect).first();
        await select.selectOption({ index });
        await this.page.waitForLoadState('networkidle');
    }

    async openCreateDialog(): Promise<void> {
        await this.click(this.publishButton);
        await this.page.waitForSelector(this.createDialogTitle, { timeout: 5000 });
    }

    async createHomework(title: string): Promise<void> {
        await this.openCreateDialog();
        await this.fill(this.formTitleInput, title);
        await this.click(this.formPublishButton);
        await this.page.waitForLoadState('networkidle');
    }

    async getHomeworkList(maxItems: number = 20): Promise<HomeworkListItem[]> {
        const cards = this.page.locator(this.homeworkCards);
        const count = await cards.count();
        const results: HomeworkListItem[] = [];

        for (let i = 0; i < Math.min(count, maxItems); i++) {
            const card = cards.nth(i);
            const title = (await card.locator('h3').first().textContent())?.trim() || '';
            const deadlineText = (await card.locator('span:has(span.material-symbols-outlined:has-text("schedule"))').first().textContent())?.trim() || '';
            if (title) results.push({ title, deadlineText });
        }

        return results;
    }
}
