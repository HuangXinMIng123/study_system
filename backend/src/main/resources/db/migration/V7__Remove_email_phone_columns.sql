-- =====================================================
-- V7: 移除 student 表和 user 表中的 email 和 phone 字段
-- 根据任务要求，这些字段不再需要
-- =====================================================

-- (student 表本身并无 email/phone，移除无意义的 DROP 动作以免引发迁移报错)

-- 2. 移除 user 表的 email 和 phone 字段
ALTER TABLE user DROP COLUMN email;
ALTER TABLE user DROP COLUMN phone;

-- 验证修改
SELECT 'V7 migration completed: email and phone columns removed' AS status;
