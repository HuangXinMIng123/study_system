/**
 * @file shared/api/modules/messages.ts
 * @description 用途：消息通知 API 模块
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
import { request } from '../client';

export interface Message {
  id: string;
  sender: string;
  title?: string;
  time: string;
  content: string;
  isRead: boolean;
  type: 'system' | 'student' | 'qa';
  avatar?: string;
}

export interface PublishMessagePayload {
  title: string;
  content: string;
  type?: 'system' | 'student' | 'qa';
  courseId?: number;
}

export interface PublishMessageResult {
  title: string;
  recipientCount: number;
  sentAt: string;
}

export interface UnreadCount {
  total: number;
  system: number;
  student: number;
  qa: number;
}

export async function getMessages(type?: string): Promise<Message[]> {
  const url = type ? `/messages?type=${type}` : '/messages';
  return request<Message[]>(url);
}

export async function publishAnnouncement(payload: PublishMessagePayload): Promise<PublishMessageResult> {
  return request<PublishMessageResult>('/messages', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function markMessageAsRead(messageId: string): Promise<void> {
  return request<void>(`/messages/${messageId}/read`, {
    method: 'PUT',
  });
}

export async function markAllMessagesAsRead(): Promise<void> {
  return request<void>('/messages/read-all', {
    method: 'PUT',
  });
}

export async function getUnreadCount(): Promise<UnreadCount> {
  return request<UnreadCount>('/messages/unread-count');
}
