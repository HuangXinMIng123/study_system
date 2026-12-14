/**
 * 表单验证工具函数
 */

export interface ValidationRule {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: RegExp;
    custom?: (value: any) => boolean;
    message: string;
}

export interface ValidationResult {
    isValid: boolean;
    errors: Record<string, string>;
}

/**
 * 验证单个字段
 */
export function validateField(value: any, rules: ValidationRule[]): string | null {
    for (const rule of rules) {
        // 必填验证
        if (rule.required && (!value || value.toString().trim() === '')) {
            return rule.message;
        }

        // 如果值为空且不是必填，跳过其他验证
        if (!value || value.toString().trim() === '') {
            continue;
        }

        // 最小长度验证
        if (rule.minLength && value.toString().length < rule.minLength) {
            return rule.message;
        }

        // 最大长度验证
        if (rule.maxLength && value.toString().length > rule.maxLength) {
            return rule.message;
        }

        // 最小值验证
        if (rule.min !== undefined && Number(value) < rule.min) {
            return rule.message;
        }

        // 最大值验证
        if (rule.max !== undefined && Number(value) > rule.max) {
            return rule.message;
        }

        // 正则表达式验证
        if (rule.pattern && !rule.pattern.test(value.toString())) {
            return rule.message;
        }

        // 自定义验证
        if (rule.custom && !rule.custom(value)) {
            return rule.message;
        }
    }

    return null;
}

/**
 * 验证整个表单
 */
export function validateForm(
    data: Record<string, any>,
    rules: Record<string, ValidationRule[]>
): ValidationResult {
    const errors: Record<string, string> = {};

    for (const [field, fieldRules] of Object.entries(rules)) {
        const error = validateField(data[field], fieldRules);
        if (error) {
            errors[field] = error;
        }
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    };
}

/**
 * 课程表单验证规则
 */
export const courseValidationRules: Record<string, ValidationRule[]> = {
    name: [
        { required: true, message: '请输入课程名称' },
        { minLength: 2, message: '课程名称至少2个字符' },
        { maxLength: 200, message: '课程名称不能超过200个字符' },
    ],
    semester: [
        { required: true, message: '请输入学期' },
        { pattern: /^\d{4}(春季|秋季|夏季|冬季)$/, message: '学期格式不正确，如：2024春季' },
    ],
    hours: [
        { required: true, message: '请输入总学时' },
        { min: 16, message: '总学时不能少于16学时' },
        { max: 128, message: '总学时不能超过128学时' },
    ],
    credit: [
        { min: 0.5, message: '学分不能少于0.5' },
        { max: 10, message: '学分不能超过10' },
    ],
    description: [
        { maxLength: 1000, message: '课程描述不能超过1000个字符' },
    ],
};

/**
 * 文件上传验证
 */
export const SUPPORTED_FILE_FORMATS = [
    'ppt',
    'pptx',
    'doc',
    'docx',
    'pdf',
    'mp4',
    'mp3',
];

export const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

export function validateFile(file: File): string | null {
    // 检查文件格式
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !SUPPORTED_FILE_FORMATS.includes(extension)) {
        return `不支持的文件格式。支持的格式：${SUPPORTED_FILE_FORMATS.join(', ')}`;
    }

    // 检查文件大小
    if (file.size > MAX_FILE_SIZE) {
        return `文件大小超过500MB限制`;
    }

    return null;
}

/**
 * 批量文件验证
 */
export function validateFiles(files: File[]): { valid: File[]; errors: string[] } {
    const valid: File[] = [];
    const errors: string[] = [];

    if (files.length > 50) {
        errors.push('单次最多上传50个文件');
        return { valid, errors };
    }

    files.forEach((file, index) => {
        const error = validateFile(file);
        if (error) {
            errors.push(`文件 ${index + 1} (${file.name}): ${error}`);
        } else {
            valid.push(file);
        }
    });

    return { valid, errors };
}
