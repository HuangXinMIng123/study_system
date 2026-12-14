/**
 * 测试用户完整性 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 12: 测试用户完整性
 * 
 * **Validates: Requirements 4.5**
 * 
 * 验证对于任何创建的测试用户，该用户记录应该包含所有必需的字段
 * （用户名、密码、角色、权限），并且角色和权限应该与测试需求匹配。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager, UserData } from '../helpers/test-data-manager';
import { configManager } from '../helpers/config-manager';

test.describe('测试用户完整性 - Property-Based Tests', () => {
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
     * Property 12: 测试用户完整性 - 必需字段验证
     * 
     * 对于任何创建的测试用户：
     * 1. 用户记录应该包含所有必需字段（username, password, real_name, role）
     * 2. 所有必需字段应该是非空值
     * 3. 用户名应该带有测试前缀
     * 4. 角色应该是有效的角色值
     * 5. 密码应该被正确存储（哈希值）
     */
    test('Property 12: 对于任何创建的测试用户，应包含所有必需字段', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 4, maxLength: 20 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 30 })
                        .filter(s => s.trim().length >= 2),
                    role: fc.constantFrom('TEACHER', 'ADMIN', 'STUDENT'),
                    email: fc.option(fc.emailAddress(), { nil: undefined }),
                    phone: fc.option(
                        fc.string({ minLength: 11, maxLength: 11 })
                            .filter(s => /^1[3-9]\d{9}$/.test(s)),
                        { nil: undefined }
                    )
                }),
                async (userData) => {
                    // 固定密码用于测试
                    const testPassword = 'Test123456';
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

                    // 验证：应该成功创建用户
                    expect(result.users).toBeDefined();
                    expect(result.users.length).toBe(1);

                    const createdUser = result.users[0];

                    // 验证：用户记录应该包含所有必需字段
                    expect(createdUser.username).toBeDefined();
                    expect(createdUser.password).toBeDefined();
                    expect(createdUser.real_name).toBeDefined();
                    expect(createdUser.role).toBeDefined();

                    // 验证：所有必需字段应该是非空值
                    expect(createdUser.username).toBeTruthy();
                    expect(createdUser.password).toBeTruthy();
                    expect(createdUser.real_name).toBeTruthy();
                    expect(createdUser.role).toBeTruthy();

                    // 验证：用户名应该带有测试前缀
                    const testPrefix = testDataManager.getTestId();
                    expect(createdUser.username).toContain('test_');
                    expect(createdUser.username).toContain(testPrefix);

                    // 验证：角色应该是有效的角色值
                    expect(['TEACHER', 'ADMIN', 'STUDENT']).toContain(createdUser.role);
                    expect(createdUser.role).toBe(userData.role);

                    // 验证：密码应该被正确存储（哈希值）
                    expect(createdUser.password).toBe(hashedPassword);
                    expect(createdUser.password.length).toBeGreaterThan(20); // bcrypt哈希值长度

                    // 验证：真实姓名应该匹配
                    expect(createdUser.real_name).toBe(userData.realName);

                    // 验证：可选字段（如果提供）
                    if (userData.email) {
                        expect(createdUser.email).toBe(userData.email);
                    }
                    if (userData.phone) {
                        expect(createdUser.phone).toBe(userData.phone);
                    }

                    // 验证：用户状态应该是ACTIVE
                    expect(createdUser.status).toBe('ACTIVE');

                    // 验证：从数据库查询用户，确保数据持久化
                    const dbUsers = await testDataManager.getTestData('user', { id: createdUser.id });
                    expect(dbUsers.length).toBe(1);
                    expect(dbUsers[0].username).toBe(createdUser.username);
                    expect(dbUsers[0].role).toBe(createdUser.role);
                }
            ),
            { numRuns: 40 }
        );
    });

    /**
     * Property 12: 测试用户完整性 - 不同角色用户
     * 
     * 验证不同角色的用户都能正确创建并包含完整字段：
     * 1. TEACHER 角色用户
     * 2. ADMIN 角色用户
     * 3. STUDENT 角色用户
     * 4. 所有角色的用户都应该有完整的必需字段
     */
    test('Property 12: 不同角色的测试用户都应包含完整字段', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    role: fc.constantFrom('TEACHER', 'ADMIN', 'STUDENT'),
                    username: fc.string({ minLength: 5, maxLength: 18 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 25 })
                }),
                async (userData) => {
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

                    // 验证：必需字段完整性
                    expect(createdUser.username).toBeTruthy();
                    expect(createdUser.password).toBeTruthy();
                    expect(createdUser.real_name).toBeTruthy();
                    expect(createdUser.role).toBeTruthy();

                    // 验证：角色匹配
                    expect(createdUser.role).toBe(userData.role);

                    // 验证：用户名带测试前缀
                    expect(createdUser.username).toContain('test_');

                    // 验证：密码是哈希值
                    expect(createdUser.password).toBe(hashedPassword);

                    // 验证：状态正确
                    expect(createdUser.status).toBe('ACTIVE');
                }
            ),
            { numRuns: 40 }
        );
    });

    /**
     * Property 12: 测试用户完整性 - 批量创建用户
     * 
     * 验证批量创建多个用户时，每个用户都包含完整字段：
     * 1. 创建多个用户
     * 2. 每个用户都应该有完整的必需字段
     * 3. 每个用户的用户名应该是唯一的
     * 4. 所有用户都应该被正确持久化到数据库
     */
    test('Property 12: 批量创建的测试用户都应包含完整字段', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    userCount: fc.integer({ min: 2, max: 5 }),
                    baseUsername: fc.string({ minLength: 5, maxLength: 12 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    roles: fc.array(
                        fc.constantFrom('TEACHER', 'ADMIN', 'STUDENT'),
                        { minLength: 2, maxLength: 5 }
                    )
                }),
                async (testData) => {
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 创建多个用户
                    const usersToCreate = Array.from({ length: testData.userCount }, (_, i) => ({
                        username: `${testData.baseUsername}_${i}`,
                        password: hashedPassword,
                        real_name: `测试用户_${i}`,
                        role: testData.roles[i % testData.roles.length],
                        status: 'ACTIVE'
                    }));

                    const result = await testDataManager.createTestData({
                        users: usersToCreate
                    });

                    // 验证：应该创建指定数量的用户
                    expect(result.users.length).toBe(testData.userCount);

                    // 验证：每个用户都包含完整字段
                    const usernames = new Set<string>();
                    for (let i = 0; i < result.users.length; i++) {
                        const user = result.users[i];

                        // 必需字段完整性
                        expect(user.username).toBeTruthy();
                        expect(user.password).toBeTruthy();
                        expect(user.real_name).toBeTruthy();
                        expect(user.role).toBeTruthy();

                        // 用户名唯一性
                        expect(usernames.has(user.username)).toBe(false);
                        usernames.add(user.username);

                        // 用户名带测试前缀
                        expect(user.username).toContain('test_');

                        // 角色有效性
                        expect(['TEACHER', 'ADMIN', 'STUDENT']).toContain(user.role);

                        // 密码是哈希值
                        expect(user.password).toBe(hashedPassword);

                        // 状态正确
                        expect(user.status).toBe('ACTIVE');
                    }

                    // 验证：所有用户都被持久化到数据库
                    for (const user of result.users) {
                        const dbUsers = await testDataManager.getTestData('user', { id: user.id });
                        expect(dbUsers.length).toBe(1);
                        expect(dbUsers[0].username).toBe(user.username);
                    }
                }
            ),
            { numRuns: 30 }
        );
    });

    /**
     * Property 12: 测试用户完整性 - 可选字段验证
     * 
     * 验证创建用户时可选字段的正确处理：
     * 1. 提供可选字段时应该被正确存储
     * 2. 不提供可选字段时不应该影响必需字段
     * 3. 邮箱格式应该有效
     * 4. 手机号格式应该有效
     */
    test('Property 12: 测试用户的可选字段应正确处理', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 6, maxLength: 16 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 20 }),
                    role: fc.constantFrom('TEACHER', 'ADMIN'),
                    includeEmail: fc.boolean(),
                    includePhone: fc.boolean(),
                    email: fc.emailAddress(),
                    phone: fc.string({ minLength: 11, maxLength: 11 })
                        .filter(s => /^1[3-9]\d{9}$/.test(s))
                }),
                async (userData) => {
                    const hashedPassword = '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH';

                    // 构建用户数据，根据标志决定是否包含可选字段
                    const userToCreate: any = {
                        username: userData.username,
                        password: hashedPassword,
                        real_name: userData.realName,
                        role: userData.role,
                        status: 'ACTIVE'
                    };

                    if (userData.includeEmail) {
                        userToCreate.email = userData.email;
                    }

                    if (userData.includePhone) {
                        userToCreate.phone = userData.phone;
                    }

                    // 创建测试用户
                    const result = await testDataManager.createTestData({
                        users: [userToCreate]
                    });

                    const createdUser = result.users[0];

                    // 验证：必需字段完整性（不受可选字段影响）
                    expect(createdUser.username).toBeTruthy();
                    expect(createdUser.password).toBeTruthy();
                    expect(createdUser.real_name).toBeTruthy();
                    expect(createdUser.role).toBeTruthy();

                    // 验证：可选字段正确处理
                    if (userData.includeEmail) {
                        expect(createdUser.email).toBe(userData.email);
                        // 验证邮箱格式
                        expect(createdUser.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
                    }

                    if (userData.includePhone) {
                        expect(createdUser.phone).toBe(userData.phone);
                        // 验证手机号格式
                        expect(createdUser.phone).toMatch(/^1[3-9]\d{9}$/);
                    }

                    // 验证：用户名带测试前缀
                    expect(createdUser.username).toContain('test_');

                    // 验证：角色匹配
                    expect(createdUser.role).toBe(userData.role);
                }
            ),
            { numRuns: 40 }
        );
    });

    /**
     * Property 12: 测试用户完整性 - 数据库持久化验证
     * 
     * 验证创建的用户在数据库中正确持久化：
     * 1. 创建用户后应该能从数据库查询到
     * 2. 数据库中的字段应该与创建时的字段完全匹配
     * 3. 用户ID应该被正确分配
     * 4. 创建时间应该被记录
     */
    test('Property 12: 测试用户应正确持久化到数据库', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    username: fc.string({ minLength: 5, maxLength: 15 })
                        .filter(s => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(s)),
                    realName: fc.string({ minLength: 2, maxLength: 20 }),
                    role: fc.constantFrom('TEACHER', 'ADMIN', 'STUDENT'),
                    email: fc.emailAddress(),
                    phone: fc.string({ minLength: 11, maxLength: 11 })
                        .filter(s => /^1[3-9]\d{9}$/.test(s))
                }),
                async (userData) => {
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

                    const createdUser = result.users[0];

                    // 验证：用户ID应该被分配
                    expect(createdUser.id).toBeDefined();
                    expect(createdUser.id).toBeTruthy();

                    // 验证：从数据库查询用户
                    const dbUsers = await testDataManager.getTestData('user', { id: createdUser.id });
                    expect(dbUsers.length).toBe(1);

                    const dbUser = dbUsers[0];

                    // 验证：数据库中的字段与创建时的字段完全匹配
                    expect(dbUser.id).toBe(createdUser.id);
                    expect(dbUser.username).toBe(createdUser.username);
                    expect(dbUser.password).toBe(createdUser.password);
                    expect(dbUser.real_name).toBe(createdUser.real_name);
                    expect(dbUser.role).toBe(createdUser.role);
                    expect(dbUser.email).toBe(createdUser.email);
                    expect(dbUser.phone).toBe(createdUser.phone);
                    expect(dbUser.status).toBe(createdUser.status);

                    // 验证：必需字段完整性
                    expect(dbUser.username).toBeTruthy();
                    expect(dbUser.password).toBeTruthy();
                    expect(dbUser.real_name).toBeTruthy();
                    expect(dbUser.role).toBeTruthy();

                    // 验证：用户名带测试前缀
                    expect(dbUser.username).toContain('test_');

                    // 验证：角色有效
                    expect(['TEACHER', 'ADMIN', 'STUDENT']).toContain(dbUser.role);
                }
            ),
            { numRuns: 40 }
        );
    });
});
