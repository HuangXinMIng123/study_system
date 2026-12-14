/**
 * @file routePreloader.ts
 * @description 路由预加载工具
 * @lastModified 2026-04-08
 *
 * 功能特性：
 *   - 基于用户行为的智能路由预加载
 *   - 支持鼠标悬停预加载
 *   - 支持可见性预加载
 *   - 支持优先级队列
 */

import { EnhancedLazyComponent } from './lazyLoad';

/**
 * 预加载优先级
 */
export enum PreloadPriority {
  /** 高优先级 - 立即预加载 */
  HIGH = 'high',
  /** 中优先级 - 空闲时预加载 */
  MEDIUM = 'medium',
  /** 低优先级 - 延迟预加载 */
  LOW = 'low',
}

/**
 * 预加载配置
 */
export interface PreloadConfig {
  /** 预加载优先级 */
  priority?: PreloadPriority;
  /** 延迟时间（毫秒） */
  delay?: number;
  /** 是否在鼠标悬停时预加载 */
  onHover?: boolean;
  /** 是否在可见时预加载 */
  onVisible?: boolean;
}

/**
 * 预加载队列项
 */
interface PreloadQueueItem {
  component: EnhancedLazyComponent<any>;
  priority: PreloadPriority;
  timestamp: number;
}

/**
 * 路由预加载管理器
 */
class RoutePreloader {
  private preloadQueue: PreloadQueueItem[] = [];
  private preloadedComponents = new Set<string>();
  private isProcessing = false;

  /**
   * 添加组件到预加载队列
   */
  public addToQueue(
    component: EnhancedLazyComponent<any>,
    config: PreloadConfig = {}
  ): void {
    const { priority = PreloadPriority.MEDIUM, delay = 0 } = config;

    // 检查是否已经预加载
    const componentKey = this.getComponentKey(component);
    if (this.preloadedComponents.has(componentKey)) {
      return;
    }

    // 添加到队列
    const queueItem: PreloadQueueItem = {
      component,
      priority,
      timestamp: Date.now() + delay,
    };

    this.preloadQueue.push(queueItem);
    this.sortQueue();

    // 开始处理队列
    if (!this.isProcessing) {
      this.processQueue();
    }
  }

  /**
   * 立即预加载组件
   */
  public preloadNow(component: EnhancedLazyComponent<any>): Promise<void> {
    const componentKey = this.getComponentKey(component);
    if (this.preloadedComponents.has(componentKey)) {
      return Promise.resolve();
    }

    this.preloadedComponents.add(componentKey);
    return component.preload().then(() => undefined);
  }

  /**
   * 预加载多个组件
   */
  public preloadMultiple(
    components: EnhancedLazyComponent<any>[],
    config: PreloadConfig = {}
  ): void {
    components.forEach((component) => {
      this.addToQueue(component, config);
    });
  }

  /**
   * 基于路由路径预加载
   */
  public preloadByRoute(
    routePath: string,
    routeComponentMap: Record<string, EnhancedLazyComponent<any>>,
    config: PreloadConfig = {}
  ): void {
    const component = routeComponentMap[routePath];
    if (component) {
      this.addToQueue(component, config);
    }
  }

  /**
   * 预加载相关路由
   * 基于当前路由预测用户可能访问的下一个路由
   */
  public preloadRelatedRoutes(
    currentRoute: string,
    routeComponentMap: Record<string, EnhancedLazyComponent<any>>,
    relatedRoutesMap: Record<string, string[]>
  ): void {
    const relatedRoutes = relatedRoutesMap[currentRoute] || [];
    relatedRoutes.forEach((route) => {
      const component = routeComponentMap[route];
      if (component) {
        this.addToQueue(component, { priority: PreloadPriority.MEDIUM });
      }
    });
  }

  /**
   * 清空预加载队列
   */
  public clearQueue(): void {
    this.preloadQueue = [];
  }

  /**
   * 重置预加载器
   */
  public reset(): void {
    this.clearQueue();
    this.preloadedComponents.clear();
    this.isProcessing = false;
  }

  /**
   * 处理预加载队列
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.preloadQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    while (this.preloadQueue.length > 0) {
      const item = this.preloadQueue.shift();
      if (!item) break;

      // 检查是否需要延迟
      const now = Date.now();
      if (item.timestamp > now) {
        await this.delay(item.timestamp - now);
      }

      // 预加载组件
      try {
        await this.preloadNow(item.component);
      } catch (error) {
        console.error('Failed to preload component:', error);
      }

      // 根据优先级添加延迟，避免阻塞主线程
      if (item.priority === PreloadPriority.LOW) {
        await this.delay(100);
      } else if (item.priority === PreloadPriority.MEDIUM) {
        await this.delay(50);
      }
    }

    this.isProcessing = false;
  }

  /**
   * 对队列按优先级排序
   */
  private sortQueue(): void {
    const priorityOrder = {
      [PreloadPriority.HIGH]: 0,
      [PreloadPriority.MEDIUM]: 1,
      [PreloadPriority.LOW]: 2,
    };

    this.preloadQueue.sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return a.timestamp - b.timestamp;
    });
  }

  /**
   * 获取组件的唯一标识
   */
  private getComponentKey(component: EnhancedLazyComponent<any>): string {
    return component.toString();
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * 全局路由预加载器实例
 */
export const routePreloader = new RoutePreloader();

/**
 * 创建鼠标悬停预加载处理器
 */
export function createHoverPreloader(
  component: EnhancedLazyComponent<any>
): () => void {
  let hasPreloaded = false;

  return () => {
    if (!hasPreloaded) {
      hasPreloaded = true;
      routePreloader.addToQueue(component, {
        priority: PreloadPriority.HIGH,
      });
    }
  };
}

/**
 * 创建可见性预加载观察器
 */
export function createVisibilityPreloader(
  component: EnhancedLazyComponent<any>,
  element: Element,
  options?: IntersectionObserverInit
): () => void {
  let hasPreloaded = false;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !hasPreloaded) {
        hasPreloaded = true;
        routePreloader.addToQueue(component, {
          priority: PreloadPriority.MEDIUM,
        });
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

/**
 * 预加载常用路由
 * 在应用启动后调用，预加载用户最可能访问的路由
 */
export function preloadCommonRoutes(
  routeComponentMap: Record<string, EnhancedLazyComponent<any>>
): void {
  // 预加载仪表盘和课程列表（最常访问的页面）
  const commonRoutes = ['/dashboard', '/courses'];

  commonRoutes.forEach((route) => {
    const component = routeComponentMap[route];
    if (component) {
      routePreloader.addToQueue(component, {
        priority: PreloadPriority.MEDIUM,
        delay: 2000, // 2秒后开始预加载
      });
    }
  });
}

export default routePreloader;
