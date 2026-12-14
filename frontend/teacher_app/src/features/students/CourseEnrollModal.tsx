import React from 'react';
import type { Student } from '@/shared/api';
import { MaterialIcon } from '@/shared/components';

interface CourseEnrollModalProps {
  isOpen: boolean;
  enrolling: boolean;
  searchKeyword: string;
  students: Student[];
  onSearchChange: (keyword: string) => void;
  onEnroll: (student: Student) => void | Promise<void>;
  onClose: () => void;
}

/**
 * 课程名册快速导入弹窗：从全局学生档案检索尚未选修当前课程的学生并一键加入。
 */
export const CourseEnrollModal: React.FC<CourseEnrollModalProps> = ({
  isOpen,
  enrolling,
  searchKeyword,
  students,
  onSearchChange,
  onEnroll,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl mx-4 flex flex-col h-[80vh]">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <MaterialIcon name="group_add" className="text-blue-600" />
              导入已建档学生
            </h2>
            <p className="text-xs text-gray-500 mt-1">从全校学生库中筛选尚未加入本课程的学生</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <MaterialIcon name="close" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-100 shrink-0">
          <div className="relative">
            <MaterialIcon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
            <input
              type="text"
              placeholder="全局学号/姓名检索..."
              value={searchKeyword}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#3B5BDB]/20 outline-none transition-shadow"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {enrolling ? (
            <div className="flex justify-center items-center h-full">
              <MaterialIcon name="sync" className="animate-spin text-3xl text-gray-400" />
            </div>
          ) : students.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2">
              {students.map((stu) => (
                <div
                  key={stu.id}
                  className="flex justify-between items-center p-3 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-gray-900 text-sm truncate">{stu.name}</div>
                    <div className="text-xs text-gray-500 flex gap-2 mt-0.5">
                      <span className="bg-gray-100 px-1 rounded">{stu.studentId}</span>
                      <span className="truncate">{stu.className || '无班级'}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onEnroll(stu)}
                    className="shrink-0 ml-3 bg-white border border-gray-200 hover:border-blue-500 hover:text-blue-600 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm"
                  >
                    加入课程
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col justify-center items-center h-full text-gray-400 gap-2">
              <MaterialIcon name="inbox" className="text-4xl" />
              <span className="text-sm font-medium">暂无可加入该课程的学生档案</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseEnrollModal;
