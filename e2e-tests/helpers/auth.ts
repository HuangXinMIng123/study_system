/**
 * 认证辅助工具类
 * 
 * 提供登录、登出、token管理等认证相关功能
 * 需求覆盖: 1.1, 1.2, 1.3, 1.6
 */

import { Page, BrowserContext } from '@playwright/test';

export interface Credentials {
    username: string;
    password: string;
}

export interface UserInfo {
    id: string;
    username: string;
    role: string;
    name: string;
}

export class AuthHelper {
    /**
     * 用户登录
     * @param page 页面对象
     * @param credentials 用户凭证
     */
    static async login(page: Page, credentials: Credentials): Promise<void> {
        await page.goto('/login');
        await page.fill('[data-testid="username-input"]', credentials.username);
        await page.fill('[data-testid="password-input"]', credentials.password);
        await page.click('[data-testid="login-button"]');

        // 等待登录完成，重定向到仪表板
        await page.waitForURL('**/dashboard');
    }

    /**
     * 用户登出
     * @param page 页面对象
     */
    static async logout(page: Page): Promise<void> {
        await page.click('[data-testid="user-menu"]');
        await page.click('[data-testid="logout-button"]');

        // 等待重定向到登录页面
        await page.waitForURL('**/login');
    }

    /**
     * 获取存储的token
     * @param page 页面对象
     * @returns token字符串或null
     */
    static async getStoredToken(page: Page): Promise<string | null> {
        return await page.evaluate(() => {
            return localStorage.getItem('auth_token');
        });
    }

    /**
     * 检查用户是否已认证
     * @param page 页面对象
     * @returns 是否已认证
     */
    static async isAuthenticated(page: Page): Promise<boolean> {
        const token = await this.getStoredToken(page);
        return token !== null && token.length > 0;
    }

    /**
     * 获取用户信息
     * @param page 页面对象
     * @returns 用户信息或null
     */
    static async getUserInfo(page: Page): Promise<UserInfo | null> {
        return await page.evaluate(() => {
            const userInfoStr = localStorage.getItem('user_info');
            return userInfoStr ? JSON.parse(userInfoStr) : null;
        });
    }

    /**
     * 设置认证状态到浏览器上下文
     * @param context 浏览器上下文
     * @param token 认证token
     * @param userInfo 用户信息
     */
    static async setupAuthState(
        context: BrowserContext,
        token: string,
        userInfo: UserInfo
    ): Promise<void> {
        await context.addInitScript(({ token, userInfo }) => {
            localStorage.setItem('auth_token', token);
            localStorage.setItem('user_info', JSON.stringify(userInfo));
        }, { token, userInfo });
    }

    /**
     * 清除认证状态
     * @param context 浏览器上下文
     */
    static async clearAuthState(context: BrowserContext): Promise<void> {
        await context.addInitScript(() => {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user_info');
        });
    }

    /**
     * 验证认证状态的一致性
     * @param page 页面对象
     * @param expectedUsername 期望的用户名
     * @returns 验证结果
     */
    static async verifyAuthState(page: Page, expectedUsername: string): Promise<boolean> {
        const token = await this.getStoredToken(page);
        const userInfo = await this.getUserInfo(page);
        const currentUrl = page.url();

        return !!(
            token &&
            userInfo &&
            userInfo.username === expectedUsername &&
            currentUrl.includes('/dashboard')
        );
    }
}