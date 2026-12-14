import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';

interface LoginProps {
  onLoginSuccess?: () => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    studentId: '',
    password: '',
    remember: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: formData.studentId,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (data.code === 200 && data.data) {
        const user = data.data;
        if (!user.token) {
          setError('服务端未返回有效登录令牌，请联系任课教师检查认证配置');
          return;
        }
        const userRole = String(user.role || '').toUpperCase();
        if (userRole && userRole !== 'STUDENT') {
          setError('当前入口仅限学生账号登录');
          return;
        }
        localStorage.setItem('student_token', user.token);
        localStorage.setItem(
          'student_info',
          JSON.stringify({
            id: user.id,
            name: user.realName || user.username,
            studentId: user.username,
            role: userRole.toLowerCase(),
          })
        );

        if (onLoginSuccess) {
          onLoginSuccess();
        }
      } else {
        setError(data.message || '登录失败，请检查账号和密码是否正确');
      }
    } catch (err) {
      setError('网络请求失败，请确认教学后端服务(端口8081)已正常运行');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  return (
    <div className="login-glass-stage min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      <div className="glass-bubble-orb glass-bubble-orb-a" aria-hidden="true" />
      <div className="glass-bubble-orb glass-bubble-orb-b" aria-hidden="true" />

      <div className="glass-login-card p-8 rounded-2xl shadow-xl w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-white shadow-md">
            <GraduationCap size={32} />
          </div>
          <h1 className="text-xl font-bold text-slate-900">一种大学生创新课程数字化教学管理系统</h1>
          <p className="text-sm text-slate-500 mt-1">学生学习端 · 选课与作业平台</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">学生账号 / 学号</label>
            <input
              type="text"
              name="studentId"
              value={formData.studentId}
              onChange={handleChange}
              placeholder="请输入账号或学号"
              required
              className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">登录密码</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="请输入密码"
              required
              className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="remember"
                checked={formData.remember}
                onChange={handleChange}
                className="cursor-pointer"
              />
              记住登录状态
            </label>
            <span>忘记密码请联系任课教师重置</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 shadow-md"
          >
            {loading ? '正在验证...' : '登录系统'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-400">大学生创新课程数字化管理系统 V1.0</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
