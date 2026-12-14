import React from 'react';
import type { Course } from '@/shared/api';
import { MaterialIcon } from '@/shared/components';
import { GRADIENTS } from './useCourseList';

interface TimetableGridProps {
  courses: Course[];
  semester: string;
}

const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 7];
const WEEK_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const TIME_SLOTS = [
  { start: '08:00', end: '09:50', label: '1-2', time: '08:00-09:50' },
  { start: '10:00', end: '11:50', label: '3-4', time: '10:00-11:50' },
  { start: '14:00', end: '15:50', label: '5-6', time: '14:00-15:50' },
  { start: '16:00', end: '17:50', label: '7-8', time: '16:00-17:50' },
  { start: '19:00', end: '20:50', label: '9-10', time: '19:00-20:50' },
];

/**
 * 周课表网格视图：按星期与节次映射展示教师在授课程及上课地点。
 */
export const TimetableGrid: React.FC<TimetableGridProps> = ({ courses, semester }) => {
  const getCourseInSlot = (day: number, slotStart: string) =>
    courses.find((c) => c.weekDay === day && c.startTime && c.startTime.startsWith(slotStart.substring(0, 2)));

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 overflow-hidden border border-white mx-2">
      <div className="bg-gradient-to-r from-[#3B5BDB] to-[#40A9FF] py-3 px-6 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 p-2 opacity-10"><MaterialIcon name="auto_stories" className="text-[40px]" /></div>
        <h2 className="text-white text-base font-black tracking-widest relative z-10">{semester} 课程安排</h2>
      </div>

      <div className="overflow-x-auto no-scrollbar">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-[100px_repeat(7,1fr)] bg-gray-50/80 border-b border-gray-100">
            <div className="p-2 flex flex-col items-center justify-center border-r border-gray-100">
              <span className="text-[9px] font-black text-gray-400 tracking-widest uppercase">节次</span>
            </div>
            {WEEK_LABELS.map((day, idx) => (
              <div
                key={day}
                className={`p-2 text-center text-xs font-black text-[#111118] border-r border-gray-100 last:border-r-0 ${new Date().getDay() === (idx + 1) % 7 ? 'text-[#3B5BDB] bg-blue-50/50' : ''}`}
              >
                {day}
              </div>
            ))}
          </div>

          {TIME_SLOTS.map((slot) => (
            <div key={slot.label} className="grid grid-cols-[100px_repeat(7,1fr)] border-b border-gray-50 last:border-b-0 group">
              <div className="p-2 flex flex-col items-center justify-center bg-gray-50/30 border-r border-gray-100 group-hover:bg-white transition-colors">
                <span className="text-[11px] font-black text-[#111118] mb-0.5">第 {slot.label} 节</span>
                <span className="text-[9px] text-[#616289] font-bold opacity-60">{slot.time}</span>
              </div>

              {WEEK_DAYS.map((day) => {
                const course = getCourseInSlot(day, slot.start);
                const visualIndex = course ? Math.abs(Number(course.id || 0)) % GRADIENTS.length : 0;
                const gradient = course ? (GRADIENTS[visualIndex] ?? 'from-blue-500 to-indigo-600') : '';
                const isDraft = course?.status === 'draft';

                return (
                  <div key={day} className="p-1.5 border-r border-gray-50 last:border-r-0 min-h-[100px] flex items-stretch">
                    {course ? (
                      <div className={`w-full rounded-xl p-2.5 bg-gradient-to-br ${gradient} text-white shadow-lg shadow-blue-500/10 flex flex-col justify-between hover:scale-[1.02] hover:shadow-xl transition-all cursor-pointer relative overflow-hidden`}>
                        <div className="absolute top-0 right-0 p-1 opacity-20"><MaterialIcon name="school" className="text-[16px]" /></div>
                        <div className="space-y-0.5">
                          <h4 className="font-black text-[11px] leading-tight line-clamp-2">{course.name}</h4>
                          {isDraft && <span className="inline-block px-1 py-0.5 bg-black/20 rounded text-[8px] font-black uppercase">草稿</span>}
                        </div>
                        <div className="mt-auto">
                          <div className="flex items-center gap-1 text-[9px] font-bold opacity-90">
                            <MaterialIcon name="location_on" className="text-[12px]" />
                            <span className="truncate">{course.classroom || '未定'}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full bg-gray-50/10 rounded-xl border border-dashed border-gray-100 border-[1.5px] hover:bg-gray-50 transition-colors"></div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="p-2 bg-gray-50 text-center border-t border-gray-100">
        <p className="text-[9px] text-gray-400 font-bold tracking-widest uppercase">© 2026 一种大学生创新课程数字化教学管理系统</p>
      </div>
    </div>
  );
};

export default TimetableGrid;
