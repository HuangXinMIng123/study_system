import { BasePage } from './BasePage';

export interface StudentRow {
    studentId: string;
    name: string;
    className: string;
    major: string;
    grade: string;
}

/**
 * StudentsPage - 学生管理页面对象
 *
 * 路由: /students
 */
export class StudentsPage extends BasePage {
    private readonly title = 'h1:has-text("学生管理")';
    private readonly addButton = 'button:has-text("添加学生")';
    private readonly searchInput = 'input[placeholder*="搜索学生"]';

    private readonly tableBodyRows = 'table tbody tr';

    // dialog
    private readonly dialogTitleAdd = 'h2:has-text("添加学生")';
    private readonly dialogTitleEdit = 'h2:has-text("编辑学生")';

    private readonly formStudentId = 'form input[required][type="text"]';
    private readonly formName = 'form input[required][type="text"]:nth-of-type(2)';
    private readonly cancelButton = 'button:has-text("取消")';
    private readonly submitButton = 'button[type="submit"]';

    async waitForLoad(): Promise<void> {
        await super.waitForLoad();
        await this.page.waitForSelector(this.title, { timeout: 15000 });
    }

    async search(term: string): Promise<void> {
        await this.fill(this.searchInput, term);
    }

    async openAddDialog(): Promise<void> {
        await this.click(this.addButton);
        await this.page.waitForSelector(this.dialogTitleAdd, { timeout: 5000 });
    }

    async closeDialog(): Promise<void> {
        const cancelVisible = await this.isVisible(this.cancelButton);
        if (cancelVisible) {
            await this.click(this.cancelButton);
        }
        await this.page.waitForTimeout(300);
    }

    async addStudent(data: { studentId: string; name: string }): Promise<void> {
        await this.openAddDialog();

        await this.fill(this.formStudentId, data.studentId);
        await this.fill(this.formName, data.name);

        await this.click(this.submitButton);
        await this.page.waitForLoadState('networkidle');
    }

    async getVisibleStudents(maxRows: number = 20): Promise<StudentRow[]> {
        const rows = this.page.locator(this.tableBodyRows);
        const count = await rows.count();
        const results: StudentRow[] = [];

        for (let i = 0; i < Math.min(count, maxRows); i++) {
            const row = rows.nth(i);
            const cols = row.locator('td');
            const colCount = await cols.count();

            // skip non-data rows
            if (colCount < 2) continue;

            const studentId = (await cols.nth(0).textContent())?.trim() || '';
            const name = (await cols.nth(1).textContent())?.trim() || '';
            const className = colCount > 2 ? ((await cols.nth(2).textContent())?.trim() || '') : '';
            const major = colCount > 3 ? ((await cols.nth(3).textContent())?.trim() || '') : '';
            const grade = colCount > 4 ? ((await cols.nth(4).textContent())?.trim() || '') : '';

            if (studentId || name) {
                results.push({ studentId, name, className, major, grade });
            }
        }

        return results;
    }
}
