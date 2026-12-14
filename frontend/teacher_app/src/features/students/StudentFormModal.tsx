import React from 'react';
import type { Student } from '@/shared/api';
import { MaterialIcon } from '@/shared/components';
import type { StudentFormValues } from './useStudentRoster';

interface StudentFormModalProps {
  isOpen: boolean;
  editingStudent: Student | null;
  courseId: number | null;
  formData: StudentFormValues;
  onChange: (nextValues: StudentFormValues) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void | Promise<void>;
}

/**
 * 学生档案新建与编辑弹窗：修改模式锁定学号主键，支持可选课程直导。
 */
export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  isOpen,
  editingStudent,
  courseId,
  formData,
  onChange,
  onClose,
  onSubmit,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[60]">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <MaterialIcon name="badge" className="text-[#3B5BDB]" />
            {editingStudent ? '修改学生档案' : (courseId ? '新建档案并导入本班' : '新增学生档案')}
          </h2>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">学号 *</label>
              <input
                type="text"
                required
                disabled={!!editingStudent}
                value={formData.studentId}
                onChange={(e) => onChange({ ...formData, studentId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/50 outline-none disabled:bg-gray-100 disabled:text-gray-500"
                placeholder="如: 20240001"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">学生姓名 *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => onChange({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/50 outline-none"
                placeholder="真实姓名"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">自然班级</label>
              <input
                type="text"
                value={formData.className}
                onChange={(e) => onChange({ ...formData, className: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/50 outline-none"
                placeholder="如: 计科2班"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">所属专业</label>
              <input
                type="text"
                value={formData.major}
                onChange={(e) => onChange({ ...formData, major: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/50 outline-none"
                placeholder="如: 软件工程"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">年级级别</label>
              <input
                type="text"
                value={formData.grade}
                onChange={(e) => onChange({ ...formData, grade: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/50 outline-none"
                placeholder="如: 24级"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-50 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-200 font-bold text-gray-600 rounded-lg hover:bg-gray-100 transition-all"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#3B5BDB] font-bold text-white rounded-lg hover:bg-[#2c44a8] shadow-md transition-all active:scale-95"
            >
              {editingStudent ? '保存修改' : '确认添加'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentFormModal;
