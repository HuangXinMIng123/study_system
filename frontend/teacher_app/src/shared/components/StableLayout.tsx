/**
 * 固定占位容器组件，配合骨架屏减少数据加载过程中的页面偏移
 */

import React, { ReactNode } from 'react';

interface StableLayoutProps {
  children: ReactNode;
  minHeight?: number | string;
  minWidth?: number | string;
  loading?: boolean;
  skeleton?: ReactNode;
  className?: string;
  contain?: 'layout' | 'paint' | 'size' | 'style' | 'content';
}

/**
 * 稳定布局组件
 * 
 * 特性：
 * - 预留最小空间
 * - CSS containment优化
 * - 骨架屏支持
 */
export const StableLayout: React.FC<StableLayoutProps> = ({
  children,
  minHeight,
  minWidth,
  loading = false,
  skeleton,
  className = '',
  contain = 'layout',
}) => {
  const style: React.CSSProperties = {
    minHeight: typeof minHeight === 'number' ? `${minHeight}px` : minHeight,
    minWidth: typeof minWidth === 'number' ? `${minWidth}px` : minWidth,
    contain,
  };

  if (loading && skeleton) {
    return (
      <div className={className} style={style}>
        {skeleton}
      </div>
    );
  }

  return (
    <div className={className} style={style}>
      {children}
    </div>
  );
};

/**
 * 骨架屏组件
 */
export const Skeleton: React.FC<{
  width?: number | string;
  height?: number | string;
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
}> = ({ width, height, className = '', variant = 'rectangular' }) => {
  const baseClass = 'animate-pulse bg-gray-200';
  
  const variantClass = {
    text: 'rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  }[variant];

  const style: React.CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width || '100%',
    height: typeof height === 'number' ? `${height}px` : height || '20px',
  };

  return <div className={`${baseClass} ${variantClass} ${className}`} style={style} />;
};

/**
 * 卡片骨架屏
 */
export const CardSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`p-4 space-y-3 ${className}`}>
      <Skeleton height={24} width="60%" />
      <Skeleton height={16} width="100%" />
      <Skeleton height={16} width="80%" />
      <div className="flex gap-2 mt-4">
        <Skeleton height={32} width={80} />
        <Skeleton height={32} width={80} />
      </div>
    </div>
  );
};

/**
 * 表格骨架屏
 */
export const TableSkeleton: React.FC<{ rows?: number; columns?: number; className?: string }> = ({
  rows = 5,
  columns = 4,
  className = '',
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      {/* Header */}
      <div className="flex gap-4 p-4 bg-gray-50 rounded-lg">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={`header-${i}`} height={20} width={`${100 / columns}%`} />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={`row-${rowIndex}`} className="flex gap-4 p-4 border-b">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={`cell-${rowIndex}-${colIndex}`} height={16} width={`${100 / columns}%`} />
          ))}
        </div>
      ))}
    </div>
  );
};

/**
 * 列表骨架屏
 */
export const ListSkeleton: React.FC<{ items?: number; className?: string }> = ({
  items = 5,
  className = '',
}) => {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: items }).map((_, i) => (
        <div key={`item-${i}`} className="flex items-center gap-3 p-3 border rounded-lg">
          <Skeleton variant="circular" width={40} height={40} />
          <div className="flex-1 space-y-2">
            <Skeleton height={16} width="70%" />
            <Skeleton height={12} width="40%" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default StableLayout;
