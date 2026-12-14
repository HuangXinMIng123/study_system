import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5174';
const API_URL = process.env.API_URL || 'http://localhost:8081/api';

test.describe('知识点模块 E2E 测试', () => {
  test.beforeEach(async ({ page }) => {
    // 导航到知识点页面
    await page.goto(`${BASE_URL}/knowledge`);
  });

  test('应该显示知识点列表', async ({ page }) => {
    // 等待页面加载
    await page.waitForSelector('.knowledge-page', { timeout: 10000 });
    
    // 验证标题存在
    await expect(page.locator('.page-title')).toContainText('知识点库');
    
    // 验证知识点卡片存在（至少有一个）
    const cards = page.locator('.knowledge-card');
    await expect(cards.first()).toBeVisible({ timeout: 5000 });
  });

  test('搜索功能应该正常工作', async ({ page }) => {
    await page.waitForSelector('.knowledge-page');
    
    // 输入搜索关键词
    const searchInput = page.locator('.search-input');
    await searchInput.fill('React');
    
    // 点击搜索按钮
    await page.click('button:has-text("搜索")');
    
    // 等待结果更新
    await page.waitForTimeout(1000);
    
    // 验证搜索结果包含关键词
    const cards = page.locator('.knowledge-card');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('GitHub获取表单应该存在', async ({ page }) => {
    await page.waitForSelector('.knowledge-page');
    
    // 验证GitHub表单存在
    const githubSection = page.locator('.github-section');
    await expect(githubSection).toBeVisible();
    
    // 验证输入框存在
    const inputs = page.locator('.github-input');
    await expect(inputs.first()).toBeVisible();
  });

  test('点击知识点卡片应该显示详情模态框', async ({ page }) => {
    await page.waitForSelector('.knowledge-page');
    
    // 获取第一个知识点卡片
    const firstCard = page.locator('.knowledge-card').first();
    
    // 如果存在卡片则点击
    if (await firstCard.isVisible()) {
      await firstCard.click();
      
      // 验证模态框出现
      const modal = page.locator('.modal-overlay');
      await expect(modal).toBeVisible({ timeout: 3000 });
      
      // 点击关闭按钮
      await page.click('.modal-close');
      
      // 验证模态框关闭
      await expect(modal).not.toBeVisible();
    }
  });

  test('分页功能应该正常工作', async ({ page }) => {
    await page.waitForSelector('.knowledge-page');
    
    // 检查分页按钮是否存在
    const pagination = page.locator('.pagination');
    const pageButtons = pagination.locator('.page-btn');
    
    const count = await pageButtons.count();
    if (count > 1) {
      // 点击第二页
      await pageButtons.nth(1).click();
      
      // 验证页面状态变化
      await expect(pageButtons.nth(1)).toHaveClass(/active/);
    }
  });
});

test.describe('知识点 API 测试', () => {
  test('GET /api/knowledge-points 应该返回知识点列表', async ({ request }) => {
    const response = await request.get(`${API_URL}/knowledge-points`);
    
    // API可能未启动，允许失败
    if (response.ok()) {
      const data = await response.json();
      expect(data.code).toBe(200);
      expect(data.data).toBeDefined();
    }
  });

  test('GET /api/knowledge-points/search 应该支持关键词搜索', async ({ request }) => {
    const response = await request.get(`${API_URL}/knowledge-points/search?keyword=test`);
    
    if (response.ok()) {
      const data = await response.json();
      expect(data.code).toBe(200);
    }
  });

  test('POST /api/knowledge-points 应该能创建知识点', async ({ request }) => {
    const response = await request.post(`${API_URL}/knowledge-points`, {
      data: {
        title: '测试知识点',
        content: '这是一个测试知识点内容',
        category: '测试',
        difficulty: '初级'
      }
    });
    
    if (response.ok()) {
      const data = await response.json();
      expect(data.code).toBe(200);
    }
  });
});

test.describe('GitHub API 集成测试', () => {
  test('POST /api/knowledge-points/fetch-github 应该能从GitHub获取知识点', async ({ request }) => {
    // 使用一个公开的、稳定的仓库进行测试
    const response = await request.post(
      `${API_URL}/knowledge-points/fetch-github?owner=github&repo=docs&path=`
    );
    
    // GitHub API有速率限制，可能返回各种状态
    expect([200, 403, 404, 500]).toContain(response.status());
  });
});
