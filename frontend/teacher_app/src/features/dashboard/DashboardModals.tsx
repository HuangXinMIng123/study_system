import React from 'react';
import { AssignHomeworkModal, Modal } from '@/shared/components';
import CourseFormModal, { type CourseFormValues } from '../courses/CourseFormModal';

interface TaskFormValues {
  title: string;
  description: string;
  deadline: string;
  priority: 'high' | 'medium' | 'low';
}

interface SemesterFormValues {
  semesterName: string;
  startDate: string;
  totalWeeks: number;
}

interface DashboardModalsProps {
  showCreateCourse: boolean;
  onCloseCreateCourse: () => void;
  courseForm: CourseFormValues;
  onChangeCourseForm: (next: CourseFormValues) => void;
  onCreateCourse: () => void | Promise<void>;

  showAddTask: boolean;
  onCloseAddTask: () => void;
  taskForm: TaskFormValues;
  onChangeTaskForm: (next: TaskFormValues) => void;
  onAddTask: () => void | Promise<void>;

  showSemesterConfig: boolean;
  onCloseSemesterConfig: () => void;
  semesterForm: SemesterFormValues;
  onChangeSemesterForm: (next: SemesterFormValues) => void;
  onSaveSemester: () => void | Promise<void>;

  showAssignment: boolean;
  onCloseAssignment: () => void;
  onPublishAssignment: (data: {
    courseId: number;
    title: string;
    description: string;
    deadline: string;
    totalScore: number;
  }) => Promise<void>;
  assignmentCourses: { id: number; name: string }[];
}

/**
 * 教师工作台业务弹窗聚合组件：复用了通用创建课程与发布作业表单，保持工作台视图简洁。
 */
export const DashboardModals: React.FC<DashboardModalsProps> = ({
  showCreateCourse,
  onCloseCreateCourse,
  courseForm,
  onChangeCourseForm,
  onCreateCourse,
  showAddTask,
  onCloseAddTask,
  taskForm,
  onChangeTaskForm,
  onAddTask,
  showSemesterConfig,
  onCloseSemesterConfig,
  semesterForm,
  onChangeSemesterForm,
  onSaveSemester,
  showAssignment,
  onCloseAssignment,
  onPublishAssignment,
  assignmentCourses,
}) => {
  return (
    <>
      <CourseFormModal
        isOpen={showCreateCourse}
        onClose={onCloseCreateCourse}
        title="创建课程"
        submitLabel="创建课程"
        showScheduleFields={true}
        formValues={courseForm}
        onChange={onChangeCourseForm}
        onSubmit={onCreateCourse}
      />

      <Modal isOpen={showAddTask} onClose={onCloseAddTask} title="添加待办任务">
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">任务标题 *</label>
            <input
              type="text"
              value={taskForm.title}
              onChange={(e) => onChangeTaskForm({ ...taskForm, title: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              placeholder="输入任务标题"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">任务描述</label>
            <input
              type="text"
              value={taskForm.description}
              onChange={(e) => onChangeTaskForm({ ...taskForm, description: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              placeholder="关联课程或备注"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">截止时间</label>
              <input
                type="datetime-local"
                value={taskForm.deadline}
                onChange={(e) => onChangeTaskForm({ ...taskForm, deadline: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">优先级</label>
              <select
                value={taskForm.priority}
                onChange={(e) => onChangeTaskForm({ ...taskForm, priority: e.target.value as TaskFormValues['priority'] })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              >
                <option value="high">高</option>
                <option value="medium">中</option>
                <option value="low">低</option>
              </select>
            </div>
          </div>
          <button
            onClick={onAddTask}
            className="w-full py-2.5 bg-[#3B5BDB] text-white rounded-lg font-bold hover:bg-[#2c44a8] transition-colors"
          >
            添加任务
          </button>
        </div>
      </Modal>

      <Modal isOpen={showSemesterConfig} onClose={onCloseSemesterConfig} title="配置学期信息">
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">学期名称 *</label>
            <input
              type="text"
              value={semesterForm.semesterName}
              onChange={(e) => onChangeSemesterForm({ ...semesterForm, semesterName: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              placeholder="如: 2025-2026春季学期"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开学日期 *</label>
              <input
                type="date"
                value={semesterForm.startDate}
                onChange={(e) => onChangeSemesterForm({ ...semesterForm, startDate: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">总周数</label>
              <input
                type="number"
                value={semesterForm.totalWeeks}
                onChange={(e) => onChangeSemesterForm({ ...semesterForm, totalWeeks: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB]"
                min={1}
                max={30}
              />
            </div>
          </div>
          <button
            onClick={onSaveSemester}
            className="w-full py-2.5 bg-[#3B5BDB] text-white rounded-lg font-bold hover:bg-[#2c44a8] transition-colors"
          >
            保存学期配置
          </button>
        </div>
      </Modal>

      <AssignHomeworkModal
        isOpen={showAssignment}
        onClose={onCloseAssignment}
        onConfirm={onPublishAssignment}
        courses={assignmentCourses}
      />
    </>
  );
};

export default DashboardModals;
