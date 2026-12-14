/**
 * @file shared/store/store.ts
 * @description 增强的Redux Toolkit状态管理配置 - 支持持久化和中间件
 * @lastModified 2026-04-04
 *
 * 功能特性：
 *   - Redux Toolkit 2.11.2 状态管理
 *   - Redux Persist 持久化中间件
 *   - 支持状态水合和恢复
 *   - 乐观更新和回滚机制
 */
import { configureStore } from '@reduxjs/toolkit';
import {
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import { rootReducer, persistStore } from './persistence';

// Configure enhanced store with persistence middleware
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore redux-persist actions
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        ignoredPaths: [],
      },
    }),
  devTools: process.env.NODE_ENV !== 'production',
});

// Create persistor for state persistence
export const persistor = persistStore(store);

// Export types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Export actions from slices for convenience
export { toggleSidebar, setDarkMode, setTheme } from './slices/uiSlice';
export { setCredentials, logout, updateActivity } from './slices/authSlice';
