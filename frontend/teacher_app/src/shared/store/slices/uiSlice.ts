/**
 * @file shared/store/slices/uiSlice.ts
 * @description UI状态切片 - 管理界面设置、主题和用户偏好
 * @lastModified 2026-04-04
 */
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface UserPreferences {
  language: string;
  timezone: string;
  dateFormat: string;
  notifications: {
    enabled: boolean;
    sound: boolean;
    desktop: boolean;
  };
  accessibility: {
    fontSize: 'small' | 'medium' | 'large';
    highContrast: boolean;
    reducedMotion: boolean;
  };
}

export interface LayoutConfiguration {
  sidebarWidth: number;
  headerHeight: number;
  panelPositions: Record<string, { x: number; y: number }>;
}

export interface UIState {
  // Layout configuration
  sidebarCollapsed: boolean;
  sidebarWidth: number;
  headerHeight: number;
  
  // Theme and appearance
  theme: 'light' | 'dark' | 'auto';
  darkMode: boolean;
  fontSize: 'small' | 'medium' | 'large';
  
  // User preferences
  preferences: UserPreferences;
  
  // Layout
  layout: LayoutConfiguration;
  
  // Performance settings
  performance: {
    animationsEnabled: boolean;
    virtualScrolling: boolean;
    lazyLoading: boolean;
    prefetchEnabled: boolean;
  };
}

const initialState: UIState = {
  sidebarCollapsed: false,
  sidebarWidth: 240,
  headerHeight: 64,
  theme: 'auto',
  darkMode: false,
  fontSize: 'medium',
  preferences: {
    language: 'zh-CN',
    timezone: 'Asia/Shanghai',
    dateFormat: 'YYYY-MM-DD',
    notifications: {
      enabled: true,
      sound: true,
      desktop: false,
    },
    accessibility: {
      fontSize: 'medium',
      highContrast: false,
      reducedMotion: false,
    },
  },
  layout: {
    sidebarWidth: 240,
    headerHeight: 64,
    panelPositions: {},
  },
  performance: {
    animationsEnabled: true,
    virtualScrolling: true,
    lazyLoading: true,
    prefetchEnabled: true,
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarWidth: (state, action: PayloadAction<number>) => {
      state.sidebarWidth = action.payload;
      state.layout.sidebarWidth = action.payload;
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark' | 'auto'>) => {
      state.theme = action.payload;
      // Auto-detect system preference if 'auto'
      if (action.payload === 'auto') {
        state.darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
      } else {
        state.darkMode = action.payload === 'dark';
      }
    },
    setDarkMode: (state, action: PayloadAction<boolean>) => {
      state.darkMode = action.payload;
      state.theme = action.payload ? 'dark' : 'light';
    },
    setFontSize: (state, action: PayloadAction<'small' | 'medium' | 'large'>) => {
      state.fontSize = action.payload;
      state.preferences.accessibility.fontSize = action.payload;
    },
    updatePreferences: (state, action: PayloadAction<Partial<UserPreferences>>) => {
      state.preferences = { ...state.preferences, ...action.payload };
    },
    updateLayout: (state, action: PayloadAction<Partial<LayoutConfiguration>>) => {
      state.layout = { ...state.layout, ...action.payload };
    },
    updatePerformanceSettings: (
      state,
      action: PayloadAction<Partial<UIState['performance']>>
    ) => {
      state.performance = { ...state.performance, ...action.payload };
    },
    setPanelPosition: (
      state,
      action: PayloadAction<{ panelId: string; position: { x: number; y: number } }>
    ) => {
      state.layout.panelPositions[action.payload.panelId] = action.payload.position;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarWidth,
  setTheme,
  setDarkMode,
  setFontSize,
  updatePreferences,
  updateLayout,
  updatePerformanceSettings,
  setPanelPosition,
} = uiSlice.actions;

export default uiSlice.reducer;
