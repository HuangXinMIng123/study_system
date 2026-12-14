/**
 * @file shared/components/loadingspinner.tsx
 * @description 用途：全局加载中动画组件
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
/**
 * 加载状态指示器组件
 */

import React from 'react';

interface LoadingSpinnerProps {
    size?: 'small' | 'medium' | 'large';
    text?: string;
    fullScreen?: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
    size = 'medium',
    text,
    fullScreen = false,
}) => {
    const sizeMap = {
        small: 24,
        medium: 40,
        large: 60,
    };

    const spinnerSize = sizeMap[size];

    const spinner = (
        <div style={{ textAlign: 'center' }}>
            <div
                style={{
                    width: `${spinnerSize}px`,
                    height: `${spinnerSize}px`,
                    border: '4px solid #f3f4f6',
                    borderTop: '4px solid #667eea',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    margin: '0 auto',
                }}
            />
            {text && (
                <p
                    style={{
                        marginTop: '16px',
                        fontSize: '14px',
                        color: '#6b7280',
                    }}
                >
                    {text}
                </p>
            )}
            <style>
                {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
            </style>
        </div>
    );

    if (fullScreen) {
        return (
            <div
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(255, 255, 255, 0.9)',
                    zIndex: 9999,
                }}
            >
                {spinner}
            </div>
        );
    }

    return spinner;
};

export default LoadingSpinner;
