/**
 * 测试数据和常量
 */

export const TEST_USERS = {
    admin: {
        username: 'admin',
        password: 'admin123',
        email: 'admin@example.com',
        name: '系统管理员',
        role: 'admin'
    },
    teacher: {
        username: 'teacher1',
        password: 'password123',
        email: 'teacher1@example.com',
        name: '张老师',
        role: 'teacher'
    },
    teacher2: {
        username: 'teacher2',
        password: 'password123',
        email: 'teacher2@example.com',
        name: '李老师',
        role: 'teacher'
    },
    student: {
        username: 'student1',
        password: 'password123',
        email: 'student1@example.com',
        name: '王同学',
        role: 'student'
    }
};

export const TEST_URLS = {
    teacher: {
        base: 'http://localhost:5173',
        login: 'http://localhost:5173/login',
        dashboard: 'http://localhost:5173/dashboard',
        courses: 'http://localhost:5173/courses',
        students: 'http://localhost:5173/students',
        analytics: 'http://localhost:5173/analytics',
        quickCourse: 'http://localhost:5173/quick-course',
        homework: 'http://localhost:5173/homework',
        messages: 'http://localhost:5173/messages',
        settings: 'http://localhost:5173/settings'
    },
    student: {
        base: 'http://localhost:5174',
        login: 'http://localhost:5174/login',
        home: 'http://localhost:5174/home',
        courses: 'http://localhost:5174/courses',
        homework: 'http://localhost:5174/homework',
        checkin: 'http://localhost:5174/checkin',
        quiz: 'http://localhost:5174/quiz',
        profile: 'http://localhost:5174/profile'
    }
};

export const TIMEOUTS = {
    short: 5000,
    medium: 10000,
    long: 30000,
    navigation: 30000,
    api: 15000,
    upload: 60000
};

export const SELECTORS = {
    // 登录页面
    loginForm: 'form[data-testid="login-form"], form',
    usernameInput: '[data-testid="username-input"], input[name="username"], input[type="text"]',
    passwordInput: '[data-testid="password-input"], input[name="password"], input[type="password"]',
    loginButton: '[data-testid="login-button"], button[type="submit"]',

    // 导航
    navBar: 'nav, [role="navigation"]',
    menuButton: 'button[aria-label*="menu"], button[aria-label*="菜单"]',
    userMenu: '[data-testid="user-menu"]',
    logoutButton: '[data-testid="logout-button"]',

    // 错误消息
    errorMessage: '[data-testid="error-message"], [role="alert"], .error-message, .alert-error',
    successMessage: '[data-testid="success-message"], [role="status"], .success-message, .alert-success',

    // 加载状态
    loadingSpinner: '[data-testid="loading"], [role="progressbar"], .loading, .spinner',

    // 仪表板
    dashboard: {
        statsCards: '[data-testid="stats-card"]',
        quickActions: '[data-testid="quick-action"]',
        recentActivity: '[data-testid="recent-activity"]'
    },

    // 课程管理
    courses: {
        courseList: '[data-testid="course-list"]',
        courseItem: '[data-testid="course-item"]',
        createButton: '[data-testid="create-course-button"]',
        editButton: '[data-testid="edit-course-button"]',
        deleteButton: '[data-testid="delete-course-button"]',
        courseTitle: '[data-testid="course-title"]',
        courseDescription: '[data-testid="course-description"]'
    },

    // 学生管理
    students: {
        studentList: '[data-testid="student-list"]',
        studentItem: '[data-testid="student-item"]',
        addButton: '[data-testid="add-student-button"]',
        importButton: '[data-testid="import-students-button"]',
        editButton: '[data-testid="edit-student-button"]',
        deleteButton: '[data-testid="delete-student-button"]'
    },

    // 作业管理
    homework: {
        homeworkList: '[data-testid="homework-list"]',
        homeworkItem: '[data-testid="homework-item"]',
        createButton: '[data-testid="create-homework-button"]',
        viewSubmissions: '[data-testid="view-submissions-button"]',
        gradeButton: '[data-testid="grade-button"]'
    },

    // 消息中心
    messages: {
        messageList: '[data-testid="message-list"]',
        messageItem: '[data-testid="message-item"]',
        unreadBadge: '[data-testid="unread-badge"]',
        markReadButton: '[data-testid="mark-read-button"]'
    },

    // 快速建课
    quickCourse: {
        uploadArea: '[data-testid="upload-area"]',
        fileInput: '[data-testid="file-input"]',
        uploadButton: '[data-testid="upload-button"]',
        progressBar: '[data-testid="progress-bar"]',
        parseStatus: '[data-testid="parse-status"]'
    }
};

export const API_ENDPOINTS = {
    auth: {
        login: '/api/auth/login',
        logout: '/api/auth/logout',
        refresh: '/api/auth/refresh',
        profile: '/api/auth/profile'
    },
    courses: {
        list: '/api/courses',
        create: '/api/courses',
        update: (id: string) => `/api/courses/${id}`,
        delete: (id: string) => `/api/courses/${id}`,
        details: (id: string) => `/api/courses/${id}`
    },
    students: {
        list: '/api/students',
        create: '/api/students',
        update: (id: string) => `/api/students/${id}`,
        delete: (id: string) => `/api/students/${id}`,
        import: '/api/students/import'
    },
    homework: {
        list: '/api/homework',
        create: '/api/homework',
        update: (id: string) => `/api/homework/${id}`,
        delete: (id: string) => `/api/homework/${id}`,
        submissions: (id: string) => `/api/homework/${id}/submissions`,
        grade: (id: string) => `/api/homework/${id}/grade`
    },
    messages: {
        list: '/api/messages',
        markRead: (id: string) => `/api/messages/${id}/read`,
        unreadCount: '/api/messages/unread-count'
    },
    analytics: {
        dashboard: '/api/analytics/dashboard',
        performance: '/api/analytics/performance',
        weakPoints: '/api/analytics/weak-points'
    },
    upload: {
        ppt: '/api/upload/ppt',
        status: (id: string) => `/api/upload/status/${id}`
    }
};

export const TEST_FILES = {
    validPPT: 'test-files/valid-presentation.pptx',
    invalidFile: 'test-files/invalid-file.txt',
    largePPT: 'test-files/large-presentation.pptx',
    corruptedPPT: 'test-files/corrupted-presentation.pptx'
};

export const VIEWPORT_SIZES = {
    desktop: { width: 1920, height: 1080 },
    laptop: { width: 1366, height: 768 },
    tablet: { width: 768, height: 1024 },
    mobile: { width: 375, height: 667 },
    mobileLarge: { width: 414, height: 896 }
};

export const BROWSER_CONFIGS = {
    chromium: {
        name: 'chromium',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    },
    firefox: {
        name: 'firefox',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:91.0) Gecko/20100101 Firefox/91.0'
    },
    webkit: {
        name: 'webkit',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15'
    }
};

export const DATABASE_CONFIG = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'test_user',
    password: process.env.DB_PASSWORD || 'test_password',
    database: process.env.DB_NAME || 'teacher_system_test'
};
