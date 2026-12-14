const { readFileSync, writeFileSync, mkdirSync, existsSync } = require('fs');
const { dirname, join } = require('path');

class ReportGenerator {
    constructor(options = {}) {
        this.options = {
            inputJsonPath: options.inputJsonPath || join(__dirname, '..', 'reports', 'json', 'results.json'),
            outputDir: options.outputDir || join(__dirname, '..', 'reports', 'custom'),
            htmlFileName: options.htmlFileName || 'report.html',
            jsonFileName: options.jsonFileName || 'report.json'
        };
    }

    loadPlaywrightJson() {
        const raw = readFileSync(this.options.inputJsonPath, 'utf-8');
        return JSON.parse(raw);
    }

    flattenTestsFromSuites(suites, out) {
        if (!Array.isArray(suites)) return;
        for (const suite of suites) {
            if (suite && Array.isArray(suite.specs)) {
                for (const spec of suite.specs) {
                    const specTitle = spec?.title || '';
                    const tests = Array.isArray(spec?.tests) ? spec.tests : [];
                    for (const t of tests) {
                        const titleParts = [];
                        if (suite?.title) titleParts.push(suite.title);
                        if (specTitle) titleParts.push(specTitle);
                        const fullTitle = titleParts.filter(Boolean).join(' > ');

                        const results = Array.isArray(t?.results) ? t.results : [];
                        const lastResult = results.length ? results[results.length - 1] : undefined;
                        const status = lastResult?.status || t?.status || 'unknown';

                        out.push({
                            title: fullTitle || t?.title || 'Unnamed Test',
                            status,
                            duration: lastResult?.duration || 0,
                            error: lastResult?.error || null,
                            location: spec?.location || t?.location || null
                        });
                    }
                }
            }
            if (suite && Array.isArray(suite.suites)) {
                this.flattenTestsFromSuites(suite.suites, out);
            }
        }
    }

    normalize(playwrightJson) {
        const tests = [];

        if (playwrightJson && Array.isArray(playwrightJson.suites)) {
            this.flattenTestsFromSuites(playwrightJson.suites, tests);
        }

        const stats = playwrightJson?.stats || {};
        const computed = this.computeSummaryFromTests(tests);

        const summary = {
            total: Number.isFinite(stats?.total) ? stats.total : computed.total,
            passed: Number.isFinite(stats?.passed) ? stats.passed : computed.passed,
            failed: Number.isFinite(stats?.failed) ? stats.failed : computed.failed,
            skipped: Number.isFinite(stats?.skipped) ? stats.skipped : computed.skipped,
            durationMs: Number.isFinite(stats?.duration) ? stats.duration : computed.durationMs
        };

        const passRate = summary.total > 0 ? (summary.passed / summary.total) * 100 : 0;

        const failures = tests
            .filter(t => t.status === 'failed')
            .map(t => ({
                title: t.title,
                message: t.error?.message || 'Unknown error',
                stack: t.error?.stack || '',
                location: t.location || null,
                category: this.categorizeFailure(t)
            }));

        const report = {
            generatedAt: new Date().toISOString(),
            input: {
                jsonPath: this.options.inputJsonPath
            },
            summary: {
                ...summary,
                passRate
            },
            issues: failures,
            recommendations: this.generateRecommendations(failures)
        };

        return report;
    }

    computeSummaryFromTests(tests) {
        let passed = 0;
        let failed = 0;
        let skipped = 0;
        let durationMs = 0;

        for (const t of tests) {
            if (t.status === 'passed') passed += 1;
            else if (t.status === 'failed') failed += 1;
            else if (t.status === 'skipped') skipped += 1;
            durationMs += t.duration || 0;
        }

        return {
            total: tests.length,
            passed,
            failed,
            skipped,
            durationMs
        };
    }

    categorizeFailure(test) {
        const title = (test.title || '').toLowerCase();
        const msg = (test.error?.message || '').toLowerCase();
        const stack = (test.error?.stack || '').toLowerCase();
        const content = `${title} ${msg} ${stack}`;

        if (content.includes('timeout') || content.includes('timed out') || content.includes('超时')) return 'Performance/Timeout';
        if (content.includes('locator') || content.includes('element') || content.includes('strict mode')) return 'UI/Locator';
        if (content.includes('api') || content.includes('request') || content.includes('response') || content.includes('network')) return 'API/Network';
        if (content.includes('auth') || content.includes('login') || content.includes('token') || content.includes('权限')) return 'Auth';
        return 'Functional';
    }

    generateRecommendations(issues) {
        const rec = [];
        const byCategory = issues.reduce((acc, i) => {
            acc[i.category] = (acc[i.category] || 0) + 1;
            return acc;
        }, {});

        if (byCategory['UI/Locator']) rec.push('存在元素定位相关失败，建议优先收敛选择器策略（尽量使用更稳定的文本/role/测试id），并减少对结构性 DOM 的依赖。');
        if (byCategory['Performance/Timeout']) rec.push('存在超时相关失败，建议检查页面加载依赖的网络请求与等待条件，必要时提高关键步骤的等待策略或做接口 mock。');
        if (byCategory['API/Network']) rec.push('存在 API/网络相关失败，建议核对 route mock 覆盖范围与接口路径，避免漏拦截导致依赖后端波动。');
        if (byCategory['Auth']) rec.push('存在认证相关失败，建议统一复用登录/注入 token 的 fixture，并校验 localStorage/sessionStorage 的 key 是否一致。');
        if (!rec.length && issues.length) rec.push('存在功能性失败，建议结合失败用例的截图/trace 与控制台日志定位根因。');
        if (!issues.length) rec.push('未发现失败用例，建议将报告产物归档并在 CI 中开启失败时上传。');

        return rec;
    }

    renderHtml(report) {
        const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const durationSec = (report.summary.durationMs / 1000).toFixed(1);

        return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>E2E 自定义测试报告</title>
<style>
body { font-family: Arial, sans-serif; margin: 24px; color: #1f2937; }
.header { display:flex; justify-content:space-between; align-items:flex-end; gap: 16px; margin-bottom: 16px; }
.card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; background: #fff; }
.grid { display:grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.k { font-size: 12px; color:#6b7280; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.v { font-size: 22px; font-weight: 800; margin-top: 6px; }
.badge { display:inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 700; }
.badge.pass { background: #dcfce7; color: #166534; }
.badge.fail { background: #fee2e2; color: #991b1b; }
.section { margin-top: 16px; }
.issue { border-left: 4px solid #e5e7eb; padding: 12px 12px 12px 12px; margin-top: 10px; border-radius: 10px; background: #fafafa; }
.issue.fail { border-left-color: #ef4444; }
.issue h3 { margin: 0 0 6px 0; font-size: 14px; }
.issue .meta { font-size: 12px; color: #6b7280; margin-bottom: 8px; }
pre { white-space: pre-wrap; word-break: break-word; background: #0b1020; color: #e5e7eb; padding: 10px; border-radius: 10px; overflow:auto; }
ul { margin: 8px 0 0 18px; }
@media (max-width: 900px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
</head>
<body>
<div class="header">
  <div>
    <h1 style="margin:0;">E2E 自定义测试报告</h1>
    <div style="color:#6b7280; font-size: 12px; margin-top:6px;">生成时间: ${esc(report.generatedAt)}</div>
    <div style="color:#6b7280; font-size: 12px; margin-top:2px;">输入: ${esc(report.input.jsonPath)}</div>
  </div>
  <div>
    ${report.summary.failed > 0 ? `<span class="badge fail">FAILED</span>` : `<span class="badge pass">PASSED</span>`}
  </div>
</div>

<div class="grid">
  <div class="card"><div class="k">Total</div><div class="v">${report.summary.total}</div></div>
  <div class="card"><div class="k">Passed</div><div class="v">${report.summary.passed}</div></div>
  <div class="card"><div class="k">Failed</div><div class="v">${report.summary.failed}</div></div>
  <div class="card"><div class="k">Duration</div><div class="v">${durationSec}s</div></div>
</div>

<div class="section card">
  <div class="k">Pass Rate</div>
  <div class="v">${report.summary.passRate.toFixed(1)}%</div>
</div>

<div class="section card">
  <div class="k">Recommendations</div>
  <ul>
    ${report.recommendations.map(r => `<li>${esc(r)}</li>`).join('')}
  </ul>
</div>

<div class="section">
  <h2 style="margin:0 0 8px 0;">Issues (${report.issues.length})</h2>
  ${report.issues.map(i => `
    <div class="issue fail">
      <h3>${esc(i.title)}</h3>
      <div class="meta">Category: ${esc(i.category)}${i.location ? ` | Location: ${esc(i.location.file || '')}:${esc(i.location.line || '')}` : ''}</div>
      <div><strong>Message:</strong> ${esc(i.message)}</div>
      ${i.stack ? `<details style="margin-top:8px;"><summary>Stack</summary><pre>${esc(i.stack)}</pre></details>` : ''}
    </div>
  `).join('')}
</div>

</body>
</html>`;
    }

    ensureDir(p) {
        if (!existsSync(p)) mkdirSync(p, { recursive: true });
    }

    writeOutputs(report) {
        this.ensureDir(this.options.outputDir);

        const jsonPath = join(this.options.outputDir, this.options.jsonFileName);
        const htmlPath = join(this.options.outputDir, this.options.htmlFileName);

        writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf-8');
        writeFileSync(htmlPath, this.renderHtml(report), 'utf-8');

        return { jsonPath, htmlPath };
    }

    generate() {
        const pw = this.loadPlaywrightJson();
        const report = this.normalize(pw);
        return this.writeOutputs(report);
    }
}

function parseArgs(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i += 1) {
        const a = argv[i];
        if (a === '--input' && argv[i + 1]) out.inputJsonPath = argv[i + 1];
        if (a === '--outDir' && argv[i + 1]) out.outputDir = argv[i + 1];
        if (a === '--html' && argv[i + 1]) out.htmlFileName = argv[i + 1];
        if (a === '--json' && argv[i + 1]) out.jsonFileName = argv[i + 1];
    }
    return out;
}

if (require.main === module) {
    try {
        const opts = parseArgs(process.argv.slice(2));
        const gen = new ReportGenerator(opts);
        const { jsonPath, htmlPath } = gen.generate();
        process.stdout.write(`Custom report generated:\n- ${jsonPath}\n- ${htmlPath}\n`);
    } catch (e) {
        process.stderr.write(`Failed to generate custom report: ${e && e.message ? e.message : String(e)}\n`);
        process.exitCode = 1;
    }
}

module.exports = { ReportGenerator };
