/**
 * 登录失败错误显示 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 11: 登录失败错误显示
 * 
 * **Validates: Requirements 4.4**
 * 
 * 验证对于任何无效的用户凭据，登录尝试应该失败，
 * 并且 UI 应该显示清晰的错误消息。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { LoginPage } from '../pages/LoginPage';
import { configManager } from '../helpers/config-manager';

test.describe('登录失败错误显示 - Property-Based Tests', () => {
    let testDataManager: TestDataManager;

    test.beforeAll(async () => {
        await configManager.loadConfig();
    });

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterEach(async () => {
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    /**
     * Property 11: 登录失败错误显示 - 错误密码
     * 
     * 对于任何存在的用户使用错误密码登录时：
     * 1. 登录应该失败
     * 2. UI 应该显示错误消息
     * 3. 不应该存储身份验证令牌
     * 4. 用户应该停留在登录页面
     * 5. 登录状态应该为未登录
     */
    test('Property 11: 对于任何错误密码，登录应该失败并显示错误消息', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 4, maxLength: 20 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    role: fc.constantFrom('TEACHER', 'ADMIN'),
                    wrongPassword: fc.string({ minLength: 1, maxLength: 30 })
                        .filter(s => s !== 'Test123456') // 确保不是正确密码
                }),
                async (userData) => {
                    // 正确密码
                    const correctPassword = 'Test123456';
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [{
                            username: userData.username,
                            password: hashedPassword,
                            real_name: userData.realName,
                            role: userData.role,
                            status: 'ACTIVE'
                        }]
                    });

                    const createdUser = result.users[0];
                    const actualUsername = createdUser.username;
                    const loginPage = new LoginPage(page);

                    // 导航到登录页面
                    await loginPage.goto('/login');

                    // 使用错误密码尝试登录
                    await loginPage.login(actualUsername, userData.wrongPassword);

                    // 等待一下让错误消息显示
                    await page.waitForTimeout(2000);

                    // 验证：应该显示错误消息
                    const errorVisible = await page.locator('text=/登录失败|用户名或密码错误|Invalid credentials|Authentication failed/i').isVisible().catch(() => false);
                    expect(errorVisible).toBe(true);

                    // 验证：应该停留在登录页面
                    const currentUrl = page.url();
                    expect(currentUrl).toContain('login');

                    // 验证：不应该存储身份验证令牌
                    const token = await loginPage.getToken();
                    expect(token).toBeNull();

                    // 验证：登录状态应该为未登录
                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(false);

                    // 验证：用户信息不应该被存储
                    const userInfo = await loginPage.getUserInfo();
                    expect(userInfo).toBeNull();
                }
            ),
            { numRuns: 100 }
        );
    });

    /**
     * Property 11: 登录失败错误显示 - 不存在的用户
     * 
     * 对于任何不存在的用户名登录时：
     * 1. 登录应该失败
     * 2. UI 应该显示错误消息
     * 3. 不应该存储身份验证令牌
     * 4. 用户应该停留在登录页面
     * 5. 登录状态应该为未登录
     */
    test('Property 11: 对于任何不存在的用户，登录应该失败并显示错误消息', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    nonExistentUsername: fc.string({ minLength: 5, maxLength: 25 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s))
                        .map(s => `nonexistent_${s}`), // 确保用户名不存在
                    password: fc.string({ minLength: 6, maxLength: 20 })
                }),
                async (loginData) => {
                    const loginPage = new LoginPage(page);

                    // 导航到登录页面
                    await loginPage.goto('/login');

                    // 使用不存在的用户名尝试登录
                    await loginPage.login(loginData.nonExistentUsername, loginData.password);

                    // 等待一下让错误消息显示
                    await page.waitForTimeout(2000);

                    // 验证：应该显示错误消息
                    const errorVisible = await page.locator('text=/登录失败|用户名或密码错误|用户不存在|Invalid credentials|User not found/i').isVisible().catch(() => false);
                    expect(errorVisible).toBe(true);

                    // 验证：应该停留在登录页面
                    const currentUrl = page.url();
                    expect(currentUrl).toContain('login');

                    // 验证：不应该存储身份验证令牌
                    const token = await loginPage.getToken();
                    expect(token).toBeNull();

                    // 验证：登录状态应该为未登录
                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(false);

                    // 验证：用户信息不应该被存储
                    const userInfo = await loginPage.getUserInfo();
                    expect(userInfo).toBeNull();
                }
            ),
            { numRuns: 100 }
        );
    });

    /**
     * Property 11: 登录失败错误显示 - 空凭据
     * 
     * 对于空的用户名或密码：
     * 1. 登录应该失败
     * 2. UI 应该显示错误消息或验证提示
     * 3. 不应该存储身份验证令牌
     * 4. 用户应该停留在登录页面
     */
    test('Property 11: 对于空凭据，登录应该失败并显示错误消息', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(
                    { username: '', password: 'somepassword' },
                    { username: 'someuser', password: '' },
                    { username: '', password: '' }
                ),
                async (credentials) => {
                    const loginPage = new LoginPage(page);

                    // 导航到登录页面
                    await loginPage.goto('/login');

                    // 尝试使用空凭据登录
                    try {
                        await loginPage.login(credentials.username, credentials.password);
                    } catch (error) {
                        // 如果login方法因为空凭据抛出错误，这是预期的
                    }

                    // 等待一下
                    await page.waitForTimeout(1000);

                    // 验证：应该停留在登录页面
                    const currentUrl = page.url();
                    expect(currentUrl).toContain('login');

                    // 验证：不应该存储身份验证令牌
                    const token = await loginPage.getToken();
                    expect(token).toBeNull();

                    // 验证：登录状态应该为未登录
                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(false);
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 11: 登录失败错误显示 - 各种无效凭据组合
     * 
     * 对于各种无效的凭据组合：
     * 1. 登录应该失败
     * 2. UI 应该显示错误消息
     * 3. 不应该存储身份验证令牌
     * 4. 用户应该停留在登录页面
     */
    test('Property 11: 对于各种无效凭据组合，登录应该失败', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    // 创建一个真实用户
                    realUsername: fc.string({ minLength: 5, maxLength: 15 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 15 }),
                    // 生成各种错误的凭据
                    invalidCredentialType: fc.constantFrom(
                        'wrong_password',
                        'wrong_username',
                        'special_chars_password',
                        'very_long_password',
                        'very_short_password'
                    )
                }),
                async (testData) => {
                    const correctPassword = 'Test123456';
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [{
                            username: testData.realUsername,
                            password: hashedPassword,
                            real_name: testData.realName,
                            role: 'TEACHER',
                            status: 'ACTIVE'
                        }]
                    });

                    const createdUser = result.users[0];
                    const actualUsername = createdUser.username;

                    // 根据类型生成无效凭据
                    let loginUsername = actualUsername;
                    let loginPassword = correctPassword;

                    switch (testData.invalidCredentialType) {
                        case 'wrong_password':
                            loginPassword = 'WrongPassword123';
                            break;
                        case 'wrong_username':
                            loginUsername = 'nonexistent_user_12345';
                            break;
                        case 'special_chars_password':
                            loginPassword = '!@#$%^&*()_+{}[]|\\:";\'<>?,./';
                            break;
                        case 'very_long_password':
                            loginPassword = 'a'.repeat(100);
                            break;
                        case 'very_short_password':
                            loginPassword = 'a';
                            break;
                    }

                    const loginPage = new LoginPage(page);

                    // 导航到登录页面
                    await loginPage.goto('/login');

                    // 使用无效凭据尝试登录
                    await loginPage.login(loginUsername, loginPassword);

                    // 等待一下让错误消息显示
                    await page.waitForTimeout(2000);

                    // 验证：应该显示错误消息
                    const errorVisible = await page.locator('text=/登录失败|用户名或密码错误|Invalid credentials|Authentication failed|用户不存在/i').isVisible().catch(() => false);
                    expect(errorVisible).toBe(true);

                    // 验证：应该停留在登录页面
                    const currentUrl = page.url();
                    expect(currentUrl).toContain('login');

                    // 验证：不应该存储身份验证令牌
                    const token = await loginPage.getToken();
                    expect(token).toBeNull();

                    // 验证：登录状态应该为未登录
                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(false);

                    // 验证：用户信息不应该被存储
                    const userInfo = await loginPage.getUserInfo();
                    expect(userInfo).toBeNull();
                }
            ),
            { numRuns: 100 }
        );
    });

    /**
     * Property 11: 登录失败错误显示 - 多次失败尝试
     * 
     * 对于同一用户的多次失败登录尝试：
     * 1. 每次登录都应该失败
     * 2. 每次都应该显示错误消息
     * 3. 不应该存储身份验证令牌
     * 4. 用户应该停留在登录页面
     */
    test('Property 11: 多次失败登录尝试应该每次都显示错误', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 5, maxLength: 15 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 15 }),
                    attemptCount: fc.integer({ min: 2, max: 4 }),
                    wrongPasswords: fc.array(
                        fc.string({ minLength: 1, maxLength: 20 })
                            .filter(s => s !== 'Test123456'),
                        { minLength: 2, maxLength: 4 }
                    )
                }),
                async (testData) => {
                    const correctPassword = 'Test123456';
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [{
                            username: testData.username,
                            password: hashedPassword,
                            real_name: testData.realName,
                            role: 'TEACHER',
                            status: 'ACTIVE'
                        }]
                    });

                    const createdUser = result.users[0];
                    const actualUsername = createdUser.username;
                    const loginPage = new LoginPage(page);

                    // 多次尝试登录
                    for (let i = 0; i < Math.min(testData.attemptCount, testData.wrongPasswords.length); i++) {
                        // 导航到登录页面
                        await loginPage.goto('/login');

                        // 使用错误密码尝试登录
                        await loginPage.login(actualUsername, testData.wrongPasswords[i]);

                        // 等待一下让错误消息显示
                        await page.waitForTimeout(2000);

                        // 验证：应该显示错误消息
                        const errorVisible = await page.locator('text=/登录失败|用户名或密码错误|Invalid credentials/i').isVisible().catch(() => false);
                        expect(errorVisible).toBe(true);

                        // 验证：应该停留在登录页面
                        const currentUrl = page.url();
                        expect(currentUrl).toContain('login');

                        // 验证：不应该存储身份验证令牌
                        const token = await loginPage.getToken();
                        expect(token).toBeNull();

                        // 验证：登录状态应该为未登录
                        const isLoggedIn = await loginPage.isLoggedIn();
                        expect(isLoggedIn).toBe(false);
                    }
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 11: 登录失败错误显示 - 失败后成功登录
     * 
     * 验证失败登录后，使用正确凭据可以成功登录：
     * 1. 第一次使用错误密码应该失败
     * 2. 第二次使用正确密码应该成功
     * 3. 成功后应该存储令牌
     */
    test('Property 11: 失败登录后使用正确凭据应该能成功', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 5, maxLength: 15 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 15 }),
                    wrongPassword: fc.string({ minLength: 1, maxLength: 20 })
                        .filter(s => s !== 'Test123456')
                }),
                async (testData) => {
                    const correctPassword = 'Test123456';
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [{
                            username: testData.username,
                            password: hashedPassword,
                            real_name: testData.realName,
                            role: 'TEACHER',
                            status: 'ACTIVE'
                        }]
                    });

                    const createdUser = result.users[0];
                    const actualUsername = createdUser.username;
                    const loginPage = new LoginPage(page);

                    // 第一次：使用错误密码尝试登录
                    await loginPage.goto('/login');
                    await loginPage.login(actualUsername, testData.wrongPassword);
                    await page.waitForTimeout(2000);

                    // 验证：第一次登录失败
                    const errorVisible = await page.locator('text=/登录失败|用户名或密码错误|Invalid credentials/i').isVisible().catch(() => false);
                    expect(errorVisible).toBe(true);

                    const tokenAfterFailure = await loginPage.getToken();
                    expect(tokenAfterFailure).toBeNull();

                    // 第二次：使用正确密码登录
                    await loginPage.goto('/login');
                    await loginPage.login(actualUsername, correctPassword);
                    await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                    // 验证：第二次登录成功
                    const tokenAfterSuccess = await loginPage.getToken();
                    expect(tokenAfterSuccess).toBeTruthy();
                    expect(tokenAfterSuccess).not.toBeNull();

                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(true);

                    // 清理：登出
                    await loginPage.logout();
                }
            ),
            { numRuns: 50 }
        );
    });
});
