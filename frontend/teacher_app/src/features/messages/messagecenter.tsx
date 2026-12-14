/**
 * @file features/messages/messagecenter.tsx
 * @description 公告与消息通知中心页面，支持教师发布教学公告、按类型筛选及已读状态更新
 */
import React from 'react';
import { MaterialIcon, Modal } from '@/shared/components';
import { useMessageCenter, TABS } from './useMessageCenter';
import { Message } from '@/shared/api';

const MessageCenter: React.FC = () => {
  const {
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
  } = useMessageCenter();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3B5BDB]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#3B5BDB]/10 text-[#3B5BDB]">
            <MaterialIcon name="notifications" className="text-2xl" />
          </div>
          <div className="text-base font-bold text-[#111118]">公告通知中心</div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={openPublishModal}
            className="flex items-center justify-center h-10 px-5 rounded-lg bg-[#3B5BDB] hover:bg-[#2c44a8] text-white transition-all text-sm font-bold shadow-sm"
          >
            <MaterialIcon name="campaign" className="text-[20px] mr-2" />
            <span>发布公告</span>
          </button>
          <button
            onClick={handleMarkAllRead}
            className="group flex items-center justify-center h-10 px-5 rounded-lg border border-[#3B5BDB] text-[#3B5BDB] hover:bg-[#3B5BDB] hover:text-white transition-all text-sm font-bold"
          >
            <MaterialIcon name="done_all" className="text-[20px] mr-2" />
            <span>全部已读</span>
          </button>
        </div>
      </header>

      {publishSuccessTip && (
        <div className="bg-green-50 text-green-600 border border-[#e5e7eb] rounded-xl px-4 py-3 text-sm font-medium">
          {publishSuccessTip}
        </div>
      )}

      <div className="w-full border-b border-[#e5e7eb]">
        <div className="flex gap-6 sm:gap-8 overflow-x-auto no-scrollbar">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const count = badgeCount(tab.key);
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`group flex items-center gap-2 border-b-[3px] pb-3 pt-2 transition-all ${
                  isActive ? 'border-[#3B5BDB]' : 'border-transparent hover:border-gray-300'
                }`}
              >
                <span className={`text-sm font-bold ${isActive ? 'text-[#111118]' : 'text-[#616289] group-hover:text-[#111118]'}`}>
                  {tab.label}
                </span>
                {count > 0 && (
                  <span className={`flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full text-xs font-bold ${tab.badgeColor}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {groups.length === 0 && (
          <div className="text-center py-20 text-[#616289] bg-white rounded-xl border border-[#e5e7eb]">
            暂无公告或消息记录
          </div>
        )}
        {groups.map((group) => (
          <div key={group.label} className="flex flex-col gap-3">
            <h3 className="text-[#111118] text-base font-bold leading-tight px-1">{group.label}</h3>
            {group.items.map((msg) => (
              <MessageCard key={msg.id} msg={msg} onMarkRead={() => handleMarkRead(msg.id)} />
            ))}
          </div>
        ))}
      </div>

      <Modal
        isOpen={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        title="发布教学公告"
      >
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">公告标题 *</label>
            <input
              type="text"
              value={publishForm.title}
              onChange={(e) => setPublishForm({ ...publishForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB] outline-none"
              placeholder="如: 本周创新实践作业提交提醒"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">发送范围</label>
              <select
                value={publishForm.courseId}
                onChange={(e) => setPublishForm({ ...publishForm, courseId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB] outline-none"
              >
                <option value="">全部学生账号</option>
                {courses.map((course) => (
                  <option key={course.id} value={String(course.id)}>{course.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">公告类型</label>
              <select
                value={publishForm.type}
                onChange={(e) => setPublishForm({ ...publishForm, type: e.target.value as 'system' | 'qa' })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB] outline-none"
              >
                <option value="system">系统/课程公告</option>
                <option value="qa">答疑通知</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">公告内容 *</label>
            <textarea
              value={publishForm.content}
              onChange={(e) => setPublishForm({ ...publishForm, content: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB] outline-none min-h-[100px]"
              placeholder="请输入面向学生的公告正文内容..."
            />
          </div>

          {publishError && (
            <p className="text-xs font-bold text-red-500">{publishError}</p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowPublishModal(false)}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-100 transition-colors"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handlePublishAnnouncement}
              disabled={publishing}
              className="px-5 py-2 bg-[#3B5BDB] text-white rounded-lg text-sm font-bold hover:bg-[#2c44a8] transition-colors disabled:opacity-60"
            >
              {publishing ? '发布中...' : '确认发布'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

interface MessageCardProps {
  msg: Message;
  onMarkRead: () => void;
}

const MessageCard: React.FC<MessageCardProps> = ({ msg, onMarkRead }) => {
  const isUnread = !msg.isRead;
  const iconName = msg.type === 'system' ? 'campaign' : msg.type === 'qa' ? 'help_outline' : 'assignment_turned_in';
  const badgeStyle = msg.type === 'system'
    ? 'bg-blue-50 text-[#3B5BDB]'
    : msg.type === 'qa'
      ? 'bg-emerald-50 text-emerald-600'
      : 'bg-orange-50 text-orange-600';

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center gap-4 bg-white px-5 py-4 rounded-xl border transition-all ${
        isUnread
          ? 'border-l-4 border-l-[#3B5BDB] shadow-sm border-y border-r border-[#3B5BDB]/20'
          : 'border-[#e5e7eb]'
      }`}
    >
      <div className="flex flex-1 items-start gap-4">
        <div className="relative shrink-0">
          <div className={`flex items-center justify-center rounded-full size-11 ${badgeStyle}`}>
            <MaterialIcon name={iconName} className="text-[22px]" />
          </div>
          {isUnread && <div className="absolute top-0 right-0 size-2.5 bg-[#3B5BDB] rounded-full border-2 border-white" />}
        </div>
        <div className="flex flex-col justify-center gap-1">
          <p className="text-[#111118] text-base font-bold">{msg.sender}</p>
          <p className="text-[#616289] text-sm font-medium">
            {msg.content}
            <span className="text-[11px] text-gray-400 ml-2 font-normal">{msg.time}</span>
          </p>
        </div>
      </div>
      <div className="shrink-0 pl-14 sm:pl-0">
        {isUnread ? (
          <button
            onClick={onMarkRead}
            className="flex items-center justify-center h-9 px-4 rounded-lg text-sm font-bold bg-[#3B5BDB] text-white hover:bg-[#2c44a8] transition-colors"
          >
            标记已读
          </button>
        ) : (
          <span className="inline-flex items-center h-9 px-3 rounded-lg text-xs font-semibold bg-[#F8F9FA] text-[#868E96]">
            已读
          </span>
        )}
      </div>
    </div>
  );
};

export default MessageCenter;
