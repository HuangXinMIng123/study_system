import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * 用户信息接口
 */
export interface UserInfo {
    id: string;
    username: string;
    role: string;
    name: string;
}

/**
 * LoginPage - 登录页面对象
 * 
 * 封装登录页面的元素和操作:
 * - 登录表单元素
 * - 登录操作
 * - Token和用户信息获取
 * - 登录状态检查
 * 
 * 验证需求: 1.1, 1.2, 1.3
 */
export class LoginPage extends BasePage {
    // 元素选择器
    private readonly usernameInput = 'input[placeholder="请输入用户名"]';
    private readonly passwordInput = 'input[placeholder="请输入密码"]';
    private readonly loginButton = 'button[type="submit"], button:has-text("登录"), button:has-text("Login")';
    private readonly errorMessage = '.error-message, .error, [role="alert"], .alert-error';

    /**
     * 执行登录操作
     * @param username - 用户名
     * @param password - 密码
     */
    async login(username: string, password: string): Promise<void> {
        // 验证输入参数
        if (!username || !password) {
            throw new Error('Username and password are required');
        }

        // 填充用户名
        await this.fill(this.usernameInput, username);

        // 填充密码
        await this.fill(this.passwordInput, password);

        // 点击登录按钮
        await this.click(this.loginButton);

        // 等待导航完成或错误消息出现
        await Promise.race([
            this.page.waitForURL('**/dashboard', { timeout: 10000 }).catch(() => { }),
            this.page.waitForSelector(this.errorMessage, { timeout: 5000 }).catch(() => { }),
            this.page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => { })
        ]);
    }

    /**
     * 从localStorage获取认证token
     * @returns token字符串，如果不存在则返回null
     */
    async getToken(): Promise<string | null> {
        try {
            const token = await this.page.evaluate(() => {
                // 教师系统使用 teacher_token 作为键名
                // 也尝试其他可能的token键名作为后备
                const tokenKeys = ['teacher_token', 'token', 'authToken', 'access_token', 'accessToken', 'jwt', 'bearerToken'];

                for (const key of tokenKeys) {
                    const value = localStorage.getItem(key);
                    if (value && value.trim()) {
                        return value.trim();
                    }
                }

                return null;
            });
            return token;
        } catch {
            return null;
        }
    }

    /**
     * 从localStorage获取用户信息
     * @returns 用户信息对象，如果不存在则返回null
     */
    async getUserInfo(): Promise<UserInfo | null> {
        try {
            const userInfoStr = await this.page.evaluate(() => {
                // 教师系统使用 teacher_info 作为键名
                // 也尝试其他可能的用户信息键名作为后备
                const userKeys = ['teacher_info', 'userInfo', 'user', 'currentUser', 'userData', 'profile'];

                for (const key of userKeys) {
                    const value = localStorage.getItem(key);
                    if (value && value.trim()) {
                        return value.trim();
                    }
                }

                return null;
            });

            if (!userInfoStr) {
                return null;
            }

            const userInfo = JSON.parse(userInfoStr);

            // 验证必需字段
            if (!userInfo.id || !userInfo.username) {
                return null;
            }

            return {
                id: String(userInfo.id),
                username: String(userInfo.username),
                role: String(userInfo.role || ''),
                name: String(userInfo.name || userInfo.displayName || userInfo.username)
            };
        } catch {
            return null;
        }
    }

    /**
     * 检查用户是否已登录
     * 通过检查token和用户信息是否存在来判断
     * @returns 是否已登录
     */
    async isLoggedIn(): Promise<boolean> {
        const token = await this.getToken();
        const userInfo = await this.getUserInfo();

        return token !== null && userInfo !== null;
    }

    /**
     * 检查登录是否成功
     * 通过检查当前URL是否为仪表板页面来判断
     * @returns 登录是否成功
     */
    async isLoginSuccessful(): Promise<boolean> {
        const currentUrl = this.page.url();
        return currentUrl.includes('/dashboard') || currentUrl.includes('/home');
    }

    /**
     * 获取登录错误消息
     * @returns 登录错误消息，如果没有错误则返回null
     */
    async getLoginError(): Promise<string | null> {
        return await this.getErrorMessage({ timeout: 3000 });
    }

    /**
     * 登出操作
     * 清除localStorage中的认证信息
     */
    async logout(): Promise<void> {
        await this.page.evaluate(() => {
            // 清除所有可能的认证相关键
            const keysToRemove = [
                'teacher_token', 'teacher_info',  // 教师系统特定的键
                'token', 'authToken', 'access_token', 'accessToken', 'jwt', 'bearerToken',
                'userInfo', 'user', 'currentUser', 'userData', 'profile',
                'refreshToken', 'sessionId', 'loginTime'
            ];

            keysToRemove.forEach(key => {
                localStorage.removeItem(key);
            });

            // 也清除sessionStorage中的认证信息
            keysToRemove.forEach(key => {
                sessionStorage.removeItem(key);
            });
        });
    }
}
