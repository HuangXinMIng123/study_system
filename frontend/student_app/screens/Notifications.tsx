import React, { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import {
  fetchStudentMessages,
  markStudentMessageRead,
  markAllStudentMessagesRead,
  StudentMessageData,
} from '@/shared/api';

export const Notifications: React.FC = () => {
  const [messages, setMessages] = useState<StudentMessageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const data = await fetchStudentMessages();
    if (data) {
      setMessages(data);
    } else {
      setErrorMsg('无法获取通知列表，请确认登录状态和后端服务连接');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const handleMarkRead = async (id: string) => {
    setErrorMsg('');
    try {
      await markStudentMessageRead(id);
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, isRead: true } : m)));
    } catch (err: any) {
      setErrorMsg(err?.message || '标记已读失败');
    }
  };

  const handleMarkAllRead = async () => {
    setErrorMsg('');
    try {
      await markAllStudentMessagesRead();
      setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
    } catch (err: any) {
      setErrorMsg(err?.message || '全部已读失败');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden pb-24">
      <header className="bg-white px-6 py-4 shadow-sm border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell size={20} className="text-blue-600" />
          <h1 className="text-xl font-bold text-slate-900">公告与消息</h1>
        </div>
        <button
          onClick={() => void handleMarkAllRead()}
          className="flex items-center gap-1 text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100"
        >
          <CheckCheck size={14} /> 全部已读
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3">
            {errorMsg}
          </div>
        )}
        {loading ? (
          <div className="bg-white p-8 rounded-2xl text-center text-sm text-slate-400">正在加载通知...</div>
        ) : messages.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center text-sm text-slate-400 border border-dashed border-slate-200">
            暂无公告或消息通知
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`bg-white p-4 rounded-2xl border transition-all ${
                msg.isRead ? 'border-slate-100' : 'border-l-4 border-l-blue-600 border-blue-100 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-sm font-bold text-slate-900">{msg.sender}</span>
                <span className="text-[11px] text-slate-400">{msg.time}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-2">{msg.content}</p>
              <div className="flex justify-end">
                {msg.isRead ? (
                  <span className="text-[11px] text-slate-400">已读</span>
                ) : (
                  <button
                    onClick={() => void handleMarkRead(msg.id)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    标记已读
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
