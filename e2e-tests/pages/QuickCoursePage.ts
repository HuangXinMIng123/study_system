import { BasePage } from './BasePage';

/**
 * QuickCoursePage - 快速建课页面对象
 *
 * 路由: /quick-course
 */
export class QuickCoursePage extends BasePage {
    private readonly pageTitle = 'h2:has-text("选择课程模板")';

    // Step 1: templates
    private readonly templateCard = 'div[style*="cursor: pointer"]';

    // Step 2: form fields
    private readonly nameInput = 'input[name="name"]';
    private readonly semesterInput = 'input[name="semester"]';
    private readonly hoursInput = 'input[name="hours"]';
    private readonly creditInput = 'input[name="credit"]';

    // navigation buttons
    private readonly nextButton = 'button:has-text("下一步")';
    private readonly prevButton = 'button:has-text("上一步")';
    private readonly createButton = 'button:has-text("创建课程")';

    // success modal
    private readonly successModalTitle = 'text=课程创建成功';
    private readonly viewCourseButton = 'button:has-text("查看课程")';

    async waitForLoad(): Promise<void> {
        await super.waitForLoad();
        await this.page.waitForSelector(this.pageTitle, { timeout: 15000 });
    }

    async selectTemplateByName(templateName: string): Promise<void> {
        const card = this.page.locator(`${this.templateCard} h3:has-text("${templateName}")`).first();
        await card.scrollIntoViewIfNeeded();
        await card.click();
        await this.page.waitForLoadState('networkidle');
    }

    async fillCourseInfo(data: { name: string; semester: string; hours: string | number; credit?: string | number }): Promise<void> {
        await this.fill(this.nameInput, data.name);
        await this.fill(this.semesterInput, data.semester);

        const hoursStr = String(data.hours);
        const isNumeric = (v: string): boolean => /^-?\d+(\.\d+)?$/.test(v.trim());
        await this.fill(this.hoursInput, isNumeric(hoursStr) ? hoursStr : '');

        if (data.credit !== undefined) {
            const creditVisible = await this.isVisible(this.creditInput);
            if (creditVisible) {
                const creditStr = String(data.credit);
                await this.fill(this.creditInput, isNumeric(creditStr) ? creditStr : '');
            }
        }
    }

    async next(): Promise<void> {
        await this.click(this.nextButton);
        await this.page.waitForLoadState('networkidle');
    }

    async previous(): Promise<void> {
        await this.click(this.prevButton);
        await this.page.waitForLoadState('networkidle');
    }

    async createCourse(): Promise<void> {
        await this.click(this.createButton);
        await this.page.waitForSelector(this.successModalTitle, { timeout: 20000 });
    }

    async closeSuccessModalAndGoToCourses(): Promise<void> {
        await this.click(this.viewCourseButton);
        await this.page.waitForLoadState('networkidle');
    }
}
