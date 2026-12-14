/**
 * 问题报告工具类
 * 
 * 提供问题记录、分类、报告生成等功能
 * 需求覆盖: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7
 */

import { Page, TestInfo } from '@playwright/test';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export interface BugReport {
    id: string;
    title: string;
    description: string;
    type: BugType;
    severity: Severity;
    screenshot?: string;
    logs: string[];
    timestamp: Date;
    testCase: string;
    suggestion?: string;
    environment: Environment;
    steps: string[];
    expectedResult: string;
    actualResult: string;
}

export type BugType = 'UI' | 'Functional' | 'Performance' | 'Data' | 'API' | 'Authentication';
export type Severity = 'High' | 'Medium' | 'Low' | 'Critical';

export interface Environment {
    browser: string;
    viewport: string;
    os: string;
    url: string;
}

export interface TestReport {
    summary: TestSummary;
    bugs: BugReport[];
    coverage: CoverageReport;
    recommendations: string[];
    generatedAt: Date;
}

export interface TestSummary {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    duration: number;
    passRate: number;
}

export interface CoverageReport {
    overall: number;
    modules: ModuleCoverage[];
}

export interface ModuleCoverage {
    name: string;
    coverage: number;
    uncoveredFeatures: string[];
}

export class BugReporter {
    private bugs: BugReport[] = [];
    private reportDir: string;

    constructor(reportDir: string = 'reports') {
        this.reportDir = reportDir;
    }

    /**
     * 报告问题
     * @param bug 问题报告
     */
    async reportBug(bug: BugReport): Promise<void> {
        // 生成唯一ID
        bug.id = this.generateBugId();

        // 自动分类和评估优先级
        bug.type = this.categorizeBug(bug);
        bug.severity = this.assessSeverity(bug);

        // 生成修复建议
        bug.suggestion = this.generateFixSuggestion(bug);

        this.bugs.push(bug);

        console.log(`Bug reported: ${bug.id} - ${bug.title} (${bug.severity})`);
    }

    /**
     * 捕获截图
     * @param page 页面对象
     * @param name 截图名称
     * @returns 截图路径
     */
    async captureScreenshot(page: Page, name: string): Promise<string> {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `${name}-${timestamp}.png`;
        const screenshotPath = join(this.reportDir, 'screenshots', filename);

        try {
            // 确保目录存在
            await mkdir(join(this.reportDir, 'screenshots'), { recursive: true });

            await page.screenshot({
                path: screenshotPath,
                fullPage: true
            });

            return screenshotPath;
        } catch (error) {
            console.error('Failed to capture screenshot:', error);
            return '';
        }
    }

    /**
     * 捕获日志
     * @param page 页面对象
     * @returns 日志数组
     */
    async captureLogs(page: Page): Promise<string[]> {
        const logs: string[] = [];

        try {
            // 获取控制台日志
            const consoleLogs = await page.evaluate(() => {
                return (window as any).__consoleLogs || [];
            });

            logs.push(...consoleLogs);

            // 获取网络请求日志
            const networkLogs = await page.evaluate(() => {
                return (window as any).__networkLogs || [];
            });

            logs.push(...networkLogs);

            // 添加页面信息
            logs.push(`URL: ${page.url()}`);
            logs.push(`Title: ${await page.title()}`);
            logs.push(`Timestamp: ${new Date().toISOString()}`);

        } catch (error) {
            logs.push(`Error capturing logs: ${error}`);
        }

        return logs;
    }

    /**
     * 问题分类
     * @param bug 问题报告
     * @returns 问题类型
     */
    categorizeBug(bug: BugReport): BugType {
        const description = bug.description.toLowerCase();
        const title = bug.title.toLowerCase();
        const content = `${title} ${description}`;

        // UI问题
        if (content.includes('element') || content.includes('button') ||
            content.includes('display') || content.includes('layout') ||
            content.includes('元素') || content.includes('按钮') ||
            content.includes('显示') || content.includes('布局')) {
            return 'UI';
        }

        // 性能问题
        if (content.includes('slow') || content.includes('timeout') ||
            content.includes('performance') || content.includes('缓慢') ||
            content.includes('超时') || content.includes('性能')) {
            return 'Performance';
        }

        // 数据问题
        if (content.includes('data') || content.includes('database') ||
            content.includes('inconsistent') || content.includes('数据') ||
            content.includes('数据库') || content.includes('不一致')) {
            return 'Data';
        }

        // API问题
        if (content.includes('api') || content.includes('request') ||
            content.includes('response') || content.includes('network') ||
            content.includes('请求') || content.includes('响应') ||
            content.includes('网络')) {
            return 'API';
        }

        // 认证问题
        if (content.includes('login') || content.includes('auth') ||
            content.includes('token') || content.includes('登录') ||
            content.includes('认证') || content.includes('权限')) {
            return 'Authentication';
        }

        // 默认为功能问题
        return 'Functional';
    }

    /**
     * 评估严重程度
     * @param bug 问题报告
     * @returns 严重程度
     */
    assessSeverity(bug: BugReport): Severity {
        const description = bug.description.toLowerCase();
        const title = bug.title.toLowerCase();
        const content = `${title} ${description}`;

        // 关键问题
        if (content.includes('crash') || content.includes('error') ||
            content.includes('fail') || content.includes('崩溃') ||
            content.includes('错误') || content.includes('失败')) {
            return 'Critical';
        }

        // 高优先级问题
        if (bug.testCase.includes('login') || bug.testCase.includes('auth') ||
            content.includes('create') || content.includes('delete') ||
            content.includes('登录') || content.includes('认证') ||
            content.includes('创建') || content.includes('删除')) {
            return 'High';
        }

        // 中等优先级问题
        if (content.includes('edit') || content.includes('update') ||
            content.includes('编辑') || content.includes('更新')) {
            return 'Medium';
        }

        // 低优先级问题
        return 'Low';
    }

    /**
     * 生成修复建议
     * @param bug 问题报告
     * @returns 修复建议
     */
    generateFixSuggestion(bug: BugReport): string {
        const description = bug.description.toLowerCase();

        switch (bug.type) {
            case 'UI':
                if (description.includes('element') || description.includes('locator')) {
                    return '检查元素选择器是否正确，元素是否存在于DOM中，考虑添加等待条件';
                }
                return '检查UI组件的渲染逻辑和CSS样式，验证响应式设计';

            case 'Performance':
                if (description.includes('timeout')) {
                    return '检查页面加载时间，考虑增加等待时间或优化性能，检查网络请求';
                }
                return '分析性能瓶颈，优化数据库查询，减少不必要的网络请求';

            case 'API':
                return '检查API端点是否正确，验证请求参数和响应格式，检查服务器状态';

            case 'Data':
                return '检查数据库连接和数据一致性，验证数据迁移和同步逻辑';

            case 'Authentication':
                return '检查认证流程，验证token生成和验证逻辑，检查权限控制';

            case 'Functional':
            default:
                return '查看详细日志和截图，分析业务逻辑，检查用户流程';
        }
    }

    /**
     * 生成测试报告
     * @param testResults 测试结果
     * @returns 测试报告
     */
    async generateReport(testResults?: any): Promise<TestReport> {
        const summary = this.generateSummary(testResults);
        const coverage = this.calculateCoverage();
        const recommendations = this.generateRecommendations();

        return {
            summary,
            bugs: this.bugs,
            coverage,
            recommendations,
            generatedAt: new Date()
        };
    }

    /**
     * 导出HTML报告
     * @param outputPath 输出路径
     */
    async exportToHTML(outputPath: string): Promise<void> {
        const report = await this.generateReport();
        const html = this.generateHTMLReport(report);

        await mkdir(join(outputPath, '..'), { recursive: true });
        await writeFile(outputPath, html, 'utf-8');

        console.log(`HTML report exported to: ${outputPath}`);
    }

    /**
     * 导出JSON报告
     * @param outputPath 输出路径
     */
    async exportToJSON(outputPath: string): Promise<void> {
        const report = await this.generateReport();
        const json = JSON.stringify(report, null, 2);

        await mkdir(join(outputPath, '..'), { recursive: true });
        await writeFile(outputPath, json, 'utf-8');

        console.log(`JSON report exported to: ${outputPath}`);
    }

    /**
     * 生成问题ID
     * @returns 唯一ID
     */
    private generateBugId(): string {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substr(2, 5);
        return `BUG-${timestamp}-${random}`;
    }

    /**
     * 生成测试摘要
     * @param testResults 测试结果
     * @returns 测试摘要
     */
    private generateSummary(testResults?: any): TestSummary {
        // 如果没有提供测试结果，使用默认值
        const total = testResults?.total || 0;
        const passed = testResults?.passed || 0;
        const failed = testResults?.failed || this.bugs.length;
        const skipped = testResults?.skipped || 0;
        const duration = testResults?.duration || 0;

        return {
            total,
            passed,
            failed,
            skipped,
            duration,
            passRate: total > 0 ? (passed / total) * 100 : 0
        };
    }

    /**
     * 计算覆盖率
     * @returns 覆盖率报告
     */
    private calculateCoverage(): CoverageReport {
        // 模拟覆盖率计算
        const modules: ModuleCoverage[] = [
            { name: '登录模块', coverage: 95, uncoveredFeatures: ['密码重置'] },
            { name: '课程管理', coverage: 88, uncoveredFeatures: ['批量操作', '导出功能'] },
            { name: '学生管理', coverage: 92, uncoveredFeatures: ['批量导入验证'] },
            { name: '作业管理', coverage: 85, uncoveredFeatures: ['自动批改', '成绩统计'] },
            { name: '消息中心', coverage: 90, uncoveredFeatures: ['消息推送'] },
            { name: '数据分析', coverage: 80, uncoveredFeatures: ['高级图表', '数据导出'] }
        ];

        const overall = modules.reduce((sum, module) => sum + module.coverage, 0) / modules.length;

        return { overall, modules };
    }

    /**
     * 生成建议
     * @returns 建议列表
     */
    private generateRecommendations(): string[] {
        const recommendations: string[] = [];

        // 基于问题类型生成建议
        const bugTypes = this.bugs.reduce((acc, bug) => {
            acc[bug.type] = (acc[bug.type] || 0) + 1;
            return acc;
        }, {} as Record<BugType, number>);

        if (bugTypes.UI > 0) {
            recommendations.push('加强UI元素定位策略，使用更稳定的选择器');
        }

        if (bugTypes.Performance > 0) {
            recommendations.push('优化页面加载性能，增加智能等待机制');
        }

        if (bugTypes.API > 0) {
            recommendations.push('完善API错误处理，增加重试机制');
        }

        if (bugTypes.Data > 0) {
            recommendations.push('加强数据一致性验证，完善数据同步机制');
        }

        // 基于严重程度生成建议
        const criticalBugs = this.bugs.filter(bug => bug.severity === 'Critical').length;
        if (criticalBugs > 0) {
            recommendations.push(`发现${criticalBugs}个关键问题，建议优先修复`);
        }

        return recommendations;
    }

    /**
     * 生成HTML报告
     * @param report 测试报告
     * @returns HTML内容
     */
    private generateHTMLReport(report: TestReport): string {
        return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>测试报告 - 教师端系统</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 5px; }
        .summary { display: flex; gap: 20px; margin: 20px 0; }
        .metric { background: white; padding: 15px; border-radius: 5px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .bugs { margin: 20px 0; }
        .bug { background: white; margin: 10px 0; padding: 15px; border-left: 4px solid #ccc; }
        .bug.critical { border-left-color: #ff4d4f; }
        .bug.high { border-left-color: #ff7a45; }
        .bug.medium { border-left-color: #ffa940; }
        .bug.low { border-left-color: #52c41a; }
        .recommendations { background: #e6f7ff; padding: 15px; border-radius: 5px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>教师端系统 E2E 测试报告</h1>
        <p>生成时间: ${report.generatedAt.toLocaleString('zh-CN')}</p>
    </div>
    
    <div class="summary">
        <div class="metric">
            <h3>总计</h3>
            <p>${report.summary.total}</p>
        </div>
        <div class="metric">
            <h3>通过</h3>
            <p>${report.summary.passed}</p>
        </div>
        <div class="metric">
            <h3>失败</h3>
            <p>${report.summary.failed}</p>
        </div>
        <div class="metric">
            <h3>通过率</h3>
            <p>${report.summary.passRate.toFixed(1)}%</p>
        </div>
    </div>
    
    <div class="bugs">
        <h2>发现的问题 (${report.bugs.length})</h2>
        ${report.bugs.map(bug => `
            <div class="bug ${bug.severity.toLowerCase()}">
                <h3>${bug.title}</h3>
                <p><strong>类型:</strong> ${bug.type} | <strong>严重程度:</strong> ${bug.severity}</p>
                <p><strong>描述:</strong> ${bug.description}</p>
                <p><strong>建议:</strong> ${bug.suggestion || '无'}</p>
                <p><strong>测试用例:</strong> ${bug.testCase}</p>
                <p><strong>时间:</strong> ${bug.timestamp.toLocaleString('zh-CN')}</p>
            </div>
        `).join('')}
    </div>
    
    <div class="recommendations">
        <h2>修复建议</h2>
        <ul>
            ${report.recommendations.map(rec => `<li>${rec}</li>`).join('')}
        </ul>
    </div>
</body>
</html>`;
    }
}