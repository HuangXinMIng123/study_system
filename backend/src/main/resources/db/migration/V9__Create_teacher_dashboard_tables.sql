-- =====================================================
-- 教师工作台功能 - 数据库迁移脚本 V9
-- 新增学期配置表、教师待办表，扩展课程表
-- =====================================================

-- 1. 学期配置表
CREATE TABLE IF NOT EXISTS semester_config (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    teacher_id BIGINT NOT NULL COMMENT '教师ID',
    semester_name VARCHAR(100) NOT NULL COMMENT '学期名称（如 2025-2026春季学期）',
    start_date DATE NOT NULL COMMENT '学期开始日期',
    total_weeks INT NOT NULL DEFAULT 18 COMMENT '总教学周数',
    status VARCHAR(20) DEFAULT 'ACTIVE' COMMENT '状态：ACTIVE/ENDED',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_teacher_id (teacher_id),
    INDEX idx_status (status)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '学期配置表';

-- 2. 教师待办任务表
CREATE TABLE IF NOT EXISTS teacher_task (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    teacher_id BIGINT NOT NULL COMMENT '教师ID',
    title VARCHAR(200) NOT NULL COMMENT '任务标题',
    description VARCHAR(500) COMMENT '任务描述/关联课程',
    deadline DATETIME COMMENT '截止时间',
    priority VARCHAR(20) DEFAULT 'medium' COMMENT '优先级：high/medium/low',
    status VARCHAR(20) DEFAULT 'pending' COMMENT '状态：pending/completed',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_teacher_id (teacher_id),
    INDEX idx_status (status),
    INDEX idx_teacher_status (teacher_id, status)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '教师待办任务表';

-- 3. 扩展课程表：增加上课时间/教室字段
ALTER TABLE course
    ADD COLUMN week_day INT COMMENT '上课星期几（1=周一, 7=周日）',
    ADD COLUMN start_time TIME COMMENT '上课开始时间',
    ADD COLUMN end_time TIME COMMENT '上课结束时间',
    ADD COLUMN classroom VARCHAR(100) COMMENT '上课教室';
