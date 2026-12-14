import { configManager } from './helpers/config-manager';
import { DatabaseHelper } from './helpers/database';

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    // 只要能连上服务就算通过；不强依赖状态码
    void res.status;
  } finally {
    clearTimeout(timeout);
  }
}

export default async function globalSetup() {
  // 加载 e2e-tests/.env（如果存在）
  await configManager.loadConfig();

  // 1) 数据库可用性检查（避免测试卡死/全局超时）
  if (process.env.SKIP_DB_CHECK !== 'true') {
    const db = new DatabaseHelper();
    await db.connect();
    await db.disconnect();
  }

  // 2) 后端可用性检查（很多 E2E 用例依赖真实 API）
  if (process.env.SKIP_BACKEND_CHECK === 'true') return;

  const backendUrl = (process.env.BACKEND_URL || 'http://localhost:8081').replace(/\/$/, '');
  const apiBase = `${backendUrl}/api`;

  try {
    await fetchWithTimeout(apiBase, 5000);
  } catch (e) {
    throw new Error(
      `后端不可访问：${apiBase}\n` +
        `请先启动后端服务（默认 http://localhost:8081），再运行 E2E。\n` +
        `原始错误: ${e}`
    );
  }
}

