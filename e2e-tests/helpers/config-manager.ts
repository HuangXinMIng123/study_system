/**
 * 测试配置管理器
 * 
 * 管理测试配置和环境变量，支持多环境配置
 * 需求覆盖: 16.1, 16.2, 16.3, 16.4, 16.5
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

export interface DatabaseConfig {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    testDataPrefix: string;
}

export interface ApplicationURLs {
    frontend: string;
    backend: string;
}

export interface TestDataConfig {
    prefix: string;
    cleanupOnSuccess: boolean;
    cleanupOnFailure: boolean;
    isolationStrategy: 'prefix' | 'database' | 'schema';
}

export interface PlaywrightConfig {
    headless: boolean;
    timeout: number;
    retries: number;
    workers: number;
}

export interface ReportingConfig {
    outputDir: string;
    captureScreenshots: boolean;
    captureTraces: boolean;
    generateHTMLReport: boolean;
}

export interface TestConfig {
    database: DatabaseConfig;
    application: ApplicationURLs;
    testData: TestDataConfig;
    playwright: PlaywrightConfig;
    reporting: ReportingConfig;
}

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

export class TestConfigManager {
    private static instance: TestConfigManager;
    private config: TestConfig | null = null;

    private constructor() { }

    /**
     * 获取配置管理器单例
     */
    static getInstance(): TestConfigManager {
        if (!TestConfigManager.instance) {
            TestConfigManager.instance = new TestConfigManager();
        }
        return TestConfigManager.instance;
    }

    /**
     * 加载配置
     * @param configPath 配置文件路径（可选）
     * @returns 测试配置
     */
    async loadConfig(configPath?: string): Promise<TestConfig> {
        // 加载环境变量
        const envPath = configPath || path.join(__dirname, '..', '.env');
        if (fs.existsSync(envPath)) {
            dotenv.config({ path: envPath });
        } else {
            console.warn(`配置文件不存在: ${envPath}，使用环境变量`);
        }

        // 构建配置对象
        this.config = {
            database: this.loadDatabaseConfig(),
            application: this.loadApplicationURLs(),
            testData: this.loadTestDataConfig(),
            playwright: this.loadPlaywrightConfig(),
            reporting: this.loadReportingConfig()
        };

        // 验证配置
        const validation = this.validateConfig(this.config);
        if (!validation.isValid) {
            throw new Error(
                `配置验证失败:\n${validation.errors.map(e => `  - ${e}`).join('\n')}\n\n` +
                `请参考 .env.example 文件配置所需参数。`
            );
        }

        return this.config;
    }

    /**
     * 验证配置
     * @param config 测试配置
     * @returns 验证结果
     */
    validateConfig(config: TestConfig): ValidationResult {
        const errors: string[] = [];

        // 验证数据库配置
        if (!config.database.host) {
            errors.push('数据库主机 (DB_HOST) 未配置');
        }
        if (!config.database.port || config.database.port < 1 || config.database.port > 65535) {
            errors.push('数据库端口 (DB_PORT) 无效');
        }
        if (!config.database.database) {
            errors.push('数据库名称 (DB_NAME) 未配置');
        }
        if (!config.database.user) {
            errors.push('数据库用户 (DB_USER) 未配置');
        }
        if (!config.database.password) {
            errors.push('数据库密码 (DB_PASSWORD) 未配置');
        }

        // 验证应用 URL
        if (!config.application.frontend) {
            errors.push('前端 URL (FRONTEND_URL) 未配置');
        } else if (!this.isValidURL(config.application.frontend)) {
            errors.push('前端 URL (FRONTEND_URL) 格式无效');
        }

        if (!config.application.backend) {
            errors.push('后端 URL (BACKEND_URL) 未配置');
        } else if (!this.isValidURL(config.application.backend)) {
            errors.push('后端 URL (BACKEND_URL) 格式无效');
        }

        // 验证测试数据配置
        if (!config.testData.prefix) {
            errors.push('测试数据前缀 (TEST_DATA_PREFIX) 未配置');
        }

        // 验证 Playwright 配置
        if (config.playwright.timeout < 0) {
            errors.push('Playwright 超时时间 (PLAYWRIGHT_TIMEOUT) 必须为正数');
        }
        if (config.playwright.workers < 1) {
            errors.push('Playwright 工作进程数 (PLAYWRIGHT_WORKERS) 必须至少为 1');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * 获取数据库配置
     */
    getDatabaseConfig(): DatabaseConfig {
        if (!this.config) {
            throw new Error('配置未加载，请先调用 loadConfig()');
        }
        return this.config.database;
    }

    /**
     * 获取应用 URL
     */
    getApplicationURLs(): ApplicationURLs {
        if (!this.config) {
            throw new Error('配置未加载，请先调用 loadConfig()');
        }
        return this.config.application;
    }

    /**
     * 获取测试数据配置
     */
    getTestDataConfig(): TestDataConfig {
        if (!this.config) {
            throw new Error('配置未加载，请先调用 loadConfig()');
        }
        return this.config.testData;
    }

    /**
     * 获取 Playwright 配置
     */
    getPlaywrightConfig(): PlaywrightConfig {
        if (!this.config) {
            throw new Error('配置未加载，请先调用 loadConfig()');
        }
        return this.config.playwright;
    }

    /**
     * 获取报告配置
     */
    getReportingConfig(): ReportingConfig {
        if (!this.config) {
            throw new Error('配置未加载，请先调用 loadConfig()');
        }
        return this.config.reporting;
    }

    /**
     * 加载数据库配置
     */
    private loadDatabaseConfig(): DatabaseConfig {
        return {
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '3306', 10),
            database: process.env.DB_NAME || 'study_system',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '123456',
            testDataPrefix: process.env.TEST_DATA_PREFIX || 'test_'
        };
    }

    /**
     * 加载应用 URL 配置
     */
    private loadApplicationURLs(): ApplicationURLs {
        return {
            frontend: process.env.FRONTEND_URL || 'http://localhost:5173',
            backend: process.env.BACKEND_URL || 'http://localhost:8081'
        };
    }

    /**
     * 加载测试数据配置
     */
    private loadTestDataConfig(): TestDataConfig {
        return {
            prefix: process.env.TEST_DATA_PREFIX || 'test_',
            cleanupOnSuccess: process.env.CLEANUP_ON_SUCCESS !== 'false',
            cleanupOnFailure: process.env.CLEANUP_ON_FAILURE === 'true',
            isolationStrategy: (process.env.ISOLATION_STRATEGY as any) || 'prefix'
        };
    }

    /**
     * 加载 Playwright 配置
     */
    private loadPlaywrightConfig(): PlaywrightConfig {
        return {
            headless: process.env.HEADLESS !== 'false',
            timeout: parseInt(process.env.PLAYWRIGHT_TIMEOUT || '30000', 10),
            retries: parseInt(process.env.PLAYWRIGHT_RETRIES || '2', 10),
            workers: parseInt(process.env.PLAYWRIGHT_WORKERS || '4', 10)
        };
    }

    /**
     * 加载报告配置
     */
    private loadReportingConfig(): ReportingConfig {
        return {
            outputDir: process.env.REPORT_DIR || 'reports',
            captureScreenshots: process.env.CAPTURE_SCREENSHOTS !== 'false',
            captureTraces: process.env.CAPTURE_TRACES === 'true',
            generateHTMLReport: process.env.GENERATE_HTML_REPORT !== 'false'
        };
    }

    /**
     * 验证 URL 格式
     */
    private isValidURL(url: string): boolean {
        try {
            const parsedUrl = new URL(url);
            // 只接受 http 和 https 协议
            return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
        } catch {
            return false;
        }
    }

    /**
     * 获取完整配置（用于调试）
     */
    getFullConfig(): TestConfig {
        if (!this.config) {
            throw new Error('配置未加载，请先调用 loadConfig()');
        }
        return this.config;
    }

    /**
     * 打印配置摘要
     */
    printConfigSummary(): void {
        if (!this.config) {
            console.log('配置未加载');
            return;
        }

        console.log('\n=== 测试配置摘要 ===');
        console.log(`数据库: ${this.config.database.host}:${this.config.database.port}/${this.config.database.database}`);
        console.log(`前端: ${this.config.application.frontend}`);
        console.log(`后端: ${this.config.application.backend}`);
        console.log(`测试数据前缀: ${this.config.testData.prefix}`);
        console.log(`Playwright 工作进程: ${this.config.playwright.workers}`);
        console.log(`报告目录: ${this.config.reporting.outputDir}`);
        console.log('===================\n');
    }
}

// 导出单例实例
export const configManager = TestConfigManager.getInstance();
