import React from 'react';
import type { Course } from '@/shared/api';
import { MaterialIcon } from '@/shared/components';
import { GRADIENTS, ICONS } from './useCourseList';

interface CourseCardProps {
  course: Course;
  status: 'active' | 'draft' | 'completed';
  onOpenHomework: (courseId: number) => void;
  onEdit: (course: Course) => void;
  onArchive: (e: React.MouseEvent, id: number, name: string) => void;
  onDelete: (e: React.MouseEvent, id: number, name: string) => void;
}

/**
 * 教师端单门创新课程信息卡片：展示学期、排课时间、选课人数及作业/归档/编辑入口。
 */
export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  status,
  onOpenHomework,
  onEdit,
  onArchive,
  onDelete,
}) => {
  const isActive = status === 'active';
  const isDraft = status === 'draft';
  const visualIndex = Math.abs(Number(course.id || 0)) % GRADIENTS.length;
  const gradient = (isActive || isDraft) ? (GRADIENTS[visualIndex] ?? 'from-blue-500 to-indigo-600') : 'from-gray-300 to-gray-400';
  const icon = ICONS[Math.abs(Number(course.id || 0)) % ICONS.length] ?? 'code';

  return (
    <div className="group bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col gap-4 relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${gradient}`}></div>

      <div className="flex items-start gap-3">
        <div className={`size-11 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 shadow-lg shadow-gray-200`}>
          <MaterialIcon name={icon} className="text-white text-xl opacity-90" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h3 className="font-black text-[#111118] text-base truncate group-hover:text-[#3B5BDB] transition-colors">{course.name}</h3>
          </div>
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${isDraft ? 'bg-orange-50 text-orange-600' : isActive ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
            {isDraft ? '草稿' : isActive ? '进行中' : '已结课'}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 text-[11px] font-bold text-[#616289]">
        <div className="flex items-center gap-2"><MaterialIcon name="calendar_month" className="text-sm opacity-50" /> {course.semester}</div>
        <div className="flex items-center gap-2"><MaterialIcon name="schedule" className="text-sm opacity-50" /> 周{course.weekDay} {course.startTime}-{course.endTime}</div>
        <div className="flex items-center gap-2"><MaterialIcon name="location_on" className="text-sm opacity-50" /> {course.classroom || '未设置'}</div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-50 mt-auto">
        <div className="flex items-center gap-4 text-[#616289]">
          <div className="flex items-center gap-1"><MaterialIcon name="group" className="text-sm" /> {course.studentCount || 0}</div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onOpenHomework(course.id)} className="p-2 text-[#3B5BDB] hover:bg-blue-50 rounded-lg transition-colors" title="课程作业">
            <MaterialIcon name="assignment" className="text-xl" />
          </button>
          {isActive && (
            <button onClick={(e) => onArchive(e, course.id, course.name)} className="p-2 text-orange-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors" title="结课归档">
              <MaterialIcon name="inventory_2" className="text-xl" />
            </button>
          )}
          <button onClick={() => onEdit(course)} className="p-2 text-gray-400 hover:text-[#3B5BDB] hover:bg-blue-50 rounded-lg transition-colors" title="编辑课程">
            <MaterialIcon name="edit" className="text-xl" />
          </button>
          <button onClick={(e) => onDelete(e, course.id, course.name)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="删除课程">
            <MaterialIcon name="delete" className="text-xl" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CourseCard;
