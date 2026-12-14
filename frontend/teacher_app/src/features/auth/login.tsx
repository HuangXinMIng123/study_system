/**
 * @file features/auth/login.tsx
 * @description 教师端身份认证登录页（采用有限度玻璃拟态面板与柔和装饰气泡）
 */
import React from 'react';
import { useLogin } from './useLogin';

const Login: React.FC = () => {
  const {
    username,
    setUsername,
    password,
    setPassword,
    error,
    loading,
    handleSubmit,
  } = useLogin();

  return (
    <div className="login-glass-stage min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      <div className="glass-bubble-orb glass-bubble-orb-a" aria-hidden="true" />
      <div className="glass-bubble-orb glass-bubble-orb-b" aria-hidden="true" />

      <div className="glass-login-card p-8 rounded-2xl shadow-xl w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#3B5BDB] rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/20">
            <span className="text-white text-2xl font-bold">教</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111118]">教师登录</h1>
          <p className="text-gray-500 mt-2 text-sm">一种大学生创新课程数字化教学管理系统</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">教师账号</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB] outline-none"
              placeholder="请输入教师账号"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">登录密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#3B5BDB]/30 focus:border-[#3B5BDB] outline-none"
              placeholder="请输入密码"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3B5BDB] text-white py-3 rounded-lg font-medium hover:bg-[#2c44a8] transition-colors disabled:opacity-50 shadow-md"
          >
            {loading ? '正在验证身份...' : '登录工作台'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
