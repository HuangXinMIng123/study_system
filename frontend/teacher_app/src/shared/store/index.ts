/**
 * @file shared/store/index.ts
 * @description Store模块导出 - 统一导出状态管理相关功能
 * @lastModified 2026-04-04
 */

// Export store and persistor
export { store, persistor } from './store';
export type { RootState, AppDispatch } from './store';

// Export hooks
export { useAppDispatch, useAppSelector } from './hooks';

// Export slice actions
export * from './slices/uiSlice';
export * from './slices/authSlice';

// Export slice types
export type { UIState, UserPreferences, LayoutConfiguration } from './slices/uiSlice';
export type { AuthState } from './slices/authSlice';
