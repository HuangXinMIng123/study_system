/**
 * @file shared/theme/ThemeProvider.tsx
 * @description 主题提供者组件 - 包装ConfigProvider并应用主题
 * @lastModified 2026-04-04
 */

import React, { useMemo } from 'react';
import { ConfigProvider, theme as antdTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useTheme } from './useTheme';

export interface ThemeProviderProps {
  children: React.ReactNode;
}

/**
 * 主题提供者组件
 * 
 * 自动应用当前主题配置到Ant Design组件
 * 支持浅色/深色/自动主题切换
 * 
 * 使用示例：
 * ```tsx
 * <ThemeProvider>
 *   <App />
 * </ThemeProvider>
 * ```
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const { themeConfig, isDark } = useTheme();

  // 使用Ant Design的算法来生成深色主题
  const algorithm = useMemo(() => {
    return isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm;
  }, [isDark]);

  // 合并主题配置和算法
  const finalThemeConfig = useMemo(() => {
    return {
      ...themeConfig,
      algorithm,
    };
  }, [themeConfig, algorithm]);

  return (
    <ConfigProvider locale={zhCN} theme={finalThemeConfig}>
      {children}
    </ConfigProvider>
  );
};
