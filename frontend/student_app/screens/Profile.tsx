import React, { useEffect, useState } from 'react';
import { BookOpen, FileText, Bell, ChevronRight, LogOut } from 'lucide-react';
import { fetchProfile, fetchWeeklyStats, ProfileData, WeeklyStatData } from '@/shared/api';
import { ScreenName } from '../types';
import { BarChart as ReChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts';

interface Props {
  onNavigate: (screen: ScreenName) => void;
}

export const Profile: React.FC<Props> = ({ onNavigate }) => {
  const storedInfo = localStorage.getItem('student_info');
  const parsedInfo = storedInfo ? JSON.parse(storedInfo) : null;

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [weeklyData, setWeeklyData] = useState<WeeklyStatData[]>([]);

  useEffect(() => {
    fetchProfile().then((data) => {
      if (data) setProfile(data);
    });
    fetchWeeklyStats().then((data) => {
      if (data) setWeeklyData(data);
    });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('student_token');
    localStorage.removeItem('student_info');
    window.location.reload();
  };

  const name = profile?.name || parsedInfo?.name || '学生用户';
  const studentId = profile?.studentId || parsedInfo?.studentId || '-';
  const major = profile?.major || '计算机科学与技术';
  const year = profile?.year || '2023级';

  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-y-auto no-scrollbar pb-24">
      <div className="bg-white pb-6 pt-4 px-4 rounded-b-[2rem] shadow-sm mb-6">
        <div className="flex justify-between items-center mb-6">
          <div className="w-10" />
          <h1 className="text-lg font-bold text-slate-900">个人中心</h1>
          <button
            onClick={handleLogout}
            className="w-10 h-10 rounded-full hover:bg-red-50 flex items-center justify-center text-slate-500 hover:text-red-600"
            title="退出登录"
          >
            <LogOut size={18} />
          </button>
        </div>

        <div className="flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-2xl font-bold flex items-center justify-center shadow-md mb-4">
            {name.charAt(0)}
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-1">{name}</h2>
          <p className="text-slate-500 text-sm mb-3">学号: {studentId}</p>

          <div className="flex gap-2">
            <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-medium text-slate-600">{major}</span>
            <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-medium text-slate-600">{year}</span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-3 divide-x divide-slate-100">
          <div className="text-center px-2">
            <p className="text-xl font-bold text-slate-900">{profile?.stats.enrolledCourses ?? 0}</p>
            <p className="text-[11px] text-slate-400 font-bold">已选课程</p>
          </div>
          <div className="text-center px-2">
            <p className="text-xl font-bold text-slate-900">{profile?.stats.submittedHomework ?? 0}</p>
            <p className="text-[11px] text-slate-400 font-bold">已交作业</p>
          </div>
          <div className="text-center px-2">
            <p className="text-xl font-bold text-blue-600">
              {profile?.stats.averageScore ? profile.stats.averageScore : '--'}
            </p>
            <p className="text-[11px] text-slate-400 font-bold">平均成绩</p>
          </div>
        </div>
      </div>

      <div className="px-4 mb-6">
        <div className="bg-white p-4 rounded-xl border border-slate-100">
          <h3 className="font-bold text-slate-900 mb-4 text-sm">作业提交频次统计</h3>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ReChart data={weeklyData}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" name="提交次数" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </ReChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="bg-white rounded-2xl overflow-hidden border border-slate-100">
          {[
            { icon: BookOpen, label: '我的课程与选课', screen: 'CourseList' as ScreenName },
            { icon: FileText, label: '作业与成绩查询', screen: 'HomeworkList' as ScreenName },
            { icon: Bell, label: '公告与消息通知', screen: 'Notifications' as ScreenName },
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => onNavigate(item.screen)}
              className="w-full flex items-center justify-between p-4 hover:bg-slate-50 border-b border-slate-50 last:border-0"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500">
                  <item.icon size={18} />
                </div>
                <span className="font-medium text-slate-700">{item.label}</span>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
