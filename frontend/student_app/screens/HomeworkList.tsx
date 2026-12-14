import React, { useState, useEffect, useCallback } from 'react';
import { Bell, ArrowRight, CheckCircle2, Clock, Send } from 'lucide-react';
import { fetchHomework, submitStudentHomework, HomeworkData } from '@/shared/api';
import { ScreenName } from '../types';

interface Props {
  onNavigate: (screen: ScreenName, params?: any) => void;
  initialTab?: 'pending' | 'graded';
  selectedHomeworkId?: string;
}

export const HomeworkList: React.FC<Props> = ({ onNavigate, initialTab = 'pending', selectedHomeworkId }) => {
  const [activeTab, setActiveTab] = useState<'pending' | 'graded'>(initialTab);
  const [homeworkList, setHomeworkList] = useState<HomeworkData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeHomework, setActiveHomework] = useState<HomeworkData | null>(null);
  const [answerContent, setAnswerContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadHomework = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const data = await fetchHomework();
    if (data) {
      setHomeworkList(data);
    } else {
      setLoadError('无法获取作业列表，请确认登录状态和教学服务连接');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    void loadHomework();
  }, [loadHomework]);

  useEffect(() => {
    if (selectedHomeworkId && homeworkList.length > 0) {
      const matched = homeworkList.find((item) => String(item.id) === String(selectedHomeworkId));
      if (matched) {
        setActiveHomework(matched);
        setAnswerContent(matched.submittedContent || '');
      }
    }
  }, [selectedHomeworkId, homeworkList]);

  const openModal = (hw: HomeworkData) => {
    setErrorMsg('');
    setActiveHomework(hw);
    setAnswerContent(hw.submittedContent || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHomework) return;
    if (!answerContent.trim()) {
      setErrorMsg('请填写作业作答内容');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await submitStudentHomework(activeHomework.id, answerContent.trim());
      setActiveHomework(null);
      setAnswerContent('');
      setActiveTab('graded');
      await loadHomework();
    } catch (err: any) {
      setErrorMsg(err?.message || '提交失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingList = homeworkList.filter((h) => h.status === 'pending');
  const submittedOrGradedList = homeworkList.filter((h) => h.status === 'graded' || h.status === 'submitted');
  const filteredHomework = activeTab === 'pending' ? pendingList : submittedOrGradedList;

  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden pb-24">
      <header className="bg-white/90 backdrop-blur px-4 pt-6 pb-3 sticky top-0 z-10 border-b border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <div className="w-10" />
          <h1 className="text-xl font-bold text-slate-900">作业与成绩</h1>
          <button
            onClick={() => onNavigate('Notifications')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-600"
            title="消息通知"
          >
            <Bell size={20} />
          </button>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-full">
          <button
            className={`flex-1 py-1.5 rounded-full text-sm font-medium transition-all ${
              activeTab === 'pending' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'
            }`}
            onClick={() => setActiveTab('pending')}
          >
            待完成 ({pendingList.length})
          </button>
          <button
            className={`flex-1 py-1.5 rounded-full text-sm font-medium transition-all ${
              activeTab === 'graded' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'
            }`}
            onClick={() => setActiveTab('graded')}
          >
            已提交与批改 ({submittedOrGradedList.length})
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="bg-white p-8 rounded-2xl text-center text-sm text-slate-400">正在加载作业数据...</div>
        ) : loadError ? (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6 text-center space-y-3">
            <p className="text-xs font-medium">{loadError}</p>
            <button
              onClick={() => void loadHomework()}
              className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              重新加载
            </button>
          </div>
        ) : filteredHomework.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center text-sm text-slate-400 border border-dashed border-slate-200">
            {activeTab === 'pending' ? '暂无待提交作业' : '暂无已提交作业记录'}
          </div>
        ) : (
          filteredHomework.map((hw) => (
            <div key={hw.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex justify-between items-start mb-3">
                <div className="flex gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      hw.status === 'pending' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    {hw.status === 'pending' ? <Clock size={20} /> : <CheckCircle2 size={20} />}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 leading-tight mb-1">{hw.title}</h3>
                    <p className="text-xs font-medium text-slate-500">{hw.course}</p>
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded text-[10px] font-bold shrink-0 ${
                    hw.status === 'graded'
                      ? 'bg-emerald-50 text-emerald-700'
                      : hw.status === 'submitted'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-red-50 text-red-600'
                  }`}
                >
                  {hw.status === 'graded' ? '已批改' : hw.status === 'submitted' ? '待批改' : hw.deadline}
                </span>
              </div>

              {hw.description && (
                <p className="text-xs text-slate-600 mb-3 line-clamp-2">{hw.description}</p>
              )}

              {hw.status === 'graded' && (
                <div className="flex items-center gap-4 mb-3 bg-slate-50 p-3 rounded-xl">
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 mb-1">教师评分</p>
                    <p className="text-xl font-bold text-slate-900">
                      {hw.score ?? '--'}
                      <span className="text-sm text-slate-400 font-normal">/{hw.totalScore}</span>
                    </p>
                  </div>
                  <div className="flex-[2]">
                    <p className="text-xs text-slate-500 mb-1">教师评语</p>
                    <p className="text-xs font-medium text-slate-700 line-clamp-2">
                      {hw.feedback || '已阅'}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                {hw.status === 'pending' ? (
                  <button
                    onClick={() => openModal(hw)}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-full text-sm font-semibold transition-all active:scale-95"
                  >
                    作答提交 <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    onClick={() => openModal(hw)}
                    className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1"
                  >
                    {hw.status === 'submitted' ? '查看或修改作答' : '查看详情与评语'} <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </main>

      {activeHomework && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900">{activeHomework.title}</h2>
              <p className="text-xs text-slate-500 mt-1">
                {activeHomework.course} · 满分 {activeHomework.totalScore} 分 · 截止 {activeHomework.deadline}
              </p>
            </div>

            {activeHomework.description && (
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed">
                {activeHomework.description}
              </div>
            )}

            {activeHomework.status === 'graded' ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-50 p-4 text-sm text-slate-700 space-y-1.5">
                  <p>得分：<span className="font-bold text-emerald-700">{activeHomework.score}/{activeHomework.totalScore}</span></p>
                  <p>评语：<span className="font-medium">{activeHomework.feedback || '已阅'}</span></p>
                  {activeHomework.gradeTime && <p className="text-xs text-slate-500">批改时间：{activeHomework.gradeTime}</p>}
                </div>
                <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600 whitespace-pre-wrap">
                  <p className="font-bold text-slate-800 mb-1">我的作答内容：</p>
                  {activeHomework.submittedContent || '无文本内容'}
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">作业作答内容</label>
                <textarea
                  rows={5}
                  value={answerContent}
                  onChange={(e) => setAnswerContent(e.target.value)}
                  placeholder="请输入案例分析或实验作业作答内容..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{errorMsg}</p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveHomework(null);
                  onNavigate('HomeworkList');
                }}
                className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-700"
              >
                返回列表
              </button>
              {activeHomework.status !== 'graded' && (
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Send size={15} /> {submitting ? '提交中...' : '确认提交'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
