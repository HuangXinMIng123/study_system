/**
 * 测试辅助工具模块导出
 */

// 导出新的辅助类
export { AuthHelper } from './auth';
export { APIHelper } from './api';
export { DatabaseHelper } from './database';
export { ErrorHandler, RetryHandler } from './error-handler';
export { BugReporter } from './bug-reporter';
export { TestDataManager } from './test-data-manager';
export { TestConfigManager, configManager } from './config-manager';
export { DataConsistencyValidator } from './data-consistency-validator';
export { PlaywrightMCPWrapper } from './playwright-mcp-wrapper';

// 导出现有的辅助函数
export * from './test-helpers';

// 重新导出类型定义
export type { Credentials, UserInfo } from './auth';
export type { APIRequestOptions, APIResponseData } from './api';
export type { DBConfig, QueryResult } from './database';
export type { TestContext, SystemError, NetworkError, ErrorType, RetryOptions } from './error-handler';
export type { BugReport, BugType, Severity, Environment, TestReport, TestSummary, CoverageReport, ModuleCoverage } from './bug-reporter';
export type { UserData, CourseData, StudentData, HomeworkData, TestContext as DataTestContext } from './test-data-manager';
export type {
    DatabaseConfig,
    ApplicationURLs,
    TestDataConfig,
    PlaywrightConfig,
    ReportingConfig,
    TestConfig,
    ValidationResult as ConfigValidationResult
} from './config-manager';
export type {
    ValidationResult,
    FieldDifference,
    ListValidationResult,
    RecordDifference,
    AggregationValidationResult,
    Statistics,
    AggregationType,
    DataExtractor,
    FieldExtractor
} from './data-consistency-validator';
export type {
    ElementSelector,
    FormField,
    PageSnapshot,
    ScreenshotOptions,
    WaitOptions,
    ClickOptions,
    TypeOptions,
    DragOptions,
    SelectOptions
} from './playwright-mcp-wrapper';
