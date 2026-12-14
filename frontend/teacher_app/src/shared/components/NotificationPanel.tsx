/**
 * @file shared/components/NotificationPanel.tsx
 * @description 右上角通知铃铛下拉面板组件
 * @lastModified 2026-04-06
 */
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMessages, markMessageAsRead, markAllMessagesAsRead, getUnreadCount } from '../api';
import type { Message, UnreadCount } from '../api';
import MaterialIcon from './MaterialIcon';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  /** 外部刷新信号 */
  onUnreadChange?: (count: UnreadCount) => void;
}

/* ------------------------------------------------------------------ */
/*  图标映射                                                            */
/* ------------------------------------------------------------------ */
function getIcon(msg: Message) {
  if (msg.type === 'qa') return { icon: 'quiz', bg: 'bg-blue-50 text-blue-600' };
  if (msg.type === 'student') return { icon: 'assignment_add', bg: 'bg-indigo-50 text-[#3B5BDB]' };
  if (msg.content?.includes('批改') || msg.content?.includes('AI'))
    return { icon: 'smart_toy', bg: 'bg-purple-50 text-purple-600' };
  return { icon: 'campaign', bg: 'bg-orange-50 text-orange-500' };
}

const NotificationPanel: React.FC<NotificationPanelProps> = ({
  open,
  onClose,
  anchorRef,
  onUnreadChange,
}) => {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  /* ---------- 加载最新消息 ---------- */
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [msgs, counts] = await Promise.allSettled([
          getMessages(),
          getUnreadCount(),
        ]);
        if (cancelled) return;
        if (msgs.status === 'fulfilled') {
          // 取最新 5 条未读
          const unreadMsgs = msgs.value.filter((m) => !m.isRead).slice(0, 5);
          setMessages(unreadMsgs.length ? unreadMsgs : msgs.value.slice(0, 5));
        }
        if (counts.status === 'fulfilled' && onUnreadChange) {
          onUnreadChange(counts.value);
        }
      } catch {
        /* 静默 */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  /* ---------- 点击外部关闭 ---------- */
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open, onClose, anchorRef]);

  /* ---------- 操作 ---------- */
  const handleMarkAllRead = async () => {
    try {
      await markAllMessagesAsRead();
      setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
      onUnreadChange?.({ total: 0, system: 0, student: 0, qa: 0 });
    } catch {
      /* 失败静默 */
    }
  };

  const handleClickMessage = async (msg: Message) => {
    if (!msg.isRead) {
      try {
        await markMessageAsRead(msg.id);
      } catch { /* */ }
    }
    onClose();
    navigate('/messages');
  };

  const handleViewAll = () => {
    onClose();
    navigate('/messages');
  };

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className="absolute top-full right-0 mt-2 w-[380px] bg-white rounded-2xl shadow-2xl border border-[#DEE2E6] z-50 overflow-hidden"
      style={{ animation: 'fadeSlideDown 0.2s ease-out' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#F1F3F5]">
        <div className="flex items-center gap-2">
          <MaterialIcon name="notifications" className="text-[#3B5BDB] text-xl" />
          <h3 className="text-[#212529] text-base font-bold">通知</h3>
        </div>
        <button
          onClick={handleMarkAllRead}
          className="text-xs font-medium text-[#3B5BDB] hover:text-[#2c44a8] transition-colors flex items-center gap-1"
        >
          <MaterialIcon name="done_all" className="text-[14px]" />
          全部已读
        </button>
      </div>

      {/* Messages */}
      <div className="max-h-[360px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-[#3B5BDB]" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[#868E96]">
            <MaterialIcon name="notifications_off" className="text-4xl mb-2 text-gray-300" />
            <p className="text-sm">暂无新通知</p>
          </div>
        ) : (
          messages.map((msg) => {
            const { icon, bg } = getIcon(msg);
            return (
              <button
                key={msg.id}
                onClick={() => handleClickMessage(msg)}
                className={`w-full flex items-start gap-3 px-5 py-3.5 hover:bg-[#F8F9FA] transition-colors text-left border-b border-[#F1F3F5] last:border-b-0 ${
                  !msg.isRead ? 'bg-blue-50/30' : ''
                }`}
              >
                {/* Icon */}
                <div
                  className={`flex items-center justify-center rounded-full shrink-0 w-9 h-9 mt-0.5 ${bg}`}
                >
                  <MaterialIcon name={icon} className="text-lg" />
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#212529] truncate leading-snug">
                    {msg.sender}
                  </p>
                  <p className="text-xs text-[#868E96] line-clamp-2 mt-0.5 leading-relaxed">
                    {msg.content}
                  </p>
                  <span className="text-[10px] text-gray-400 mt-1 inline-block">{msg.time}</span>
                </div>

                {/* Unread badge */}
                {!msg.isRead && (
                  <div className="shrink-0 mt-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#3B5BDB]" />
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-[#F1F3F5]">
        <button
          onClick={handleViewAll}
          className="w-full py-3.5 text-sm font-bold text-[#3B5BDB] hover:bg-[#F8F9FA] transition-colors flex items-center justify-center gap-1"
        >
          查看全部消息
          <MaterialIcon name="arrow_forward" className="text-[16px]" />
        </button>
      </div>

      {/* Inline animation keyframe */}
      <style>{`
        @keyframes fadeSlideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default NotificationPanel;
