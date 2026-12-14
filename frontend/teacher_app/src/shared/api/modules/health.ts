/**
 * @file shared/api/modules/health.ts
 * @description 用途：后端健康检查 API
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
import { request } from '../client';

export interface HealthStatus {
  status: string;
  service: string;
  timestamp: number;
}

export async function healthCheck(): Promise<HealthStatus> {
  return request<HealthStatus>('/health');
}
