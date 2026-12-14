/**
 * 图片懒加载与尺寸约束组件，降低页面切换时的布局抖动
 */

import React, { useState, useEffect, useRef } from 'react';
import { createLazyLoader } from '../utils/webVitalsOptimizations';
import MaterialIcon from './MaterialIcon';

interface OptimizedImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: 'high' | 'low';
  lazy?: boolean;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
  placeholder?: string;
  srcSet?: string;
  sizes?: string;
}

/**
 * 优化的图片组件
 * 
 * 特性：
 * - 预留空间防止CLS
 * - 支持懒加载
 * - 优先级加载控制
 * - 响应式图片
 */
export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  priority = 'low',
  lazy = true,
  className = '',
  onLoad,
  onError,
  placeholder,
  srcSet,
  sizes,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(!lazy || priority === 'high');
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 懒加载逻辑
  useEffect(() => {
    if (!lazy || priority === 'high' || shouldLoad) {
      return;
    }

    const observer = createLazyLoader((entry) => {
      if (entry.isIntersecting) {
        setShouldLoad(true);
        observer.disconnect();
      }
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [lazy, priority, shouldLoad]);

  // 设置图片属性
  useEffect(() => {
    if (imgRef.current && shouldLoad) {
      const img = imgRef.current;
      
      // 设置加载优先级
      img.loading = priority === 'high' ? 'eager' : 'lazy';
      img.fetchPriority = priority;
      
      // 设置解码方式
      img.decoding = priority === 'high' ? 'sync' : 'async';
    }
  }, [priority, shouldLoad]);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setHasError(true);
    onError?.();
  };

  // 计算宽高比
  const aspectRatio = `${width} / ${height}`;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        width: '100%',
        aspectRatio,
        minWidth: `${width}px`,
        minHeight: `${height}px`,
      }}
    >
      {/* 占位符 - 防止CLS */}
      {!isLoaded && !hasError && (
        <div
          className="absolute inset-0 bg-gray-200 animate-pulse"
          style={{
            backgroundImage: placeholder ? `url(${placeholder})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* 实际图片 */}
      {shouldLoad && !hasError && (
        <img
          ref={imgRef}
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          width={width}
          height={height}
          onLoad={handleLoad}
          onError={handleError}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            aspectRatio,
          }}
        />
      )}

      {/* 错误状态 */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-400">
          <MaterialIcon name="broken_image" className="text-4xl" />
        </div>
      )}
    </div>
  );
};

export default OptimizedImage;
