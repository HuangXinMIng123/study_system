import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, Clock, MapPin, PlusCircle, MinusCircle, ArrowRight } from 'lucide-react';
import { fetchCourses, enrollCourse, dropCourse, CourseData } from '@/shared/api';
import { ScreenName } from '../types';

interface Props {
  onNavigate: (screen: ScreenName, params?: any) => void;
}

export const CourseList: React.FC<Props> = ({ onNavigate }) => {
  const [filter, setFilter] = useState<'all' | 'enrolled' | 'available'>('all');
  const [courses, setCourses] = useState<CourseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyCourseId, setBusyCourseId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const data = await fetchCourses('all');
    if (data) {
      setCourses(data);
    } else {
      setLoadError('无法获取课程列表，请确认登录状态和教学服务连接');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const handleToggleEnroll = async (course: CourseData) => {
    setFeedback(null);
    setBusyCourseId(course.id);
    try {
      if (course.enrolled) {
        await dropCourse(course.id);
        setFeedback({ type: 'ok', text: `已退选课程《${course.name}》` });
      } else {
        await enrollCourse(course.id);
        setFeedback({ type: 'ok', text: `已成功选修课程《${course.name}》` });
      }
      await loadCourses();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || '选退课操作失败' });
    } finally {
      setBusyCourseId(null);
    }
  };

  const filtered = courses.filter((c) => {
    if (filter === 'enrolled') return c.enrolled;
    if (filter === 'available') return !c.enrolled;
    return true;
  });

  const filterLabels: Record<'all' | 'enrolled' | 'available', string> = {
    all: '全部课程',
    enrolled: '已选课程',
    available: '待选课程',
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden pb-24">
      <header className="bg-white px-6 py-4 shadow-sm z-10 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">课程与选课</h1>
          <span className="text-blue-600 bg-blue-50 px-3 py-1 rounded-lg text-xs font-semibold">
            {courses.filter((c) => c.enrolled).length} 门已选
          </span>
        </div>

        <div className="flex gap-2">
          {(['all', 'enrolled', 'available'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {filterLabels[f]}
            </button>
          ))}
        </div>

        {feedback && (
          <div
            className={`px-3 py-2 rounded-xl text-xs font-medium ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="bg-white p-8 rounded-2xl text-center text-sm text-slate-400">正在加载课程数据...</div>
        ) : loadError ? (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6 text-center space-y-3">
            <p className="text-xs font-medium">{loadError}</p>
            <button
              onClick={() => void loadCourses()}
              className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              重新加载
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center text-sm text-slate-400 border border-dashed border-slate-200">
            当前筛选条件下暂无课程
          </div>
        ) : (
          filtered.map((course) => (
            <div
              key={course.id}
              className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 shrink-0 flex items-center justify-center">
                  <BookOpen size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-bold text-slate-900 truncate">{course.name}</h3>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        course.enrolled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {course.enrolled ? '已选修' : '未选修'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {course.code} · {course.professor} · {course.courseType}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1"><Clock size={12} /> {course.time}</span>
                <span className="flex items-center gap-1"><MapPin size={12} /> {course.room}</span>
              </div>

              {course.enrolled && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">作业完成进度</span>
                    <span className="font-bold text-blue-600">{course.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${course.progress}%` }} />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-50">
                {course.enrolled && (
                  <button
                    onClick={() => onNavigate('HomeworkList')}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-semibold flex items-center gap-1 hover:bg-blue-100"
                  >
                    课程作业 <ArrowRight size={14} />
                  </button>
                )}
                <button
                  disabled={busyCourseId === course.id}
                  onClick={() => void handleToggleEnroll(course)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-60 ${
                    course.enrolled
                      ? 'bg-red-50 text-red-600 hover:bg-red-100'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {course.enrolled ? (
                    <>
                      <MinusCircle size={14} /> 退课
                    </>
                  ) : (
                    <>
                      <PlusCircle size={14} /> 选课
                    </>
                  )}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
