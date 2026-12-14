/**
 * @file shared/store/slices/authSlice.ts
 * @description 认证状态切片 - 管理用户认证、令牌刷新和会话
 * @lastModified 2026-04-04
 */
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface AuthState {
  isAuthenticated: boolean;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  } | null;
  token: string | null;
  refreshToken: string | null;
  tokenRefreshPromise?: Promise<string>;
  lastActivity: number;
  sessionTimeout: number; // in milliseconds
}

const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  token: null,
  refreshToken: null,
  lastActivity: Date.now(),
  sessionTimeout: 30 * 60 * 1000, // 30 minutes
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: AuthState['user'];
        token: string;
        refreshToken?: string;
      }>
    ) => {
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      if (action.payload.refreshToken) {
        state.refreshToken = action.payload.refreshToken;
      }
      state.lastActivity = Date.now();
    },
    updateToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
      state.lastActivity = Date.now();
    },
    updateActivity: (state) => {
      state.lastActivity = Date.now();
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.tokenRefreshPromise = undefined;
    },
    setSessionTimeout: (state, action: PayloadAction<number>) => {
      state.sessionTimeout = action.payload;
    },
  },
});

export const {
  setCredentials,
  updateToken,
  updateActivity,
  logout,
  setSessionTimeout,
} = authSlice.actions;

export default authSlice.reducer;
