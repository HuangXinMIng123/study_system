/**
 * @file shared/store/persistence.ts
 * @description Redux持久化配置 - 管理状态的本地存储和水合
 * @lastModified 2026-04-04
 */
import { persistReducer, persistStore } from 'redux-persist';
import storage from 'redux-persist/lib/storage'; // defaults to localStorage
import { combineReducers } from '@reduxjs/toolkit';
import uiReducer from './slices/uiSlice';
import authReducer from './slices/authSlice';

// UI persistence configuration - persist all UI state
const uiPersistConfig = {
  key: 'ui',
  storage,
  whitelist: [
    'sidebarCollapsed',
    'sidebarWidth',
    'theme',
    'darkMode',
    'fontSize',
    'preferences',
    'layout',
    'performance',
  ],
};

// Auth persistence configuration - persist tokens and user info
const authPersistConfig = {
  key: 'auth',
  storage,
  whitelist: ['user', 'token', 'refreshToken', 'sessionTimeout'],
  // Don't persist tokenRefreshPromise or lastActivity
  blacklist: ['tokenRefreshPromise', 'lastActivity'],
};

// Create persisted reducers
const persistedUiReducer = persistReducer(uiPersistConfig, uiReducer);
const persistedAuthReducer = persistReducer(authPersistConfig, authReducer);

// Combine all reducers
export const rootReducer = combineReducers({
  ui: persistedUiReducer,
  auth: persistedAuthReducer,
});

// Export persistor creator
export { persistStore };
