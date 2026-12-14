/**
 * @file componentLazyLoad.tsx
 * @description 组件级别懒加载工具
 * @lastModified 2026-04-08
 *
 * 功能特性：
 *   - 支持组件级别的代码分割
 *   - 提供可见性触发的懒加载
 *   - 支持交互触发的懒加载
 *   - 优化大型组件的加载性能
 */

import React, { ComponentType, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Spin } from 'antd';

/**
 * 懒加载触发方式
 */
export type LazyLoadTrigger = 'immediate' | 'visible' | 'interaction' | 'idle';

/**
 * 组件懒加载配置
 */
export interface ComponentLazyLoadOptions {
  /** 触发方式 */
  trigger?: LazyLoadTrigger;
  /** 加载回退组件 */
  fallback?: React.ReactNode;
  /** 可见性阈值（0-1） */
  threshold?: number;
  /** 根边距 */
  rootMargin?: string;
  /** 最小加载时间（毫秒），避免闪烁 */
  minLoadTime?: number;
}

/**
 * 默认加载回退组件
 */
const DefaultFallback: React.FC = () => (
  <div className="flex items-center justify-center p-8">
    <Spin size="large" />
  </div>
);

/**
 * 创建懒加载组件
 * 
 * @param importFunc - 动态导入函数
 * @param options - 懒加载配置
 * @returns 懒加载组件
 * 
 * @example
 * ```tsx
 * const HeavyChart = createLazyComponent(
 *   () => import('./HeavyChart'),
 *   { trigger: 'visible' }
 * );
 * ```
 */
export function createLazyComponent<P extends object>(
  importFunc: () => Promise<{ default: ComponentType<P> }>,
  options: ComponentLazyLoadOptions = {}
): ComponentType<P> {
  const {
    trigger = 'immediate',
    fallback = <DefaultFallback />,
    threshold = 0.1,
    rootMargin = '50px',
  } = options;

  const LazyComponent = lazy(importFunc);

  // 立即加载
  if (trigger === 'immediate') {
    return (props: P) => (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    );
  }

  // 可见性触发加载
  if (trigger === 'visible') {
    return (props: P) => {
      const [isVisible, setIsVisible] = useState(false);
      const ref = useRef<HTMLDivElement>(null);

      useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
              }
            });
          },
          { threshold, rootMargin }
        );

        observer.observe(element);

        return () => {
          observer.disconnect();
        };
      }, []);

      return (
        <div ref={ref}>
          {isVisible ? (
            <Suspense fallback={fallback}>
              <LazyComponent {...props} />
            </Suspense>
          ) : (
            fallback
          )}
        </div>
      );
    };
  }

  // 交互触发加载
  if (trigger === 'interaction') {
    return (props: P) => {
      const [shouldLoad, setShouldLoad] = useState(false);

      const handleInteraction = () => {
        setShouldLoad(true);
      };

      return (
        <div
          onMouseEnter={handleInteraction}
          onFocus={handleInteraction}
          onClick={handleInteraction}
        >
          {shouldLoad ? (
            <Suspense fallback={fallback}>
              <LazyComponent {...props} />
            </Suspense>
          ) : (
            fallback
          )}
        </div>
      );
    };
  }

  // 空闲时加载
  if (trigger === 'idle') {
    return (props: P) => {
      const [shouldLoad, setShouldLoad] = useState(false);

      useEffect(() => {
        if ('requestIdleCallback' in window) {
          const idleCallbackId = requestIdleCallback(() => {
            setShouldLoad(true);
          });

          return () => {
            cancelIdleCallback(idleCallbackId);
          };
        } else {
          // 降级到 setTimeout
          const timeoutId = setTimeout(() => {
            setShouldLoad(true);
          }, 1000);

          return () => {
            clearTimeout(timeoutId);
          };
        }
      }, []);

      return shouldLoad ? (
        <Suspense fallback={fallback}>
          <LazyComponent {...props} />
        </Suspense>
      ) : (
        <>{fallback}</>
      );
    };
  }

  // 默认返回立即加载
  return (props: P) => (
    <Suspense fallback={fallback}>
      <LazyComponent {...props} />
    </Suspense>
  );
}

/**
 * 懒加载容器组件
 * 用于包装需要懒加载的子组件
 * 
 * @example
 * ```tsx
 * <LazyLoadContainer trigger="visible">
 *   <HeavyComponent />
 * </LazyLoadContainer>
 * ```
 */
export const LazyLoadContainer: React.FC<{
  children: React.ReactNode;
  trigger?: LazyLoadTrigger;
  fallback?: React.ReactNode;
  threshold?: number;
  rootMargin?: string;
}> = ({
  children,
  trigger = 'visible',
  fallback = <DefaultFallback />,
  threshold = 0.1,
  rootMargin = '50px',
}) => {
  const [shouldRender, setShouldRender] = useState(trigger === 'immediate');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (trigger === 'immediate') {
      setShouldRender(true);
      return;
    }

    if (trigger === 'idle') {
      if ('requestIdleCallback' in window) {
        const idleCallbackId = requestIdleCallback(() => {
          setShouldRender(true);
        });
        return () => cancelIdleCallback(idleCallbackId);
      } else {
        const timeoutId = setTimeout(() => setShouldRender(true), 1000);
        return () => clearTimeout(timeoutId);
      }
    }

    if (trigger === 'visible') {
      const element = ref.current;
      if (!element) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setShouldRender(true);
              observer.disconnect();
            }
          });
        },
        { threshold, rootMargin }
      );

      observer.observe(element);
      return () => observer.disconnect();
    }

    return undefined;
  }, [trigger, threshold, rootMargin]);

  const handleInteraction = () => {
    if (trigger === 'interaction') {
      setShouldRender(true);
    }
  };

  return (
    <div
      ref={ref}
      onMouseEnter={handleInteraction}
      onFocus={handleInteraction}
      onClick={handleInteraction}
    >
      {shouldRender ? children : fallback}
    </div>
  );
};

/**
 * 预加载组件
 * 在组件实际渲染前预加载
 */
export function preloadComponent<P extends object>(
  importFunc: () => Promise<{ default: ComponentType<P> }>
): Promise<void> {
  return importFunc().then(() => undefined);
}

/**
 * 批量预加载组件
 */
export function preloadComponents(
  importFuncs: Array<() => Promise<{ default: ComponentType<any> }>>
): Promise<void[]> {
  return Promise.all(importFuncs.map((fn) => preloadComponent(fn)));
}

export default {
  createLazyComponent,
  LazyLoadContainer,
  preloadComponent,
  preloadComponents,
};
