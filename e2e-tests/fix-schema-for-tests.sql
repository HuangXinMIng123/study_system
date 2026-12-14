-- Schema fixes for Quick Course E2E Tests
-- These changes increase column lengths to accommodate test data identifiers

-- Fix 1: Increase course_code column length
-- Current: VARCHAR(50) or less
-- Required: VARCHAR(100) to accommodate test identifiers like:
-- test_1772613206583_xq06ac1_2_COURSE-1772613206604-6952
ALTER TABLE course MODIFY COLUMN course_code VARCHAR(100);

-- Fix 2: Increase username column length
-- Current: VARCHAR(50) or less
-- Required: VARCHAR(100) to accommodate test identifiers like:
-- test_1772613206512_zj08oc2_1_qc_publish_test_teacher
ALTER TABLE user MODIFY COLUMN username VARCHAR(100);

-- Verification queries (run these after applying the changes)
-- SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
-- FROM INFORMATION_SCHEMA.COLUMNS
-- WHERE TABLE_SCHEMA = 'study_system'
-- AND TABLE_NAME = 'course'
-- AND COLUMN_NAME = 'course_code';

-- SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
-- FROM INFORMATION_SCHEMA.COLUMNS
-- WHERE TABLE_SCHEMA = 'study_system'
-- AND TABLE_NAME = 'user'
-- AND COLUMN_NAME = 'username';