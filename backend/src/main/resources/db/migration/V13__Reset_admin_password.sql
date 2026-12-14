-- =====================================================
-- 重置默认账号密码 - 数据库迁移脚本 V13
-- 确保 admin 和 teacher1 的密码确实是 admin123
-- 使用标准 BCrypt (Strength: 10) 加密结果
-- =====================================================

UPDATE `user` 
SET `password` = '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.TVuHOn2' 
WHERE `username` IN ('admin', 'teacher1', 'student1');
