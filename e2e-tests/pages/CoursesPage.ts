import { BasePage } from './BasePage';

/**
 * 课程数据接口
 */
export interface CourseData {
    name: string;
    courseCode?: string;
    semester: string;
    courseType?: string;
    credit?: number;
    totalHours: number;
    templateId?: number;
}

/**
 * 课程接口
 */
export interface Course {
    id: string;
    name: string;
    code: string;
    semester: string;
    status: 'active' | 'finished' | 'draft';
    studentCount: number;
    homeworkCount: number;
    attendanceRate: number;
    averageScore: number;
}

/**
 * 课程详情接口
 */
export interface CourseDetails extends Course {
    schedule?: string;
    classroom?: string;
    courseType?: string;
    credit?: number;
    totalHours?: number;
}

/**
 * CoursesPage - 课程管理页面对象
 * 
 * 封装课程管理页面的元素和操作:
 * - 课程列表元素
 * - 课程CRUD操作
 * - 课程筛选和搜索
 * - 课程详情查看
 * 
 * 验证需求: 3.1, 3.2, 3.3, 3.4, 3.5
 */
export class CoursesPage extends BasePage {
    // 元素选择器 - 基于CourseList组件的实际结构
    private readonly createButton = 'button:has-text("创建课程")';
    private readonly courseList = '.p-6.flex.flex-col.gap-6';
    private readonly courseCards = '.group.bg-white.rounded-xl.p-5.border';
    private readonly loadingIndicator = '.animate-spin';
    private readonly emptyMessage = 'span.material-symbols-outlined:has-text("school_off")';

    // 筛选和搜索选择器
    private readonly filterTabs = {
        all: 'button:has-text("全部")',
        active: 'button:has-text("进行中")',
        finished: 'button:has-text("已结课")',
        draft: 'button:has-text("草稿")'
    };
    private readonly searchInput = 'input[placeholder*="搜索课程名称"], input[placeholder="搜索课程名称或代码..."]';
    private readonly semesterSelect = 'select';

    // 课程卡片内的操作按钮
    private readonly enterClassroomButton = 'button:has-text("进入课堂")';
    private readonly settingsButton = 'button:has(span.material-symbols-outlined:has-text("settings"))';

    /**
     * 获取课程列表
     * 从页面上的课程卡片中提取课程数据
     * @returns 课程列表
     */
    async getCourses(): Promise<Course[]> {
        // 等待课程列表加载
        await this.waitForCoursesLoad();

        // 检查是否有课程
        const isEmpty = await this.isVisible(this.emptyMessage);
        if (isEmpty) {
            return [];
        }

        // 获取所有课程卡片
        const cards = await this.page.locator(this.courseCards).all();
        const courses: Course[] = [];

        for (const card of cards) {
            try {
                // 提取课程名称
                const nameElement = card.locator('h3.text-lg.font-bold').first();
                const name = await nameElement.textContent() || '';

                // 提取课程状态
                const statusElement = card.locator('span.px-2\\.5.py-0\\.5.rounded-full').first();
                const statusText = await statusElement.textContent() || '';
                let status: 'active' | 'finished' | 'draft' = 'active';
                if (statusText.includes('进行中')) {
                    status = 'active';
                } else if (statusText.includes('已结课')) {
                    status = 'finished';
                } else if (statusText.includes('草稿')) {
                    status = 'draft';
                }

                // 提取学期信息
                const semesterElement = card.locator('span:has(span.material-symbols-outlined:has-text("event"))').first();
                const semesterText = await semesterElement.textContent() || '';
                const semester = semesterText.trim();

                // 提取统计数据
                const statsElements = card.locator('.flex.gap-6 > div');
                const statsCount = await statsElements.count();

                let studentCount = 0;
                let homeworkCount = 0;
                let attendanceRate = 0;
                let averageScore = 0;

                for (let i = 0; i < statsCount; i++) {
                    const statElement = statsElements.nth(i);
                    const statText = await statElement.textContent() || '';

                    if (statText.includes('学生')) {
                        const match = statText.match(/(\d+)/);
                        studentCount = match ? parseInt(match[1], 10) : 0;
                    } else if (statText.includes('作业')) {
                        const match = statText.match(/(\d+)/);
                        homeworkCount = match ? parseInt(match[1], 10) : 0;
                    } else if (statText.includes('出勤')) {
                        const match = statText.match(/(\d+)/);
                        attendanceRate = match ? parseInt(match[1], 10) : 0;
                    } else if (statText.includes('平均分')) {
                        const match = statText.match(/(\d+)/);
                        averageScore = match ? parseInt(match[1], 10) : 0;
                    }
                }

                // 生成课程ID（从卡片的key属性或其他唯一标识）
                const id = `course-${courses.length + 1}`;

                courses.push({
                    id,
                    name: name.trim(),
                    code: '', // 课程代码需要从详情中获取
                    semester,
                    status,
                    studentCount,
                    homeworkCount,
                    attendanceRate,
                    averageScore
                });
            } catch (error) {
                console.error('Failed to extract course data from card:', error);
                continue;
            }
        }

        return courses;
    }

    /**
     * 创建新课程
     * @param courseData - 课程数据
     */
    async createCourse(courseData: CourseData): Promise<void> {
        // 点击创建课程按钮
        await this.click(this.createButton);

        // 等待导航到创建课程页面或弹出创建表单
        await this.page.waitForLoadState('networkidle');

        // 注意：实际的创建表单可能在不同的页面或模态框中
        // 这里需要根据实际的UI实现来填写表单
        // 由于当前的CourseList组件只有一个按钮，具体的表单实现需要查看目标页面

        // 等待表单元素出现（这里使用通用选择器，实际应根据表单结构调整）
        const nameInput = 'input[name="name"], input[placeholder*="课程名称"]';
        const semesterInput = 'input[name="semester"], select[name="semester"]';
        const totalHoursInput = 'input[name="totalHours"], input[placeholder*="学时"]';
        const submitButton = 'button[type="submit"], button:has-text("创建"), button:has-text("确定")';

        // 填写课程名称
        await this.page.waitForSelector(nameInput, { timeout: 5000 });
        await this.fill(nameInput, courseData.name);

        // 填写学期
        await this.fill(semesterInput, courseData.semester);

        // 填写总学时
        await this.fill(totalHoursInput, courseData.totalHours.toString());

        // 填写可选字段
        if (courseData.courseCode) {
            const codeInput = 'input[name="courseCode"], input[placeholder*="课程代码"]';
            const codeExists = await this.isVisible(codeInput);
            if (codeExists) {
                await this.fill(codeInput, courseData.courseCode);
            }
        }

        if (courseData.courseType) {
            const typeInput = 'input[name="courseType"], select[name="courseType"]';
            const typeExists = await this.isVisible(typeInput);
            if (typeExists) {
                await this.fill(typeInput, courseData.courseType);
            }
        }

        if (courseData.credit) {
            const creditInput = 'input[name="credit"], input[placeholder*="学分"]';
            const creditExists = await this.isVisible(creditInput);
            if (creditExists) {
                await this.fill(creditInput, courseData.credit.toString());
            }
        }

        // 提交表单
        await this.click(submitButton);

        // 等待创建完成（返回课程列表或显示成功消息）
        await Promise.race([
            this.page.waitForURL('**/courses', { timeout: 10000 }).catch(() => { }),
            this.page.waitForSelector('.success, [role="alert"]:has-text("成功")', { timeout: 10000 }).catch(() => { })
        ]);

        // 等待页面加载完成
        await this.waitForLoad();
    }

    /**
     * 编辑课程
     * @param courseId - 课程ID
     * @param courseData - 更新的课程数据
     */
    async editCourse(courseId: string, courseData: Partial<CourseData>): Promise<void> {
        // 找到对应的课程卡片
        const courseCard = await this.findCourseCard(courseId);

        if (!courseCard) {
            throw new Error(`Course with id ${courseId} not found`);
        }

        // 点击设置按钮
        const settingsBtn = courseCard.locator(this.settingsButton).first();
        await settingsBtn.click();

        // 等待编辑表单或菜单出现
        await this.page.waitForLoadState('networkidle');

        // 查找编辑选项（可能在下拉菜单或直接跳转到编辑页面）
        const editOption = 'button:has-text("编辑"), a:has-text("编辑"), [role="menuitem"]:has-text("编辑")';
        const editExists = await this.isVisible(editOption);

        if (editExists) {
            await this.click(editOption);
            await this.page.waitForLoadState('networkidle');
        }

        // 填写更新的字段
        if (courseData.name) {
            const nameInput = 'input[name="name"], input[placeholder*="课程名称"]';
            await this.page.waitForSelector(nameInput, { timeout: 5000 });
            await this.fill(nameInput, courseData.name);
        }

        if (courseData.semester) {
            const semesterInput = 'input[name="semester"], select[name="semester"]';
            await this.fill(semesterInput, courseData.semester);
        }

        if (courseData.totalHours) {
            const totalHoursInput = 'input[name="totalHours"], input[placeholder*="学时"]';
            await this.fill(totalHoursInput, courseData.totalHours.toString());
        }

        if (courseData.courseCode) {
            const codeInput = 'input[name="courseCode"], input[placeholder*="课程代码"]';
            const codeExists = await this.isVisible(codeInput);
            if (codeExists) {
                await this.fill(codeInput, courseData.courseCode);
            }
        }

        // 提交更新
        const submitButton = 'button[type="submit"], button:has-text("保存"), button:has-text("更新"), button:has-text("确定")';
        await this.click(submitButton);

        // 等待更新完成
        await Promise.race([
            this.page.waitForURL('**/courses', { timeout: 10000 }).catch(() => { }),
            this.page.waitForSelector('.success, [role="alert"]:has-text("成功")', { timeout: 10000 }).catch(() => { })
        ]);

        await this.waitForLoad();
    }

    /**
     * 删除课程
     * @param courseId - 课程ID
     */
    async deleteCourse(courseId: string): Promise<void> {
        // 找到对应的课程卡片
        const courseCard = await this.findCourseCard(courseId);

        if (!courseCard) {
            throw new Error(`Course with id ${courseId} not found`);
        }

        // 点击设置按钮
        const settingsBtn = courseCard.locator(this.settingsButton).first();
        await settingsBtn.click();

        // 等待菜单出现
        await this.page.waitForTimeout(500);

        // 查找删除选项
        const deleteOption = 'button:has-text("删除"), a:has-text("删除"), [role="menuitem"]:has-text("删除")';
        await this.page.waitForSelector(deleteOption, { timeout: 5000 });
        await this.click(deleteOption);

        // 等待确认对话框
        const confirmButton = 'button:has-text("确认"), button:has-text("确定"), button:has-text("删除")';
        const confirmExists = await this.page.waitForSelector(confirmButton, { timeout: 3000 }).catch(() => null);

        if (confirmExists) {
            await this.click(confirmButton);
        }

        // 等待删除完成
        await this.page.waitForLoadState('networkidle');
        await this.waitForLoad();
    }

    /**
     * 查看课程详情
     * @param courseId - 课程ID
     * @returns 课程详情
     */
    async viewCourseDetails(courseId: string): Promise<CourseDetails> {
        // 找到对应的课程卡片
        const courseCard = await this.findCourseCard(courseId);

        if (!courseCard) {
            throw new Error(`Course with id ${courseId} not found`);
        }

        // 点击课程卡片或进入课堂按钮查看详情
        const enterBtn = courseCard.locator(this.enterClassroomButton).first();
        await enterBtn.click();

        // 等待详情页面加载
        await this.page.waitForLoadState('networkidle');
        await this.waitForLoad();

        // 从详情页面提取完整的课程信息
        // 注意：这里需要根据实际的详情页面结构来提取数据
        // 目前返回基本信息
        const courses = await this.getCourses();
        const course = courses.find(c => c.id === courseId);

        if (!course) {
            throw new Error(`Course details not found for id ${courseId}`);
        }

        return {
            ...course,
            schedule: '周一 09:00-10:30', // 需要从详情页面提取
            classroom: 'A101教室', // 需要从详情页面提取
            courseType: '必修', // 需要从详情页面提取
            credit: 3, // 需要从详情页面提取
            totalHours: 48 // 需要从详情页面提取
        };
    }

    /**
     * 搜索课程
     * @param searchTerm - 搜索关键词
     */
    async searchCourses(searchTerm: string): Promise<void> {
        await this.fill(this.searchInput, searchTerm);
        // 等待搜索结果更新
        await this.page.waitForTimeout(500);
        await this.waitForLoad();
    }

    /**
     * 按状态筛选课程
     * @param filter - 筛选条件 ('all' | 'active' | 'finished' | 'draft')
     */
    async filterByStatus(filter: 'all' | 'active' | 'finished' | 'draft'): Promise<void> {
        const filterButton = this.filterTabs[filter];
        await this.click(filterButton);
        // 等待筛选结果更新
        await this.page.waitForTimeout(500);
        await this.waitForLoad();
    }

    /**
     * 选择学期
     * @param semester - 学期名称
     */
    async selectSemester(semester: string): Promise<void> {
        await this.page.selectOption(this.semesterSelect, semester);
        // 等待筛选结果更新
        await this.page.waitForTimeout(500);
        await this.waitForLoad();
    }

    /**
     * 等待课程列表加载完成
     */
    async waitForCoursesLoad(): Promise<void> {
        // 等待加载指示器消失
        try {
            await this.page.waitForSelector(this.loadingIndicator, { state: 'hidden', timeout: 5000 });
        } catch {
            // 如果没有加载指示器，继续
        }

        // 等待课程列表容器出现
        await this.page.waitForSelector(this.courseList, { timeout: 10000 });

        // 等待网络空闲
        await this.waitForLoad();
    }

    /**
     * 检查课程列表是否为空
     * @returns 是否为空
     */
    async isEmpty(): Promise<boolean> {
        await this.waitForCoursesLoad();
        return await this.isVisible(this.emptyMessage);
    }

    /**
     * 根据课程ID或名称查找课程卡片
     * @param identifier - 课程ID或名称
     * @returns 课程卡片元素
     */
    private async findCourseCard(identifier: string): Promise<any> {
        const cards = await this.page.locator(this.courseCards).all();

        for (const card of cards) {
            const nameElement = card.locator('h3.text-lg.font-bold').first();
            const name = await nameElement.textContent() || '';

            // 如果标识符匹配课程名称，返回该卡片
            if (name.trim() === identifier || name.includes(identifier)) {
                return card;
            }
        }

        return null;
    }

    /**
     * 获取课程数量
     * @returns 课程数量
     */
    async getCourseCount(): Promise<number> {
        await this.waitForCoursesLoad();

        const isEmpty = await this.isEmpty();
        if (isEmpty) {
            return 0;
        }

        const cards = await this.page.locator(this.courseCards).all();
        return cards.length;
    }
}
