/**
 * @file lazyLoad.tsx
 * @description 用途：提供增强的懒加载工具，支持预加载和错误处理
 * @lastModified 2026-04-04
 *
 * 注意事项：
 *   - 用于优化代码分割和懒加载策略
 *   - 支持组件预加载以改善用户体验
 */
import React, { ComponentType, lazy, LazyExoticComponent } from 'react';
import { Spin } from 'antd';

/**
 * 懒加载配置选项
 */
interface LazyLoadOptions {
  /** 加载时的回退组件 */
  fallback?: React.ReactNode;
  /** 是否启用预加载 */
  preload?: boolean;
  /** 预加载延迟（毫秒） */
  preloadDelay?: number;
}

/**
 * 增强的懒加载组件类型
 */
export interface EnhancedLazyComponent<T extends ComponentType<any>>
  extends LazyExoticComponent<T> {
  /** 预加载组件 */
  preload: () => Promise<{ default: T }>;
}

/**
 * 默认加载回退组件
 */
const DefaultFallback: React.FC = () => (
  <div className="flex h-full w-full items-center justify-center">
    <Spin size="large" />
  </div>
);

/**
 * 创建增强的懒加载组件
 * 
 * @param importFunc - 动态导入函数
 * @param options - 懒加载配置选项
 * @returns 增强的懒加载组件
 * 
 * @example
 * ```tsx
 * const Dashboard = lazyLoad(() => import('./Dashboard'), {
 *   preload: true,
 *   preloadDelay: 1000
 * });
 * 
 * // 手动预加载
 * Dashboard.preload();
 * ```
 */
export function lazyLoad<T extends ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>,
  options: LazyLoadOptions = {}
): EnhancedLazyComponent<T> {
  const { preload = false, preloadDelay = 0 } = options;

  // 创建懒加载组件
  const LazyComponent = lazy(importFunc) as EnhancedLazyComponent<T>;

  // 添加预加载方法
  LazyComponent.preload = importFunc;

  // 如果启用自动预加载
  if (preload) {
    if (preloadDelay > 0) {
      setTimeout(() => {
        importFunc();
      }, preloadDelay);
    } else {
      // 使用 requestIdleCallback 在浏览器空闲时预加载
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          importFunc();
        });
      } else {
        // 降级到 setTimeout
        setTimeout(() => {
          importFunc();
        }, 1);
      }
    }
  }

  return LazyComponent;
}

/**
 * 创建带有悬念边界的懒加载组件包装器
 * 
 * @param Component - 懒加载组件
 * @param fallback - 加载时的回退组件
 * @returns 包装后的组件
 * 
 * @example
 * ```tsx
 * const Dashboard = lazyLoad(() => import('./Dashboard'));
 * const WrappedDashboard = withSuspense(Dashboard);
 * ```
 */
export function withSuspense<P extends object>(
  Component: LazyExoticComponent<ComponentType<P>>,
  fallback: React.ReactNode = <DefaultFallback />
): React.FC<P> {
  const SuspenseWrapper: React.FC<P> = (props: P) => (
    <React.Suspense fallback={fallback}>
      <Component {...props} />
    </React.Suspense>
  );
  return SuspenseWrapper;
}

/**
 * 预加载多个组件
 * 
 * @param components - 要预加载的组件数组
 * @returns Promise，在所有组件加载完成后解析
 * 
 * @example
 * ```tsx
 * preloadComponents([Dashboard, CourseList, Analytics]);
 * ```
 */
export function preloadComponents(
  components: Array<EnhancedLazyComponent<any>>
): Promise<void> {
  return Promise.all(components.map((component) => component.preload())).then(
    () => undefined
  );
}

/**
 * 在鼠标悬停时预加载组件
 * 
 * @param component - 要预加载的组件
 * @returns 鼠标事件处理器
 * 
 * @example
 * ```tsx
 * <Link to="/dashboard" onMouseEnter={preloadOnHover(Dashboard)}>
 *   Dashboard
 * </Link>
 * ```
 */
export function preloadOnHover(
  component: EnhancedLazyComponent<any>
): () => void {
  let preloaded = false;
  return () => {
    if (!preloaded) {
      preloaded = true;
      component.preload();
    }
  };
}

/**
 * 在视口可见时预加载组件
 * 
 * @param component - 要预加载的组件
 * @param element - 要观察的DOM元素
 * @param options - IntersectionObserver选项
 * 
 * @example
 * ```tsx
 * const ref = useRef<HTMLDivElement>(null);
 * useEffect(() => {
 *   if (ref.current) {
 *     preloadOnVisible(Dashboard, ref.current);
 *   }
 * }, []);
 * ```
 */
export function preloadOnVisible(
  component: EnhancedLazyComponent<any>,
  element: Element,
  options?: IntersectionObserverInit
): () => void {
  let preloaded = false;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !preloaded) {
        preloaded = true;
        component.preload();
        observer.disconnect();
      }
    });
  }, options);

  observer.observe(element);

  // 返回清理函数
  return () => {
    observer.disconnect();
  };
}
