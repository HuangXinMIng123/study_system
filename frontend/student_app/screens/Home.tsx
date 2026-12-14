import React, { useEffect, useState } from 'react';
import { Bell, Search, MapPin, Clock, Book, BarChart3, CheckCircle2, ChevronRight, TrendingUp } from 'lucide-react';
import { fetchCourses, fetchTodos, fetchProfile, CourseData, TodoData, ProfileData } from '@/shared/api';
import { ScreenName } from '../types';

interface Props {
  onNavigate: (screen: ScreenName, params?: any) => void;
}

export const Home: React.FC<Props> = ({ onNavigate }) => {
  const storedInfo = localStorage.getItem('student_info');
  const parsedInfo = storedInfo ? JSON.parse(storedInfo) : null;

  const [courses, setCourses] = useState<CourseData[]>([]);
  const [todos, setTodos] = useState<TodoData[]>([]);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCourses('enrolled'), fetchTodos(), fetchProfile()])
      .then(([coursesRes, todosRes, profileRes]) => {
        if (!active) return;
        if (coursesRes) setCourses(coursesRes);
        if (todosRes) setTodos(todosRes);
        if (profileRes) setProfile(profileRes);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const displayName = profile?.name || parsedInfo?.name || '同学';
  const enrolledCount = profile?.stats.enrolledCourses ?? courses.length;
  const submittedCount = profile?.stats.submittedHomework ?? 0;
  const averageScore = profile?.stats.averageScore ?? 0;

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar pb-24 bg-slate-50">
      <header className="glass-header sticky top-0 z-20 bg-white/80 backdrop-blur-md px-6 py-4 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-50 p-2 rounded-xl text-blue-600">
              <Book size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-none">数字教学系统</h1>
              <p className="text-xs text-slate-500 font-medium mt-1">欢迎回来，{displayName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('CourseList')}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors"
              title="查找选课"
            >
              <Search size={20} />
            </button>
            <button
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors relative"
              onClick={() => onNavigate('Notifications')}
              title="系统消息"
            >
              <Bell size={20} />
            </button>
            <button
              onClick={() => onNavigate('Profile')}
              className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-sm"
              title="个人中心"
            >
              {displayName.charAt(0)}
            </button>
          </div>
        </div>
      </header>

      <div className="p-6 space-y-8">
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">我的在修课程</h2>
            <button
              className="text-sm font-medium text-blue-600"
              onClick={() => onNavigate('CourseList')}
            >
              选课中心 <ChevronRight size={14} className="inline" />
            </button>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-400 border border-slate-100">
              正在加载课程信息...
            </div>
          ) : courses.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-dashed border-slate-200 space-y-3">
              <p className="text-sm text-slate-500">当前暂未选修任何课程</p>
              <button
                onClick={() => onNavigate('CourseList')}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl"
              >
                前往选课
              </button>
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-4 -mx-6 px-6 snap-x">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="snap-center min-w-[290px] bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 cursor-pointer"
                  onClick={() => onNavigate('CourseList')}
                >
                  <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex justify-between items-center">
                    <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded">{course.code}</span>
                    <span className="text-xs font-medium opacity-90">{course.semester}</span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base line-clamp-1">{course.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">{course.professor}</p>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Clock size={12} /> {course.time}</span>
                      <span className="flex items-center gap-1"><MapPin size={12} /> {course.room}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>作业完成度</span>
                        <span className="font-bold text-blue-600">{course.progress}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${course.progress}%` }} />
                      </div>
                    </div>

                    <button
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate('HomeworkList');
                      }}
                    >
                      <Book size={16} /> 查看课程作业
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 mb-4">待办作业提醒</h2>
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            {todos.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-400">当前所有课程作业均已提交</div>
            ) : (
              todos.map((todo, idx) => (
                <div
                  key={todo.id}
                  className={`p-4 flex items-center gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                    idx !== todos.length - 1 ? 'border-b border-slate-50' : ''
                  }`}
                  onClick={() => onNavigate('HomeworkList')}
                >
                  <div className="w-5 h-5 rounded-full border-2 border-blue-400 flex items-center justify-center shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{todo.title}</p>
                    <p className="text-xs text-slate-500 truncate">{todo.subtitle} · 截止 {todo.deadline}</p>
                  </div>
                  {todo.urgent && (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-red-50 text-red-600 border border-red-100 shrink-0">
                      <Clock size={12} /> 临近截止
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="grid grid-cols-3 gap-3">
          <button
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-2 hover:border-blue-200 transition-colors"
            onClick={() => onNavigate('CourseList')}
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Book size={20} />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-900">选课管理</p>
              <p className="text-[10px] text-slate-500">{enrolledCount} 门已选</p>
            </div>
          </button>

          <button
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-2 hover:border-indigo-200 transition-colors relative"
            onClick={() => onNavigate('HomeworkList')}
          >
            {todos.length > 0 && <div className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />}
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CheckCircle2 size={20} />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-900">作业任务</p>
              <p className="text-[10px] text-slate-500">{todos.length} 项待交</p>
            </div>
          </button>

          <button
            className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-2 hover:border-emerald-200 transition-colors"
            onClick={() => onNavigate('Profile')}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <BarChart3 size={20} />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-900">个人中心</p>
              <p className="text-[10px] text-slate-500">学习概览</p>
            </div>
          </button>
        </section>

        <section className="hero-glass-banner relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-xl shadow-blue-200">
          <div className="glass-bubble glass-bubble-a" aria-hidden="true" />
          <div className="glass-bubble glass-bubble-b" aria-hidden="true" />
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-blue-100 text-sm font-medium mb-1">创新课程学习概况</p>
                <h3 className="text-3xl font-bold tracking-tight">已交 {submittedCount} 次作业</h3>
              </div>
              <div className="bg-white/20 backdrop-blur-sm p-2 rounded-lg">
                <TrendingUp size={20} className="text-white" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15">
              <div>
                <p className="text-xs text-blue-100">已批改平均成绩</p>
                <p className="text-lg font-bold mt-0.5">{averageScore > 0 ? `${averageScore} 分` : '暂无评分'}</p>
              </div>
              <div>
                <p className="text-xs text-blue-100">当前待提交作业</p>
                <p className="text-lg font-bold mt-0.5">{todos.length} 项</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
