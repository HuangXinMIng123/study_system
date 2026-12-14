/**
 * 错误处理工具
 */

export interface ApiError {
    code: string;
    message: string;
    details?: any;
}

/**
 * 解析API错误响应
 */
export async function parseApiError(response: Response): Promise<ApiError> {
    try {
        const data = await response.json();
        return {
            code: data.code || 'UNKNOWN_ERROR',
            message: data.message || '操作失败，请稍后重试',
            details: data.details,
        };
    } catch {
        return {
            code: 'PARSE_ERROR',
            message: '服务器响应格式错误',
        };
    }
}

/**
 * 获取用户友好的错误消息
 */
export function getUserFriendlyErrorMessage(error: any): string {
    // 网络错误
    if (error instanceof TypeError && error.message.includes('fetch')) {
        return '网络连接失败，请检查网络后重试';
    }

    // API错误
    if (error.code) {
        const errorMessages: Record<string, string> = {
            UNSUPPORTED_FORMAT: '文件格式不支持，请上传PPT、Word、PDF、MP4或MP3格式的文件',
            FILE_TOO_LARGE: '文件大小超过500MB限制，请压缩后重试',
            NETWORK_ERROR: '网络连接中断，请检查网络后重试',
            STORAGE_FULL: '存储空间不足，请联系管理员',
            VALIDATION_ERROR: '输入信息有误，请检查后重试',
            UNAUTHORIZED: '登录已过期，请重新登录',
            FORBIDDEN: '没有权限执行此操作',
            NOT_FOUND: '请求的资源不存在',
            TIMEOUT: '请求超时，请稍后重试',
            SERVER_ERROR: '服务器错误，请稍后重试',
        };

        return errorMessages[error.code] || error.message || '操作失败，请稍后重试';
    }

    // 默认错误消息
    return error.message || '操作失败，请稍后重试';
}

/**
 * 错误日志记录
 */
export function logError(error: any, context?: string) {
    const timestamp = new Date().toISOString();
    const errorLog = {
        timestamp,
        context,
        error: {
            message: error.message,
            code: error.code,
            stack: error.stack,
            details: error.details,
        },
    };

    console.error('[Error Log]', errorLog);

    // 在生产环境中，可以将错误发送到日志服务
    if (import.meta.env.PROD) {
        // TODO: 发送到日志服务
    }
}

/**
 * 处理API调用错误
 */
export async function handleApiError(
    error: any,
    context?: string
): Promise<string> {
    logError(error, context);
    return getUserFriendlyErrorMessage(error);
}
