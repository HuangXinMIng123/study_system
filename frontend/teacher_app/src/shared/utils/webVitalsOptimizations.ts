/**
 * 页面交互调度与防抖/节流工具集
 */

/**
 * LCP优化：预加载关键图片和资源
 */
export function preloadCriticalAssets(assets: Array<{ href: string; as: string; type?: string }>) {
  assets.forEach(asset => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = asset.href;
    link.as = asset.as;
    if (asset.type) {
      link.type = asset.type;
    }
    document.head.appendChild(link);
  });
}

/**
 * LCP优化：为图片添加优先级提示
 */
export function prioritizeImage(img: HTMLImageElement, priority: 'high' | 'low' = 'high') {
  img.loading = priority === 'high' ? 'eager' : 'lazy';
  img.fetchPriority = priority;
}

/**
 * FID优化：使用requestIdleCallback延迟非关键任务
 */
export function scheduleIdleTask(callback: () => void, options?: IdleRequestOptions) {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(callback, options);
  } else {
    // Fallback for browsers that don't support requestIdleCallback
    setTimeout(callback, 1);
  }
}

/**
 * FID优化：分块执行长任务
 */
export async function yieldToMain() {
  return new Promise(resolve => {
    setTimeout(resolve, 0);
  });
}

/**
 * FID优化：将长任务分解为小块
 */
export async function* chunkTask<T>(items: T[], chunkSize: number = 50) {
  for (let i = 0; i < items.length; i += chunkSize) {
    yield items.slice(i, i + chunkSize);
    await yieldToMain();
  }
}

/**
 * CLS优化：为元素预留空间
 */
export function reserveSpace(element: HTMLElement, width: number, height: number) {
  element.style.minWidth = `${width}px`;
  element.style.minHeight = `${height}px`;
}

/**
 * CLS优化：为图片设置尺寸属性
 */
export function setImageDimensions(img: HTMLImageElement, width: number, height: number) {
  img.width = width;
  img.height = height;
  img.style.aspectRatio = `${width} / ${height}`;
}

/**
 * CLS优化：使用CSS containment优化布局
 */
export function applyContainment(element: HTMLElement, type: 'layout' | 'paint' | 'size' | 'style' = 'layout') {
  element.style.contain = type;
}

/**
 * 通用优化：使用Intersection Observer实现懒加载
 */
export function createLazyLoader(
  callback: (entry: IntersectionObserverEntry) => void,
  options?: IntersectionObserverInit
) {
  const defaultOptions: IntersectionObserverInit = {
    root: null,
    rootMargin: '50px',
    threshold: 0.01,
    ...options,
  };

  return new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        callback(entry);
      }
    });
  }, defaultOptions);
}

/**
 * 性能优化：防抖函数
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };
    
    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

/**
 * 性能优化：节流函数
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * LCP优化：预连接到关键域名
 */
export function preconnectToDomain(domain: string) {
  const link = document.createElement('link');
  link.rel = 'preconnect';
  link.href = domain;
  document.head.appendChild(link);
}

/**
 * LCP优化：DNS预解析
 */
export function dnsPrefetch(domain: string) {
  const link = document.createElement('link');
  link.rel = 'dns-prefetch';
  link.href = domain;
  document.head.appendChild(link);
}

/**
 * 字体加载优化：使用font-display: swap
 */
export function optimizeFontLoading(fontFamily: string, fontUrl: string) {
  const style = document.createElement('style');
  style.textContent = `
    @font-face {
      font-family: '${fontFamily}';
      src: url('${fontUrl}');
      font-display: swap;
    }
  `;
  document.head.appendChild(style);
}

/**
 * 资源提示：预取下一页面资源
 */
export function prefetchResource(url: string) {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = url;
  document.head.appendChild(link);
}
