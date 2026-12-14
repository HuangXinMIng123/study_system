/**
 * @file shared/api/modules/auth.ts
 * @description 用途：认证登录 API 模块，处理用户登录请求
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
import { request } from '../client';

export interface LoginResponseUser {
  id: number | string;
  username: string;
  realName?: string;
  role: string;
  token?: string;
}

export async function login(username: string, password: string): Promise<LoginResponseUser> {
  return request<LoginResponseUser>('/auth/login', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({ username, password }),
  });
}
