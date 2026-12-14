/**
 * 数据一致性验证器
 * 
 * 验证 UI 显示的数据与数据库记录的一致性
 * 需求覆盖: 12.1, 12.2, 12.3
 */

import { TestDataManager, DataType, DataFilters } from './test-data-manager';
import { PlaywrightMCPWrapper, ElementSelector } from './playwright-mcp-wrapper';

// ==================== 接口定义 ====================

export interface ValidationResult {
    isConsistent: boolean;
    differences: FieldDifference[];
    uiData: any;
    dbData: any;
}

export interface FieldDifference {
    field: string;
    uiValue: any;
    dbValue: any;
    message: string;
}

export interface ListValidationResult {
    isConsistent: boolean;
    totalItems: number;
    matchedItems: number;
    missingInUI: any[];
    missingInDB: any[];
    differences: RecordDifference[];
}

export interface RecordDifference {
    recordId: string;
    differences: FieldDifference[];
}

export interface AggregationValidationResult {
    isConsistent: boolean;
    uiValue: number;
    calculatedValue: number;
    difference: number;
    percentageDifference: number;
}

export interface Statistics {
    [key: string]: number;
}

export type AggregationType = 'count' | 'sum' | 'average' | 'min' | 'max';

export interface DataExtractor {
    selector: string;
    fields: FieldExtractor[];
}

export interface FieldExtractor {
    name: string;
    selector: string;
    transform?: (value: string) => any;
}

// ==================== 数据一致性验证器类 ====================

export class DataConsistencyValidator {
    private testDataManager: TestDataManager;
    private playwright: PlaywrightMCPWrapper;

    constructor(testDataManager: TestDataManager, playwright: PlaywrightMCPWrapper) {
        this.testDataManager = testDataManager;
        this.playwright = playwright;
    }

    // ==================== 单记录验证 ====================

    /**
     * 验证单个记录的一致性
     * 需求：12.1, 12.2, 12.3
     * @param uiData UI 数据
     * @param dataType 数据类型
     * @param recordId 记录 ID
     * @returns 验证结果
     */
    async validateRecord(
        uiData: any,
        dataType: DataType,
        recordId: string | number
    ): Promise<ValidationResult> {
        try {
            // 从数据库查询对应记录
            const table = this.getTableName(dataType);
            const dbData = await this.testDataManager.selectById(table, recordId);

            if (!dbData) {
                return {
                    isConsistent: false,
                    differences: [{
                        field: 'record',
                        uiValue: uiData,
                        dbValue: null,
                        message: `数据库中未找到 ID 为 ${recordId} 的记录`
                    }],
                    uiData,
                    dbData: null
                };
            }

            // 逐字段比较
            const differences = this.compareFields(uiData, dbData, dataType);

            return {
                isConsistent: differences.length === 0,
                differences,
                uiData,
                dbData
            };
        } catch (error) {
            throw new Error(
                `验证记录一致性失败: ${error}\n` +
                `数据类型: ${dataType}, 记录 ID: ${recordId}`
            );
        }
    }

    // ==================== 列表验证 ====================

    /**
     * 验证列表数据的一致性
     * 需求：12.1, 12.2, 12.3
     * @param uiItems UI 项目列表
     * @param dataType 数据类型
     * @param filters 过滤条件
     * @returns 列表验证结果
     */
    async validateList(
        uiItems: any[],
        dataType: DataType,
        filters?: DataFilters
    ): Promise<ListValidationResult> {
        try {
            // 从数据库查询对应记录
            const dbItems = await this.testDataManager.getTestData(dataType, filters);

            // 创建 ID 映射
            const uiItemsMap = new Map(uiItems.map(item => [this.getItemId(item), item]));
            const dbItemsMap = new Map(dbItems.map(item => [this.getItemId(item), item]));

            // 找出缺失的项目
            const missingInUI = dbItems.filter(item => !uiItemsMap.has(this.getItemId(item)));
            const missingInDB = uiItems.filter(item => !dbItemsMap.has(this.getItemId(item)));

            // 比较共同的项目
            const differences: RecordDifference[] = [];
            let matchedItems = 0;

            for (const [id, uiItem] of uiItemsMap) {
                const dbItem = dbItemsMap.get(id);
                if (dbItem) {
                    const fieldDifferences = this.compareFields(uiItem, dbItem, dataType);
                    if (fieldDifferences.length > 0) {
                        differences.push({
                            recordId: String(id),
                            differences: fieldDifferences
                        });
                    } else {
                        matchedItems++;
                    }
                }
            }

            return {
                isConsistent: missingInUI.length === 0 && missingInDB.length === 0 && differences.length === 0,
                totalItems: dbItems.length,
                matchedItems,
                missingInUI,
                missingInDB,
                differences
            };
        } catch (error) {
            throw new Error(
                `验证列表一致性失败: ${error}\n` +
                `数据类型: ${dataType}`
            );
        }
    }

    // ==================== 聚合验证 ====================

    /**
     * 验证聚合统计的一致性
     * 需求：12.1, 12.2, 12.3
     * @param uiStats UI 统计数据
     * @param dataType 数据类型
     * @param aggregationType 聚合类型
     * @param field 聚合字段（用于 sum, average, min, max）
     * @param filters 过滤条件
     * @returns 聚合验证结果
     */
    async validateAggregation(
        uiStats: Statistics,
        dataType: DataType,
        aggregationType: AggregationType,
        field?: string,
        filters?: DataFilters
    ): Promise<AggregationValidationResult> {
        try {
            // 从数据库查询数据
            const dbItems = await this.testDataManager.getTestData(dataType, filters);

            // 计算聚合值
            let calculatedValue: number;

            switch (aggregationType) {
                case 'count':
                    calculatedValue = dbItems.length;
                    break;

                case 'sum':
                    if (!field) {
                        throw new Error('sum 聚合需要指定字段');
                    }
                    calculatedValue = dbItems.reduce((sum, item) => sum + (Number(item[field]) || 0), 0);
                    break;

                case 'average':
                    if (!field) {
                        throw new Error('average 聚合需要指定字段');
                    }
                    const sum = dbItems.reduce((sum, item) => sum + (Number(item[field]) || 0), 0);
                    calculatedValue = dbItems.length > 0 ? sum / dbItems.length : 0;
                    break;

                case 'min':
                    if (!field) {
                        throw new Error('min 聚合需要指定字段');
                    }
                    calculatedValue = dbItems.length > 0
                        ? Math.min(...dbItems.map(item => Number(item[field]) || 0))
                        : 0;
                    break;

                case 'max':
                    if (!field) {
                        throw new Error('max 聚合需要指定字段');
                    }
                    calculatedValue = dbItems.length > 0
                        ? Math.max(...dbItems.map(item => Number(item[field]) || 0))
                        : 0;
                    break;

                default:
                    throw new Error(`不支持的聚合类型: ${aggregationType}`);
            }

            // 获取 UI 值（假设统计数据的键与聚合类型相关）
            const uiValue = this.extractUIStatValue(uiStats, aggregationType, field);

            // 计算差异
            const difference = Math.abs(uiValue - calculatedValue);
            const percentageDifference = calculatedValue !== 0
                ? (difference / calculatedValue) * 100
                : (difference === 0 ? 0 : 100);

            // 允许小的浮点数误差（0.01%）
            const isConsistent = percentageDifference < 0.01;

            return {
                isConsistent,
                uiValue,
                calculatedValue,
                difference,
                percentageDifference
            };
        } catch (error) {
            throw new Error(
                `验证聚合一致性失败: ${error}\n` +
                `数据类型: ${dataType}, 聚合类型: ${aggregationType}`
            );
        }
    }

    // ==================== UI 数据提取 ====================

    /**
     * 提取 UI 数据
     * 需求：12.1
     * @param playwright Playwright MCP 包装器
     * @param extractor 数据提取器
     * @returns 提取的数据
     */
    async extractUIData(
        playwright: PlaywrightMCPWrapper,
        extractor: DataExtractor
    ): Promise<any> {
        try {
            const data: any = {};

            for (const fieldExtractor of extractor.fields) {
                const selector: ElementSelector = {
                    ref: fieldExtractor.selector,
                    element: fieldExtractor.name
                };

                // 提取文本
                const text = await playwright.getText(selector);

                // 应用转换函数（如果有）
                const value = fieldExtractor.transform
                    ? fieldExtractor.transform(text)
                    : text;

                data[fieldExtractor.name] = value;
            }

            return data;
        } catch (error) {
            throw new Error(
                `提取 UI 数据失败: ${error}\n` +
                `选择器: ${extractor.selector}`
            );
        }
    }

    // ==================== 辅助方法 ====================

    /**
     * 比较字段
     * @param uiData UI 数据
     * @param dbData 数据库数据
     * @param dataType 数据类型
     * @returns 字段差异列表
     */
    private compareFields(uiData: any, dbData: any, dataType: DataType): FieldDifference[] {
        const differences: FieldDifference[] = [];

        // 获取需要比较的字段
        const fieldsToCompare = this.getFieldsToCompare(dataType);

        for (const field of fieldsToCompare) {
            const uiValue = uiData[field];
            const dbValue = dbData[field];

            // 标准化值进行比较
            const normalizedUIValue = this.normalizeValue(uiValue, field);
            const normalizedDBValue = this.normalizeValue(dbValue, field);

            if (!this.areValuesEqual(normalizedUIValue, normalizedDBValue, field)) {
                differences.push({
                    field,
                    uiValue: normalizedUIValue,
                    dbValue: normalizedDBValue,
                    message: `字段 "${field}" 不一致: UI="${normalizedUIValue}", DB="${normalizedDBValue}"`
                });
            }
        }

        return differences;
    }

    /**
     * 获取需要比较的字段
     * @param dataType 数据类型
     * @returns 字段列表
     */
    private getFieldsToCompare(dataType: DataType): string[] {
        const fieldMap: Record<DataType, string[]> = {
            'user': ['username', 'real_name', 'role', 'email', 'phone', 'status'],
            'course': ['name', 'course_code', 'semester', 'course_type', 'credit', 'total_hours', 'status'],
            'student': ['student_id', 'name', 'email', 'phone', 'class_name', 'major', 'grade'],
            'homework': ['title', 'description', 'deadline', 'total_score', 'status'],
            'attendance': ['date', 'status', 'check_in_time', 'notes'],
            'grade': ['grade_type', 'score', 'max_score', 'weight', 'notes'],
            'message': ['title', 'content', 'type', 'status', 'sent_at', 'read_at']
        };

        return fieldMap[dataType] || [];
    }

    /**
     * 标准化值
     * @param value 原始值
     * @param field 字段名
     * @returns 标准化后的值
     */
    private normalizeValue(value: any, field: string): any {
        if (value === null || value === undefined) {
            return null;
        }

        // 字符串标准化
        if (typeof value === 'string') {
            // 去除首尾空格
            value = value.trim();

            // 日期字段标准化
            if (field.includes('date') || field.includes('time') || field === 'deadline') {
                // 尝试解析为日期
                const date = new Date(value);
                if (!isNaN(date.getTime())) {
                    // 返回 ISO 日期字符串（只保留日期部分）
                    return date.toISOString().split('T')[0];
                }
            }
        }

        // 数字标准化
        if (typeof value === 'number') {
            // 保留两位小数
            return Math.round(value * 100) / 100;
        }

        // 布尔值标准化
        if (typeof value === 'boolean') {
            return value;
        }

        // 日期对象标准化
        if (value instanceof Date) {
            return value.toISOString().split('T')[0];
        }

        return value;
    }

    /**
     * 比较两个值是否相等
     * @param value1 值1
     * @param value2 值2
     * @param field 字段名
     * @returns 是否相等
     */
    private areValuesEqual(value1: any, value2: any, field: string): boolean {
        // 处理 null 和 undefined
        if (value1 === null && value2 === null) {
            return true;
        }
        if (value1 === null || value2 === null) {
            return false;
        }

        // 数字比较（允许小的浮点数误差）
        if (typeof value1 === 'number' && typeof value2 === 'number') {
            return Math.abs(value1 - value2) < 0.01;
        }

        // 字符串比较（不区分大小写）
        if (typeof value1 === 'string' && typeof value2 === 'string') {
            return value1.toLowerCase() === value2.toLowerCase();
        }

        // 其他类型直接比较
        return value1 === value2;
    }

    /**
     * 获取项目 ID
     * @param item 项目
     * @returns ID
     */
    private getItemId(item: any): string | number {
        return item.id || item.student_id || item.course_id || item.username || '';
    }

    /**
     * 从统计数据中提取 UI 值
     * @param uiStats UI 统计数据
     * @param aggregationType 聚合类型
     * @param field 字段名
     * @returns UI 值
     */
    private extractUIStatValue(uiStats: Statistics, aggregationType: AggregationType, field?: string): number {
        // 尝试多种可能的键名
        const possibleKeys = [
            aggregationType,
            `${aggregationType}_${field}`,
            field,
            `total_${field}`,
            `${field}_${aggregationType}`
        ];

        for (const key of possibleKeys) {
            if (key && uiStats[key] !== undefined) {
                return Number(uiStats[key]);
            }
        }

        // 如果没有找到，返回第一个数值
        const firstValue = Object.values(uiStats)[0];
        return Number(firstValue) || 0;
    }

    /**
     * 获取表名
     * @param dataType 数据类型
     * @returns 表名
     */
    private getTableName(dataType: DataType): string {
        const tableMap: Record<DataType, string> = {
            'user': 'user',
            'course': 'course',
            'student': 'student',
            'homework': 'homework',
            'attendance': 'attendance',
            'grade': 'grade',
            'message': 'message'
        };
        return tableMap[dataType];
    }

    // ==================== 报告生成 ====================

    /**
     * 生成验证报告
     * @param result 验证结果
     * @returns 报告字符串
     */
    generateValidationReport(result: ValidationResult): string {
        if (result.isConsistent) {
            return '✓ 数据一致性验证通过';
        }

        let report = '✗ 数据一致性验证失败\n\n';
        report += '差异详情:\n';

        for (const diff of result.differences) {
            report += `  - ${diff.message}\n`;
        }

        report += '\nUI 数据:\n';
        report += JSON.stringify(result.uiData, null, 2);

        report += '\n\n数据库数据:\n';
        report += JSON.stringify(result.dbData, null, 2);

        return report;
    }

    /**
     * 生成列表验证报告
     * @param result 列表验证结果
     * @returns 报告字符串
     */
    generateListValidationReport(result: ListValidationResult): string {
        if (result.isConsistent) {
            return `✓ 列表一致性验证通过 (共 ${result.totalItems} 项)`;
        }

        let report = '✗ 列表一致性验证失败\n\n';
        report += `总项目数: ${result.totalItems}\n`;
        report += `匹配项目数: ${result.matchedItems}\n`;
        report += `UI 中缺失: ${result.missingInUI.length}\n`;
        report += `数据库中缺失: ${result.missingInDB.length}\n`;
        report += `有差异的项目: ${result.differences.length}\n\n`;

        if (result.missingInUI.length > 0) {
            report += 'UI 中缺失的项目:\n';
            for (const item of result.missingInUI) {
                report += `  - ID: ${this.getItemId(item)}\n`;
            }
            report += '\n';
        }

        if (result.missingInDB.length > 0) {
            report += '数据库中缺失的项目:\n';
            for (const item of result.missingInDB) {
                report += `  - ID: ${this.getItemId(item)}\n`;
            }
            report += '\n';
        }

        if (result.differences.length > 0) {
            report += '有差异的项目:\n';
            for (const diff of result.differences) {
                report += `  记录 ID: ${diff.recordId}\n`;
                for (const fieldDiff of diff.differences) {
                    report += `    - ${fieldDiff.message}\n`;
                }
            }
        }

        return report;
    }

    /**
     * 生成聚合验证报告
     * @param result 聚合验证结果
     * @returns 报告字符串
     */
    generateAggregationValidationReport(result: AggregationValidationResult): string {
        if (result.isConsistent) {
            return `✓ 聚合一致性验证通过 (值: ${result.calculatedValue})`;
        }

        let report = '✗ 聚合一致性验证失败\n\n';
        report += `UI 值: ${result.uiValue}\n`;
        report += `计算值: ${result.calculatedValue}\n`;
        report += `差异: ${result.difference}\n`;
        report += `百分比差异: ${result.percentageDifference.toFixed(2)}%\n`;

        return report;
    }
}
