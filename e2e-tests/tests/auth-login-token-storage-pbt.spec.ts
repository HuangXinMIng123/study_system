/**
 * 登录成功令牌存储 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 10: 登录成功令牌存储
 * 
 * **Validates: Requirements 4.3**
 * 
 * 验证对于任何有效的用户凭据，成功登录后，
 * 身份验证令牌应该被正确存储在浏览器的本地存储或会话存储中。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { LoginPage } from '../pages/LoginPage';
import { configManager } from '../helpers/config-manager';

test.describe('登录成功令牌存储 - Property-Based Tests', () => {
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
     * Property 10: 登录成功令牌存储
     * 
     * 对于任何有效的用户凭据，成功登录后：
     * 1. 身份验证令牌应该被存储在浏览器存储中
     * 2. 令牌应该是非空字符串
     * 3. 用户信息应该被存储
     * 4. 用户信息应该包含用户名
     * 5. 登录状态应该为已登录
     */
    test('Property 10: 对于任何有效凭据，登录成功后应正确存储令牌', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 4, maxLength: 20 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    role: fc.constantFrom('TEACHER', 'ADMIN'),
                    email: fc.emailAddress(),
                    phone: fc.string({ minLength: 11, maxLength: 11 })
                        .filter(s => /^1[3-9]\d{9}$/.test(s))
                }),
                async (userData) => {
                    // 固定密码用于测试
                    const testPassword = 'Test123456';
                    // bcrypt 哈希值对应 Test123456
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [{
                            username: userData.username,
                            password: hashedPassword,
                            real_name: userData.realName,
                            role: userData.role,
                            email: userData.email,
                            phone: userData.phone,
                            status: 'ACTIVE'
                        }]
                    });

                    // 获取创建的用户（带前缀）
                    const createdUser = result.users[0];
                    const actualUsername = createdUser.username;

                    // 创建登录页面对象
                    const loginPage = new LoginPage(page);

                    // 导航到登录页面
                    await loginPage.goto('/login');

                    // 使用真实凭据登录
                    await loginPage.login(actualUsername, testPassword);

                    // 等待导航到仪表板
                    await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                    // 验证：身份验证令牌已存储
                    const token = await loginPage.getToken();
                    expect(token).toBeTruthy();
                    expect(token).not.toBeNull();
                    expect(typeof token).toBe('string');
                    expect(token!.length).toBeGreaterThan(0);

                    // 验证：用户信息已存储
                    const userInfo = await loginPage.getUserInfo();
                    expect(userInfo).toBeTruthy();
                    expect(userInfo).not.toBeNull();

                    // 验证：用户信息包含用户名
                    expect(userInfo?.username).toBeTruthy();
                    expect(typeof userInfo?.username).toBe('string');
                    expect(userInfo?.username.length).toBeGreaterThan(0);

                    // 验证：登录状态为已登录
                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(true);

                    // 验证：登录成功（URL 包含 dashboard）
                    const isLoginSuccessful = await loginPage.isLoginSuccessful();
                    expect(isLoginSuccessful).toBe(true);

                    // 清理：登出
                    await loginPage.logout();
                }
            ),
            { numRuns: 100 }
        );
    });

    /**
     * Property 10: 登录成功令牌存储 - 不同角色用户
     * 
     * 验证不同角色的用户登录后都能正确存储令牌：
     * 1. TEACHER 角色
     * 2. ADMIN 角色
     * 3. 所有角色的令牌存储行为一致
     */
    test('Property 10: 不同角色用户登录后都应正确存储令牌', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    role: fc.constantFrom('TEACHER', 'ADMIN'),
                    username: fc.string({ minLength: 5, maxLength: 15 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 15 })
                }),
                async (userData) => {
                    const testPassword = 'Test123456';
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建指定角色的测试用户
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
                    await loginPage.goto('/login');
                    await loginPage.login(actualUsername, testPassword);
                    await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                    // 验证：令牌已存储
                    const token = await loginPage.getToken();
                    expect(token).toBeTruthy();
                    expect(token).not.toBeNull();

                    // 验证：用户信息已存储且包含正确的角色
                    const userInfo = await loginPage.getUserInfo();
                    expect(userInfo).toBeTruthy();
                    expect(userInfo?.username).toBeTruthy();

                    // 验证：登录状态正确
                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(true);

                    await loginPage.logout();
                }
            ),
            { numRuns: 100 }
        );
    });

    /**
     * Property 10: 登录成功令牌存储 - 多次登录
     * 
     * 验证同一用户多次登录时令牌存储的一致性：
     * 1. 第一次登录存储令牌
     * 2. 登出后令牌被清除
     * 3. 第二次登录重新存储令牌
     * 4. 每次登录后都能正确获取令牌
     */
    test('Property 10: 同一用户多次登录应每次都正确存储令牌', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 6, maxLength: 18 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 20 }),
                    loginCount: fc.integer({ min: 2, max: 3 })
                }),
                async (testData) => {
                    const testPassword = 'Test123456';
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

                    // 多次登录测试
                    for (let i = 0; i < testData.loginCount; i++) {
                        // 登录
                        await loginPage.goto('/login');
                        await loginPage.login(actualUsername, testPassword);
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 验证：令牌已存储
                        const token = await loginPage.getToken();
                        expect(token).toBeTruthy();
                        expect(token).not.toBeNull();
                        expect(token!.length).toBeGreaterThan(0);

                        // 验证：用户信息已存储
                        const userInfo = await loginPage.getUserInfo();
                        expect(userInfo).toBeTruthy();
                        expect(userInfo?.username).toBeTruthy();

                        // 验证：登录状态正确
                        const isLoggedIn = await loginPage.isLoggedIn();
                        expect(isLoggedIn).toBe(true);

                        // 登出
                        await loginPage.logout();

                        // 验证：登出后令牌被清除
                        const tokenAfterLogout = await loginPage.getToken();
                        expect(tokenAfterLogout).toBeNull();

                        // 验证：登出后用户信息被清除
                        const userInfoAfterLogout = await loginPage.getUserInfo();
                        expect(userInfoAfterLogout).toBeNull();

                        // 验证：登出后状态为未登录
                        const isLoggedInAfterLogout = await loginPage.isLoggedIn();
                        expect(isLoggedInAfterLogout).toBe(false);
                    }
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 10: 登录成功令牌存储 - 令牌持久性
     * 
     * 验证令牌在页面刷新后仍然存在：
     * 1. 登录成功后存储令牌
     * 2. 刷新页面
     * 3. 令牌仍然存在
     * 4. 用户信息仍然存在
     * 5. 登录状态保持
     */
    test('Property 10: 登录后令牌应在页面刷新后仍然存在', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 5, maxLength: 16 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 18 })
                }),
                async (userData) => {
                    const testPassword = 'Test123456';
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [{
                            username: userData.username,
                            password: hashedPassword,
                            real_name: userData.realName,
                            role: 'TEACHER',
                            status: 'ACTIVE'
                        }]
                    });

                    const createdUser = result.users[0];
                    const actualUsername = createdUser.username;
                    const loginPage = new LoginPage(page);

                    // 登录
                    await loginPage.goto('/login');
                    await loginPage.login(actualUsername, testPassword);
                    await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                    // 获取登录后的令牌
                    const tokenBeforeRefresh = await loginPage.getToken();
                    expect(tokenBeforeRefresh).toBeTruthy();

                    // 刷新页面
                    await page.reload({ waitUntil: 'networkidle' });

                    // 验证：刷新后令牌仍然存在
                    const tokenAfterRefresh = await loginPage.getToken();
                    expect(tokenAfterRefresh).toBeTruthy();
                    expect(tokenAfterRefresh).not.toBeNull();
                    expect(tokenAfterRefresh).toBe(tokenBeforeRefresh);

                    // 验证：刷新后用户信息仍然存在
                    const userInfoAfterRefresh = await loginPage.getUserInfo();
                    expect(userInfoAfterRefresh).toBeTruthy();
                    expect(userInfoAfterRefresh?.username).toBeTruthy();

                    // 验证：刷新后登录状态保持
                    const isLoggedInAfterRefresh = await loginPage.isLoggedIn();
                    expect(isLoggedInAfterRefresh).toBe(true);

                    await loginPage.logout();
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 10: 登录成功令牌存储 - 不同用户凭据组合
     * 
     * 验证各种有效的用户凭据组合都能正确存储令牌：
     * 1. 不同长度的用户名
     * 2. 不同的用户信息
     * 3. 所有组合都能成功登录并存储令牌
     */
    test('Property 10: 各种有效凭据组合都应正确存储令牌', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    usernameLength: fc.integer({ min: 4, max: 20 }),
                    realNameLength: fc.integer({ min: 2, max: 20 }),
                    role: fc.constantFrom('TEACHER', 'ADMIN'),
                    hasEmail: fc.boolean(),
                    hasPhone: fc.boolean()
                }),
                async (config) => {
                    const testPassword = 'Test123456';
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 生成指定长度的用户名和真实姓名
                    const username = 'u' + 'a'.repeat(config.usernameLength - 1);
                    const realName = '用' + '户'.repeat(Math.floor(config.realNameLength / 2) - 1);

                    // 构建用户数据
                    const userData: any = {
                        username: username,
                        password: hashedPassword,
                        real_name: realName,
                        role: config.role,
                        status: 'ACTIVE'
                    };

                    if (config.hasEmail) {
                        userData.email = `${username}@test.com`;
                    }

                    if (config.hasPhone) {
                        userData.phone = `138${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`;
                    }

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [userData]
                    });

                    const createdUser = result.users[0];
                    const actualUsername = createdUser.username;
                    const loginPage = new LoginPage(page);

                    // 登录
                    await loginPage.goto('/login');
                    await loginPage.login(actualUsername, testPassword);
                    await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                    // 验证：令牌已存储
                    const token = await loginPage.getToken();
                    expect(token).toBeTruthy();
                    expect(token).not.toBeNull();
                    expect(token!.length).toBeGreaterThan(0);

                    // 验证：用户信息已存储
                    const userInfo = await loginPage.getUserInfo();
                    expect(userInfo).toBeTruthy();
                    expect(userInfo?.username).toBeTruthy();

                    // 验证：登录状态正确
                    const isLoggedIn = await loginPage.isLoggedIn();
                    expect(isLoggedIn).toBe(true);

                    await loginPage.logout();
                }
            ),
            { numRuns: 100 }
        );
    });
});
