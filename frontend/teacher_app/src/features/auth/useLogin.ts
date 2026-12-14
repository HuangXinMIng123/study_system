import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '@/shared/api';

export function useLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await login(username, password);
      if (!response.token) {
        setError('服务端未签发有效身份令牌，请稍后重试');
        return;
      }

      const normalizedRole = (response.role || '').toUpperCase();
      if (normalizedRole !== 'TEACHER') {
        setError('当前系统仅开放教师端登录，请使用教师账号');
        return;
      }

      localStorage.setItem('teacher_token', response.token);
      localStorage.setItem('token', response.token);
      localStorage.setItem('teacher_realName', response.realName || '');
      localStorage.setItem('teacher_userId', String(response.id ?? ''));
      localStorage.setItem('teacher_role', normalizedRole);
      navigate('/dashboard');
    } catch {
      setError('用户名或密码错误');
    } finally {
      setLoading(false);
    }
  };

  return {
    username,
    setUsername,
    password,
    setPassword,
    error,
    loading,
    handleSubmit,
  };
}
