/**
 * @file shared/components/AssignHomeworkModal.tsx
 * @description 用途：通用的发布作业弹窗组件
 * @lastModified 2026-04-12
 */
import React, { useState, useEffect } from 'react';
import Modal from './modal';

interface AssignHomeworkModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (data: {
        courseId: number;
        title: string;
        description: string;
        deadline: string;
        totalScore: number;
    }) => Promise<void>;
    courses: { id: number; name: string }[];
    initialCourseId?: number | null;
}

const AssignHomeworkModal: React.FC<AssignHomeworkModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    courses,
    initialCourseId
}) => {
    const [formData, setFormData] = useState({
        courseId: initialCourseId || courses?.[0]?.id || 0,
        title: '',
        description: '',
        deadline: '',
        totalScore: 100
    });
    const [submitting, setSubmitting] = useState(false);

    // 当初始课程ID改变或弹窗打开时更新
    useEffect(() => {
        if (isOpen) {
            setFormData(prev => ({
                ...prev,
                courseId: initialCourseId || courses?.[0]?.id || prev.courseId,
                title: '',
                description: '',
                deadline: '',
                totalScore: 100
            }));
        }
    }, [isOpen, initialCourseId, courses]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.courseId) return alert('请选择课程');
        if (!formData.title) return alert('请填写作业标题');

        setSubmitting(true);
        try {
            await onConfirm(formData);
            onClose();
        } catch (error) {
            // 错误处理由调用方或全局拦截器处理，这里仅停止加载状态
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="发布新作业" width="550px">
            <form onSubmit={handleSubmit} className="space-y-5">
                {/* 课程选择 */}
                {!initialCourseId && (
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">目标课程 *</label>
                        <select
                            required
                            value={formData.courseId}
                            onChange={(e) => setFormData({ ...formData, courseId: Number(e.target.value) })}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#3B5BDB]/20 outline-none transition-all"
                        >
                            <option value={0} disabled>请选择课程</option>
                            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                )}

                {/* 标题 */}
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">作业标题 *</label>
                    <input
                        type="text"
                        required
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#3B5BDB]/20 outline-none transition-all placeholder:text-gray-400"
                        placeholder="例如：第一章 线性代数基础练习"
                    />
                </div>

                {/* 描述 */}
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">作业描述</label>
                    <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#3B5BDB]/20 outline-none transition-all placeholder:text-gray-400 min-h-[100px]"
                        placeholder="请输入作业的具体要求或说明..."
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    {/* 截止时间 */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">截止日期</label>
                        <input
                            type="datetime-local"
                            value={formData.deadline}
                            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#3B5BDB]/20 outline-none transition-all"
                        />
                    </div>

                    {/* 总分 */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">满分分值</label>
                        <input
                            type="number"
                            value={formData.totalScore}
                            onChange={(e) => setFormData({ ...formData, totalScore: Number(e.target.value) })}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#3B5BDB]/20 outline-none transition-all"
                            min={0}
                        />
                    </div>
                </div>

                {/* 底部按钮 */}
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-50">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 border border-gray-200 font-bold text-gray-600 rounded-xl hover:bg-gray-100 transition-all active:scale-95"
                    >
                        取消
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="px-8 py-2.5 bg-[#3B5BDB] font-bold text-white rounded-xl hover:bg-[#2c44a8] shadow-lg shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center min-w-[120px]"
                    >
                        {submitting ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                                发布中...
                            </>
                        ) : '确认发布'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default AssignHomeworkModal;
