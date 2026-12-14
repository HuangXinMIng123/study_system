/**
 * 教师端应用根组件：负责路由鉴权与业务模块按需加载
 */
import React, { Suspense, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import { MainLayout } from '@/shared/components';
import { lazyLoad } from '@/shared/utils/lazyLoad';
import { routePreloader, PreloadPriority } from '@/shared/utils/routePreloader';

// 使用增强的懒加载工具进行路由级别代码分割
// 关键路由（登录、仪表盘）使用预加载以改善用户体验
const Login = lazyLoad(() => import('@/features/auth/login'), { preload: true });
const Dashboard = lazyLoad(() => import('@/features/dashboard/dashboard'), { preload: true });

// 其他路由按需加载
const CourseList = lazyLoad(() => import('@/features/courses/courselist'));
const MessageCenter = lazyLoad(() => import('@/features/messages/messagecenter'));
const StudentManagement = lazyLoad(() => import('@/features/students/studentmanagement'));
const HomeworkManagement = lazyLoad(() => import('@/features/homework/homeworkmanagement'));

/**
 * 全局加载回退组件
 */
const GlobalFallback: React.FC = () => (
  <div className="flex h-screen w-full items-center justify-center">
    <Spin size="large" />
  </div>
);

/**
 * 私有路由组件 - 需要身份验证
 */
const PrivateRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const token = localStorage.getItem('teacher_token');
  const role = (localStorage.getItem('teacher_role') || '').toUpperCase();
  if (!token || role !== 'TEACHER') {
    localStorage.removeItem('teacher_token');
    localStorage.removeItem('token');
    return <Navigate to="/login" replace />;
  }
  return children;
};

/**
 * 路由组件映射表
 * 用于预加载管理
 */
const routeComponentMap = {
  '/dashboard': Dashboard,
  '/courses': CourseList,
  '/messages': MessageCenter,
  '/students': StudentManagement,
  '/homework': HomeworkManagement,
};

/**
 * 相关路由映射
 * 定义用户从当前路由可能访问的下一个路由
 */
const relatedRoutesMap: Record<string, string[]> = {
  '/dashboard': ['/courses', '/students', '/homework'],
  '/courses': ['/homework', '/students'],
  '/students': ['/courses', '/homework'],
};

/**
 * 路由预加载组件
 * 监听路由变化并预加载相关路由
 */
const RoutePreloader: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    // 预加载当前路由的相关路由
    const currentPath = location.pathname;
    routePreloader.preloadRelatedRoutes(
      currentPath,
      routeComponentMap,
      relatedRoutesMap
    );
  }, [location.pathname]);

  return null;
};

/**
 * 应用启动时预加载常用路由
 */
const preloadCommonRoutes = () => {
  // 延迟预加载仪表盘和课程列表
  setTimeout(() => {
    routePreloader.addToQueue(Dashboard, {
      priority: PreloadPriority.MEDIUM,
    });
    routePreloader.addToQueue(CourseList, {
      priority: PreloadPriority.MEDIUM,
    });
  }, 2000);
};

const App: React.FC = () => {
  // 应用启动时预加载常用路由
  useEffect(() => {
    preloadCommonRoutes();
  }, []);

  return (
    <HashRouter>
      <RoutePreloader />
      <Suspense fallback={<GlobalFallback />}>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <PrivateRoute>
                <MainLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="courses" element={<CourseList />} />
            <Route path="messages" element={<MessageCenter />} />
            <Route path="students" element={<StudentManagement />} />
            <Route path="homework" element={<HomeworkManagement />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
};

export default App;
