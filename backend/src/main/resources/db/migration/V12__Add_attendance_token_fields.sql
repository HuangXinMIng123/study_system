-- =====================================================
-- 考勤令牌表补充字段 - 数据库迁移脚本 V12
-- 修复 AttendanceToken 实体与数据库表结构不匹配
-- =====================================================

ALTER TABLE attendance_tokens
    ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE COMMENT '令牌是否有效',
    ADD COLUMN max_uses INT COMMENT '最大使用次数',
    ADD COLUMN current_uses INT DEFAULT 0 COMMENT '当前已使用次数';
