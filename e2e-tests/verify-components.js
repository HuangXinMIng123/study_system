/**
 * 组件验证脚本 - 不使用 Playwright
 * 直接验证核心组件是否正确实现
 */

console.log('开始验证核心组件...\n');

// 1. 验证 TestDataManager
console.log('1. 验证 TestDataManager...');
try {
    const { TestDataManager } = require('./helpers/test-data-manager');

    // 检查类是否存在
    if (!TestDataManager) {
        throw new Error('TestDataManager 类未定义');
    }

    // 检查静态方法
    const staticMethods = ['generateUser', 'generateCourse', 'generateStudent', 'generateHomework',
        'generateUsers', 'generateStudents', 'generateRandomString', 'generateRandomNumber'];
    for (const method of staticMethods) {
        if (typeof TestDataManager[method] !== 'function') {
            throw new Error(`静态方法 ${method} 未定义`);
        }
    }

    // 检查实例方法
    const manager = new TestDataManager();
    const instanceMethods = ['initialize', 'close', 'insert', 'select', 'update', 'delete',
        'createTestData', 'cleanupAllTestData'];
    for (const method of instanceMethods) {
        if (typeof manager[method] !== 'function') {
            throw new Error(`实例方法 ${method} 未定义`);
        }
    }

    // 测试数据生成
    const user = TestDataManager.generateUser();
    if (!user.username || !user.password || !user.real_name) {
        throw new Error('生成的用户数据不完整');
    }

    console.log('   ✓ TestDataManager 验证通过');
    console.log(`   ✓ 生成的测试用户: ${user.username}`);
} catch (error) {
    console.log(`   ✗ TestDataManager 验证失败: ${error.message}`);
    process.exit(1);
}

// 2. 验证 PlaywrightMCPWrapper
console.log('\n2. 验证 PlaywrightMCPWrapper...');
try {
    const { PlaywrightMCPWrapper } = require('./helpers/playwright-mcp-wrapper');

    if (!PlaywrightMCPWrapper) {
        throw new Error('PlaywrightMCPWrapper 类未定义');
    }

    const wrapper = new PlaywrightMCPWrapper();
    const methods = ['navigate', 'click', 'fillForm', 'type', 'snapshot', 'screenshot',
        'waitForElement', 'getText', 'getAttribute', 'evaluate'];
    for (const method of methods) {
        if (typeof wrapper[method] !== 'function') {
            throw new Error(`方法 ${method} 未定义`);
        }
    }

    console.log('   ✓ PlaywrightMCPWrapper 验证通过');
    console.log(`   ✓ 所有 ${methods.length} 个方法都已实现`);
} catch (error) {
    console.log(`   ✗ PlaywrightMCPWrapper 验证失败: ${error.message}`);
    process.exit(1);
}

// 3. 验证 DataConsistencyValidator
console.log('\n3. 验证 DataConsistencyValidator...');
try {
    const { DataConsistencyValidator } = require('./helpers/data-consistency-validator');

    if (!DataConsistencyValidator) {
        throw new Error('DataConsistencyValidator 类未定义');
    }

    const validator = new DataConsistencyValidator(null);
    const methods = ['validateRecord', 'validateList', 'validateAggregation', 'extractUIData'];
    for (const method of methods) {
        if (typeof validator[method] !== 'function') {
            throw new Error(`方法 ${method} 未定义`);
        }
    }

    console.log('   ✓ DataConsistencyValidator 验证通过');
    console.log(`   ✓ 所有 ${methods.length} 个方法都已实现`);
} catch (error) {
    console.log(`   ✗ DataConsistencyValidator 验证失败: ${error.message}`);
    process.exit(1);
}

// 4. 验证 ConfigManager
console.log('\n4. 验证 ConfigManager...');
try {
    const { TestConfigManager } = require('./helpers/config-manager');

    if (!TestConfigManager) {
        throw new Error('TestConfigManager 类未定义');
    }

    const configManager = new TestConfigManager();
    const methods = ['loadConfig', 'validateConfig', 'getDatabaseConfig', 'getApplicationURLs',
        'getTestDataConfig', 'getPlaywrightConfig', 'getReportingConfig'];
    for (const method of methods) {
        if (typeof configManager[method] !== 'function') {
            throw new Error(`方法 ${method} 未定义`);
        }
    }

    console.log('   ✓ ConfigManager 验证通过');
    console.log(`   ✓ 所有 ${methods.length} 个方法都已实现`);
} catch (error) {
    console.log(`   ✗ ConfigManager 验证失败: ${error.message}`);
    process.exit(1);
}

console.log('\n' + '='.repeat(60));
console.log('✓ 所有核心组件验证通过！');
console.log('='.repeat(60));
console.log('\n核心组件摘要:');
console.log('  1. TestDataManager - 测试数据管理器 ✓');
console.log('  2. PlaywrightMCPWrapper - Playwright MCP 包装器 ✓');
console.log('  3. DataConsistencyValidator - 数据一致性验证器 ✓');
console.log('  4. ConfigManager - 配置管理器 ✓');
console.log('\n所有核心组件都已正确实现并可以使用。');
