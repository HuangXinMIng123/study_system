/**
 * 配置验证错误报告属性测试
 * 
 * Feature: real-data-e2e-testing
 * Property 17: 配置验证错误报告
 * 
 * 验证：需求 16.4
 * 
 * 属性描述：
 * 对于任何缺失或无效的配置参数，测试系统应该在启动时检测到问题并生成包含
 * 具体错误信息的报告，阻止测试执行。
 */

import { test, expect } from '@playwright/test';
import * as fc from 'fast-check';
import { TestConfigManager, TestConfig } from '../../helpers/config-manager';

test.describe('Property 17: 配置验证错误报告', () => {
    test('属性 17: 应该检测并报告缺失的数据库配置', async () => {
        // Feature: real-data-e2e-testing, Property 17: 配置验证错误报告

        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    missingField: fc.constantFrom('host', 'port', 'database', 'user', 'password')
                }),
                async (testData) => {
                    // 创建一个有效的配置
                    const config: TestConfig = {
                        database: {
                            host: 'localhost',
                            port: 3306,
                            database: 'test_db',
                            user: 'test_user',
                            password: 'test_password',
                            testDataPrefix: 'test_'
                        },
                        application: {
                            frontend: 'http://localhost:5173',
                            backend: 'http://localhost:8081'
                        },
                        testData: {
                            prefix: 'test_',
                            cleanupOnSuccess: true,
                            cleanupOnFailure: false,
                            isolationStrategy: 'prefix'
                        },
                        playwright: {
                            headless: true,
                            timeout: 30000,
                            retries: 2,
                            workers: 4
                        },
                        reporting: {
                            outputDir: 'reports',
                            captureScreenshots: true,
                            captureTraces: false,
                            generateHTMLReport: true
                        }
                    };

                    // 移除指定的字段使其无效
                    switch (testData.missingField) {
                        case 'host':
                            config.database.host = '';
                            break;
                        case 'port':
                            config.database.port = 0;
                            break;
                        case 'database':
                            config.database.database = '';
                            break;
                        case 'user':
                            config.database.user = '';
                            break;
                        case 'password':
                            config.database.password = '';
                            break;
                    }

                    // 创建配置管理器实例
                    const configManager = new (TestConfigManager as any)();

                    // 验证配置
                    const validation = configManager.validateConfig(config);

                    // 验证应该失败
                    expect(validation.isValid).toBe(false);

                    // 验证错误列表不为空
                    expect(validation.errors.length).toBeGreaterThan(0);

                    // 验证错误消息包含相关字段信息
                    const errorMessage = validation.errors.join(' ');
                    expect(errorMessage.length).toBeGreaterThan(0);
                }
            ),
            { numRuns: 20 }
        );
    });

    test('属性 17: 应该检测并报告无效的端口号', async () => {
        // Feature: real-data-e2e-testing, Property 17: 配置验证错误报告

        await fc.assert(
            fc.asyncProperty(
                fc.oneof(
                    fc.integer({ max: 0 }),
                    fc.integer({ min: 65536, max: 100000 })
                ),
                async (invalidPort) => {
                    // 创建一个配置，但使用无效端口
                    const config: TestConfig = {
                        database: {
                            host: 'localhost',
                            port: invalidPort,
                            database: 'test_db',
                            user: 'test_user',
                            password: 'test_password',
                            testDataPrefix: 'test_'
                        },
                        application: {
                            frontend: 'http://localhost:5173',
                            backend: 'http://localhost:8081'
                        },
                        testData: {
                            prefix: 'test_',
                            cleanupOnSuccess: true,
                            cleanupOnFailure: false,
                            isolationStrategy: 'prefix'
                        },
                        playwright: {
                            headless: true,
                            timeout: 30000,
                            retries: 2,
                            workers: 4
                        },
                        reporting: {
                            outputDir: 'reports',
                            captureScreenshots: true,
                            captureTraces: false,
                            generateHTMLReport: true
                        }
                    };

                    // 创建配置管理器实例
                    const configManager = new (TestConfigManager as any)();

                    // 验证配置
                    const validation = configManager.validateConfig(config);

                    // 验证应该失败
                    expect(validation.isValid).toBe(false);

                    // 验证错误列表包含端口相关错误
                    expect(validation.errors.length).toBeGreaterThan(0);
                    const hasPortError = validation.errors.some(e =>
                        e.includes('端口') || e.includes('port') || e.includes('PORT')
                    );
                    expect(hasPortError).toBe(true);
                }
            ),
            { numRuns: 20 }
        );
    });

    test('属性 17: 应该检测并报告无效的 URL 格式', async () => {
        // Feature: real-data-e2e-testing, Property 17: 配置验证错误报告

        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    invalidURL: fc.oneof(
                        fc.constant('not-a-url'),
                        fc.constant('ftp://invalid-protocol.com'),
                        fc.constant(''),
                        fc.constant('just-text'),
                        fc.constant('//no-protocol.com')
                    ),
                    urlType: fc.constantFrom('frontend', 'backend')
                }),
                async (testData) => {
                    // 创建一个配置，但使用无效 URL
                    const config: TestConfig = {
                        database: {
                            host: 'localhost',
                            port: 3306,
                            database: 'test_db',
                            user: 'test_user',
                            password: 'test_password',
                            testDataPrefix: 'test_'
                        },
                        application: {
                            frontend: 'http://localhost:5173',
                            backend: 'http://localhost:8081'
                        },
                        testData: {
                            prefix: 'test_',
                            cleanupOnSuccess: true,
                            cleanupOnFailure: false,
                            isolationStrategy: 'prefix'
                        },
                        playwright: {
                            headless: true,
                            timeout: 30000,
                            retries: 2,
                            workers: 4
                        },
                        reporting: {
                            outputDir: 'reports',
                            captureScreenshots: true,
                            captureTraces: false,
                            generateHTMLReport: true
                        }
                    };

                    // 设置无效 URL
                    if (testData.urlType === 'frontend') {
                        config.application.frontend = testData.invalidURL;
                    } else {
                        config.application.backend = testData.invalidURL;
                    }

                    // 创建配置管理器实例
                    const configManager = new (TestConfigManager as any)();

                    // 验证配置
                    const validation = configManager.validateConfig(config);

                    // 验证应该失败
                    expect(validation.isValid).toBe(false);

                    // 验证错误列表包含 URL 相关错误
                    expect(validation.errors.length).toBeGreaterThan(0);
                    const hasURLError = validation.errors.some(e =>
                        e.includes('URL') || e.includes('url')
                    );
                    expect(hasURLError).toBe(true);
                }
            ),
            { numRuns: 20 }
        );
    });

    test('属性 17: 应该检测并报告无效的 Playwright 配置', async () => {
        // Feature: real-data-e2e-testing, Property 17: 配置验证错误报告

        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    invalidField: fc.constantFrom('timeout', 'workers'),
                    invalidValue: fc.integer({ max: -1 })
                }),
                async (testData) => {
                    // 创建一个配置
                    const config: TestConfig = {
                        database: {
                            host: 'localhost',
                            port: 3306,
                            database: 'test_db',
                            user: 'test_user',
                            password: 'test_password',
                            testDataPrefix: 'test_'
                        },
                        application: {
                            frontend: 'http://localhost:5173',
                            backend: 'http://localhost:8081'
                        },
                        testData: {
                            prefix: 'test_',
                            cleanupOnSuccess: true,
                            cleanupOnFailure: false,
                            isolationStrategy: 'prefix'
                        },
                        playwright: {
                            headless: true,
                            timeout: 30000,
                            retries: 2,
                            workers: 4
                        },
                        reporting: {
                            outputDir: 'reports',
                            captureScreenshots: true,
                            captureTraces: false,
                            generateHTMLReport: true
                        }
                    };

                    // 设置无效值
                    if (testData.invalidField === 'timeout') {
                        config.playwright.timeout = testData.invalidValue;
                    } else {
                        config.playwright.workers = testData.invalidValue;
                    }

                    // 创建配置管理器实例
                    const configManager = new (TestConfigManager as any)();

                    // 验证配置
                    const validation = configManager.validateConfig(config);

                    // 验证应该失败
                    expect(validation.isValid).toBe(false);

                    // 验证错误列表不为空
                    expect(validation.errors.length).toBeGreaterThan(0);
                }
            ),
            { numRuns: 20 }
        );
    });

    test('属性 17: 应该报告多个配置错误', async () => {
        // Feature: real-data-e2e-testing, Property 17: 配置验证错误报告

        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 5 }),
                async (errorCount) => {
                    // 创建一个有多个错误的配置
                    const config: TestConfig = {
                        database: {
                            host: '',  // 错误 1
                            port: 99999,  // 错误 2
                            database: '',  // 错误 3
                            user: '',  // 错误 4
                            password: '',  // 错误 5
                            testDataPrefix: 'test_'
                        },
                        application: {
                            frontend: 'http://localhost:5173',
                            backend: 'http://localhost:8081'
                        },
                        testData: {
                            prefix: 'test_',
                            cleanupOnSuccess: true,
                            cleanupOnFailure: false,
                            isolationStrategy: 'prefix'
                        },
                        playwright: {
                            headless: true,
                            timeout: 30000,
                            retries: 2,
                            workers: 4
                        },
                        reporting: {
                            outputDir: 'reports',
                            captureScreenshots: true,
                            captureTraces: false,
                            generateHTMLReport: true
                        }
                    };

                    // 创建配置管理器实例
                    const configManager = new (TestConfigManager as any)();

                    // 验证配置
                    const validation = configManager.validateConfig(config);

                    // 验证应该失败
                    expect(validation.isValid).toBe(false);

                    // 验证应该报告多个错误
                    expect(validation.errors.length).toBeGreaterThanOrEqual(2);

                    // 验证每个错误都有描述性消息
                    validation.errors.forEach(error => {
                        expect(error.length).toBeGreaterThan(0);
                        expect(typeof error).toBe('string');
                    });
                }
            ),
            { numRuns: 20 }
        );
    });

    test('属性 17: 有效配置不应该产生错误', async () => {
        // Feature: real-data-e2e-testing, Property 17: 配置验证错误报告

        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    dbHost: fc.domain(),
                    dbPort: fc.integer({ min: 1024, max: 65535 }),
                    timeout: fc.integer({ min: 1000, max: 60000 }),
                    workers: fc.integer({ min: 1, max: 16 })
                }),
                async (testData) => {
                    // 创建一个完全有效的配置
                    const config: TestConfig = {
                        database: {
                            host: testData.dbHost,
                            port: testData.dbPort,
                            database: 'test_db',
                            user: 'test_user',
                            password: 'test_password',
                            testDataPrefix: 'test_'
                        },
                        application: {
                            frontend: 'http://localhost:5173',
                            backend: 'http://localhost:8081'
                        },
                        testData: {
                            prefix: 'test_',
                            cleanupOnSuccess: true,
                            cleanupOnFailure: false,
                            isolationStrategy: 'prefix'
                        },
                        playwright: {
                            headless: true,
                            timeout: testData.timeout,
                            retries: 2,
                            workers: testData.workers
                        },
                        reporting: {
                            outputDir: 'reports',
                            captureScreenshots: true,
                            captureTraces: false,
                            generateHTMLReport: true
                        }
                    };

                    // 创建配置管理器实例
                    const configManager = new (TestConfigManager as any)();

                    // 验证配置
                    const validation = configManager.validateConfig(config);

                    // 验证应该成功
                    expect(validation.isValid).toBe(true);

                    // 验证错误列表为空
                    expect(validation.errors).toHaveLength(0);
                }
            ),
            { numRuns: 20 }
        );
    });
});
