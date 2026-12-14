import { useState, useEffect, useMemo } from 'react';
import {
  getMessages,
  markMessageAsRead,
  markAllMessagesAsRead,
  getUnreadCount,
  publishAnnouncement,
  getCourses,
  Message,
  Course,
} from '@/shared/api';
import type { UnreadCount } from '@/shared/api';

export type TabKey = 'all' | 'system' | 'student' | 'qa';

export interface TabItem {
  key: TabKey;
  label: string;
  badgeColor: string;
}

export interface PublishFormState {
  title: string;
  content: string;
  courseId: string;
  type: 'system' | 'qa';
}

const DEFAULT_PUBLISH_FORM: PublishFormState = {
  title: '',
  content: '',
  courseId: '',
  type: 'system',
};

export const TABS: TabItem[] = [
  { key: 'all', label: '全部', badgeColor: '' },
  { key: 'system', label: '系统通知', badgeColor: 'bg-[#3B5BDB]/10 text-[#3B5BDB]' },
  { key: 'student', label: '学生消息', badgeColor: 'bg-orange-100 text-orange-600' },
  { key: 'qa', label: '问答通知', badgeColor: 'bg-blue-100 text-blue-600' },
];

export function useMessageCenter() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [unread, setUnread] = useState<UnreadCount>({ total: 0, system: 0, student: 0, qa: 0 });
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('all');

  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishForm, setPublishForm] = useState<PublishFormState>(DEFAULT_PUBLISH_FORM);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [publishSuccessTip, setPublishSuccessTip] = useState('');

  useEffect(() => {
    void loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [msgsRes, countsRes, coursesRes] = await Promise.allSettled([
        getMessages(),
        getUnreadCount(),
        getCourses(),
      ]);

      const remoteMessages = msgsRes.status === 'fulfilled' ? msgsRes.value : [];
      const remoteUnread = countsRes.status === 'fulfilled'
        ? countsRes.value
        : { total: 0, system: 0, student: 0, qa: 0 };

      setMessages(remoteMessages);
      setUnread(remoteUnread);
      if (coursesRes.status === 'fulfilled') {
        setCourses(coursesRes.value || []);
      }
    } catch (e) {
      console.error('Failed to load message center data:', e);
    } finally {
      setLoading(false);
    }
  };

  const openPublishModal = () => {
    setPublishForm(DEFAULT_PUBLISH_FORM);
    setPublishError('');
    setShowPublishModal(true);
  };

  const handlePublishAnnouncement = async () => {
    const title = publishForm.title.trim();
    const content = publishForm.content.trim();
    if (!title) {
      setPublishError('请输入公告标题');
      return;
    }
    if (!content) {
      setPublishError('请输入公告正文内容');
      return;
    }

    setPublishing(true);
    setPublishError('');
    try {
      const result = await publishAnnouncement({
        title,
        content,
        type: publishForm.type,
        courseId: publishForm.courseId ? Number(publishForm.courseId) : undefined,
      });
      setShowPublishModal(false);
      setPublishForm(DEFAULT_PUBLISH_FORM);
      setPublishSuccessTip(`已向 ${result.recipientCount} 名学生发布公告《${result.title}》`);
      await loadAll();
    } catch (e: any) {
      setPublishError(e?.message || '发布公告失败，请稍后重试');
    } finally {
      setPublishing(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllMessagesAsRead();
      setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
      setUnread({ total: 0, system: 0, student: 0, qa: 0 });
    } catch (e) {
      console.error('mark all read failed', e);
    }
  };

  const handleMarkRead = async (id: string) => {
    const target = messages.find((m) => m.id === id);
    if (!target || target.isRead) return;
    try {
      await markMessageAsRead(id);
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, isRead: true } : m)),
      );
      setUnread((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        [target.type]: Math.max(0, (prev[target.type] || 0) - 1),
      }));
    } catch (e) {
      console.error('mark read failed', e);
    }
  };

  const filteredMessages = useMemo(() => {
    if (activeTab === 'all') return messages;
    return messages.filter((m) => m.type === activeTab);
  }, [messages, activeTab]);

  const groups = useMemo(() => {
    const todayList = filteredMessages.filter((m) => m.time.includes(':') && !m.time.includes('昨天'));
    const yesterdayList = filteredMessages.filter((m) => m.time.includes('昨天'));
    const earlierList = filteredMessages.filter((m) => !m.time.includes(':') && !m.time.includes('昨天'));

    const result: Array<{ label: string; items: Message[] }> = [];
    if (todayList.length) result.push({ label: '今天', items: todayList });
    if (yesterdayList.length) result.push({ label: '昨天', items: yesterdayList });
    if (earlierList.length) result.push({ label: '更早', items: earlierList });
    return result;
  }, [filteredMessages]);

  const badgeCount = (key: TabKey): number => {
    if (key === 'all') return 0;
    return unread[key] || 0;
  };

  return {
    messages,
    unread,
    courses,
    loading,
    activeTab,
    setActiveTab,
    groups,
    showPublishModal,
    setShowPublishModal,
    publishForm,
    setPublishForm,
    publishing,
    publishError,
    publishSuccessTip,
    openPublishModal,
    handlePublishAnnouncement,
    handleMarkAllRead,
    handleMarkRead,
    badgeCount,
  };
}
