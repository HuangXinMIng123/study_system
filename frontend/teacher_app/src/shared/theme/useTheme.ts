/**
 * @file shared/theme/useTheme.ts
 * @description 主题管理Hook - 提供主题切换和自动检测功能
 * @lastModified 2026-04-04
 */

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/shared/store/hooks';
import { setTheme, setDarkMode } from '@/shared/store/slices/uiSlice';
import { getThemeConfig } from './themeConfig';
import type { ThemeConfig } from './themeConfig';

export interface UseThemeReturn {
  theme: 'light' | 'dark' | 'auto';
  isDark: boolean;
  themeConfig: ThemeConfig;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
}

/**
 * 主题管理Hook
 * 
 * 功能：
 * - 获取当前主题配置
 * - 切换主题模式
 * - 自动检测系统主题偏好
 * - 响应系统主题变化
 * 
 * @returns 主题状态和控制方法
 */
export const useTheme = (): UseThemeReturn => {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.ui.theme);
  const isDark = useAppSelector((state) => state.ui.darkMode);

  // 监听系统主题变化（仅在auto模式下）
  useEffect(() => {
    if (theme !== 'auto') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = (e: MediaQueryListEvent) => {
      dispatch(setDarkMode(e.matches));
    };

    // 初始化时设置
    dispatch(setDarkMode(mediaQuery.matches));

    // 监听变化
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [theme, dispatch]);

  const handleSetTheme = (newTheme: 'light' | 'dark' | 'auto') => {
    dispatch(setTheme(newTheme));
  };

  const themeConfig = getThemeConfig(theme);

  return {
    theme,
    isDark,
    themeConfig,
    setTheme: handleSetTheme,
  };
};
