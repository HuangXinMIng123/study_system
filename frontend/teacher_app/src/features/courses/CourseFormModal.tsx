import React from 'react';
import { Modal } from '@/shared/components';

export interface CourseFormValues {
  name: string;
  semester: string;
  courseCode: string;
  courseType: string;
  totalHours: number;
  weekDay: number;
  startTime: string;
  endTime: string;
  classroom: string;
}

export const DEFAULT_COURSE_FORM: CourseFormValues = {
  name: '',
  semester: '2025-2026春季',
  courseCode: '',
  courseType: '理论课',
  totalHours: 48,
  weekDay: 1,
  startTime: '08:00',
  endTime: '09:40',
  classroom: '',
};

export const WEEKDAY_LABELS = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];

interface CourseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  submitLabel: string;
  submitting?: boolean;
  showScheduleFields?: boolean;
  formValues: CourseFormValues;
  onChange: (nextValues: CourseFormValues) => void;
  onSubmit: () => void | Promise<void>;
}

/**
 * 课程创建与编辑共享表单弹窗：供工作台与课程管理页复用，保持排课与学时参数口径一致。
 */
export const CourseFormModal: React.FC<CourseFormModalProps> = ({
  isOpen,
  onClose,
  title,
  submitLabel,
  submitting = false,
  showScheduleFields = true,
  formValues,
  onChange,
  onSubmit,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">课程名称 *</label>
          <input
            type="text"
            value={formValues.name}
            onChange={(e) => onChange({ ...formValues, name: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
            placeholder="如: 大学生创新工程实践"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">学期 *</label>
            <input
              type="text"
              value={formValues.semester}
              onChange={(e) => onChange({ ...formValues, semester: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              placeholder="如: 2025-2026春季"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">课程代码</label>
            <input
              type="text"
              value={formValues.courseCode}
              onChange={(e) => onChange({ ...formValues, courseCode: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              placeholder="如: INNO101"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">课程类型</label>
            <select
              value={formValues.courseType}
              onChange={(e) => onChange({ ...formValues, courseType: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
            >
              <option value="理论课">理论课</option>
              <option value="实验课">实验课</option>
              <option value="实训课">实训课</option>
              <option value="通识课">通识课</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">总学时</label>
            <input
              type="number"
              value={formValues.totalHours}
              onChange={(e) => onChange({ ...formValues, totalHours: Number(e.target.value) })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
            />
          </div>
        </div>

        {showScheduleFields && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">上课星期</label>
                <select
                  value={formValues.weekDay}
                  onChange={(e) => onChange({ ...formValues, weekDay: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>{WEEKDAY_LABELS[d]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
                <input
                  type="time"
                  value={formValues.startTime}
                  onChange={(e) => onChange({ ...formValues, startTime: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
                <input
                  type="time"
                  value={formValues.endTime}
                  onChange={(e) => onChange({ ...formValues, endTime: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">教室</label>
              <input
                type="text"
                value={formValues.classroom}
                onChange={(e) => onChange({ ...formValues, classroom: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
                placeholder="如: 创新实验楼 A301"
              />
            </div>
          </>
        )}

        <button
          onClick={onSubmit}
          disabled={submitting}
          className="w-full py-2.5 bg-[#3B5BDB] text-white rounded-lg font-bold hover:bg-[#2c44a8] transition-colors disabled:opacity-60"
        >
          {submitting ? '保存中...' : submitLabel}
        </button>
      </div>
    </Modal>
  );
};

export default CourseFormModal;
