/**
 * @file shared/components/errormessage.tsx
 * @description 用途：全局错误提示组件
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
/**
 * 错误消息组件
 */

import React from 'react';

interface ErrorMessageProps {
    message: string;
    onClose?: () => void;
    type?: 'error' | 'warning' | 'info';
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({
    message,
    onClose,
    type = 'error',
}) => {
    const colors = {
        error: {
            bg: '#fee2e2',
            border: '#ef4444',
            text: '#991b1b',
            icon: '❌',
        },
        warning: {
            bg: '#fef3c7',
            border: '#f59e0b',
            text: '#92400e',
            icon: '⚠️',
        },
        info: {
            bg: '#dbeafe',
            border: '#3b82f6',
            text: '#1e40af',
            icon: 'ℹ️',
        },
    };

    const style = colors[type];

    return (
        <div
            style={{
                padding: '16px',
                background: style.bg,
                border: `2px solid ${style.border}`,
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '20px' }}>{style.icon}</span>
                <span style={{ color: style.text, fontSize: '14px', fontWeight: '500' }}>
                    {message}
                </span>
            </div>
            {onClose && (
                <button
                    onClick={onClose}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: style.text,
                        cursor: 'pointer',
                        fontSize: '20px',
                        padding: '0 8px',
                    }}
                >
                    ×
                </button>
            )}
        </div>
    );
};

export default ErrorMessage;
