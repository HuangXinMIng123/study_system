/**
 * 教师端全局 HTTP 请求客户端：统一注入 Bearer JWT 令牌、超时保护及 401/业务异常拦截
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api';
const REQUEST_TIMEOUT = 30000;

type ApiRequestOptions = RequestInit & {
  auth?: boolean;
};

function getTeacherToken(): string | null {
  return localStorage.getItem('teacher_token');
}

function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = REQUEST_TIMEOUT): Promise<Response> {
  return Promise.race([
    fetch(url, options),
    new Promise<Response>((_, reject) => setTimeout(() => reject(new Error('请求超时，请检查网络连接')), timeout)),
  ]);
}

async function request<T>(url: string, options?: ApiRequestOptions): Promise<T> {
  try {
    const token = getTeacherToken();
    const authEnabled = options?.auth !== false;

    const response = await fetchWithTimeout(`${API_BASE_URL}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(authEnabled && token ? { Authorization: `Bearer ${token}` } : {}),
        ...options?.headers,
      },
    });

    const text = await response.text().catch(() => '');
    let parsed: any = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
    }

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('teacher_token');
        localStorage.removeItem('token');
        window.location.hash = '#/login';
      }
      const errMsg = parsed?.message || text || response.statusText;
      throw new Error(errMsg || `请求失败 (${response.status})`);
    }

    if (parsed && typeof parsed === 'object' && parsed.code !== undefined) {
      if (parsed.code === 200 || parsed.code === 0) {
        return parsed.data as T;
      }
      throw new Error(parsed.message || '请求处理失败');
    }

    return (parsed ?? {}) as T;
  } catch (error) {
    console.error('API request failed:', url, error);
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      throw new Error('无法连接教学服务，请确认后端端口 8081 已正常启动');
    }
    throw error;
  }
}

export { API_BASE_URL, getTeacherToken, request };
export type { ApiRequestOptions };
