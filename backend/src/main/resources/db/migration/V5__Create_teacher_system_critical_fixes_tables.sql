-- =====================================================
-- 教师系统关键问题修复 - 数据库迁移脚本 V5
-- 创建课程会话、考勤令牌、测验、作业附件、课程单元等表
-- =====================================================

-- 1. 课程会话表
CREATE TABLE IF NOT EXISTS course_sessions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '会话ID',
    course_id BIGINT NOT NULL COMMENT '课程ID',
    session_date DATE NOT NULL COMMENT '会话日期',
    start_time TIME NOT NULL COMMENT '开始时间',
    end_time TIME NOT NULL COMMENT '结束时间',
    status ENUM(
        'SCHEDULED',
        'ACTIVE',
        'ENDED'
    ) DEFAULT 'SCHEDULED' COMMENT '会话状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    ended_at TIMESTAMP NULL COMMENT '结束时间',
    INDEX idx_course_date (course_id, session_date),
    INDEX idx_status (status),
    CONSTRAINT fk_session_course FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '课程会话表';

-- 2. 考勤令牌表
CREATE TABLE IF NOT EXISTS attendance_tokens (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '令牌ID',
    session_id BIGINT NOT NULL COMMENT '会话ID',
    token VARCHAR(255) UNIQUE NOT NULL COMMENT '唯一令牌',
    expires_at TIMESTAMP NOT NULL COMMENT '过期时间',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_token (token),
    INDEX idx_session_expires (session_id, expires_at),
    CONSTRAINT fk_token_session FOREIGN KEY (session_id) REFERENCES course_sessions (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '考勤令牌表';

-- 3. 考勤记录表（新版本，与course_sessions关联）
CREATE TABLE IF NOT EXISTS attendance_records (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '记录ID',
    session_id BIGINT NOT NULL COMMENT '会话ID',
    student_id BIGINT NOT NULL COMMENT '学生ID',
    checked_in_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '签到时间',
    token_used VARCHAR(255) COMMENT '使用的令牌',
    INDEX idx_session (session_id),
    INDEX idx_student (student_id),
    UNIQUE KEY uk_session_student (session_id, student_id),
    CONSTRAINT fk_attendance_session FOREIGN KEY (session_id) REFERENCES course_sessions (id) ON DELETE CASCADE,
    CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) REFERENCES student (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '考勤记录表';

-- 4. 测验表
CREATE TABLE IF NOT EXISTS quizzes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '测验ID',
    session_id BIGINT NOT NULL COMMENT '会话ID',
    question TEXT NOT NULL COMMENT '题目',
    options JSON COMMENT '选项（JSON格式）',
    correct_answer VARCHAR(255) COMMENT '正确答案',
    duration_seconds INT DEFAULT 60 COMMENT '持续时间（秒）',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '开始时间',
    ended_at TIMESTAMP NULL COMMENT '结束时间',
    INDEX idx_session (session_id),
    CONSTRAINT fk_quiz_session FOREIGN KEY (session_id) REFERENCES course_sessions (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '测验表';

-- 5. 测验响应表
CREATE TABLE IF NOT EXISTS quiz_responses (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '响应ID',
    quiz_id BIGINT NOT NULL COMMENT '测验ID',
    student_id BIGINT NOT NULL COMMENT '学生ID',
    answer VARCHAR(255) COMMENT '学生答案',
    is_correct BOOLEAN COMMENT '是否正确',
    responded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '响应时间',
    INDEX idx_quiz (quiz_id),
    INDEX idx_student (student_id),
    UNIQUE KEY uk_quiz_student (quiz_id, student_id),
    CONSTRAINT fk_response_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes (id) ON DELETE CASCADE,
    CONSTRAINT fk_response_student FOREIGN KEY (student_id) REFERENCES student (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '测验响应表';

-- 6. 作业附件表
CREATE TABLE IF NOT EXISTS assignment_attachments (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '附件ID',
    assignment_id BIGINT NOT NULL COMMENT '作业ID（关联homework表）',
    file_name VARCHAR(255) NOT NULL COMMENT '文件名',
    file_path VARCHAR(500) NOT NULL COMMENT '文件路径',
    file_type VARCHAR(50) COMMENT '文件类型',
    file_size BIGINT COMMENT '文件大小（字节）',
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
    INDEX idx_assignment (assignment_id),
    CONSTRAINT fk_attachment_assignment FOREIGN KEY (assignment_id) REFERENCES homework (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '作业附件表';

-- 7. 课程单元表
CREATE TABLE IF NOT EXISTS course_units (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '单元ID',
    course_id BIGINT NOT NULL COMMENT '课程ID',
    name VARCHAR(255) NOT NULL COMMENT '单元名称',
    order_index INT NOT NULL COMMENT '排序序号',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_course (course_id),
    INDEX idx_order (course_id, order_index),
    CONSTRAINT fk_unit_course FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '课程单元表';

-- 8. 单元章节表
CREATE TABLE IF NOT EXISTS unit_chapters (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '章节ID',
    unit_id BIGINT NOT NULL COMMENT '单元ID',
    name VARCHAR(255) NOT NULL COMMENT '章节名称',
    order_index INT NOT NULL COMMENT '排序序号',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_unit (unit_id),
    INDEX idx_order (unit_id, order_index),
    CONSTRAINT fk_chapter_unit FOREIGN KEY (unit_id) REFERENCES course_units (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '单元章节表';

-- 9. 错误日志表
CREATE TABLE IF NOT EXISTS error_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '日志ID',
    severity ENUM(
        'INFO',
        'WARN',
        'ERROR',
        'CRITICAL'
    ) NOT NULL COMMENT '严重性级别',
    message TEXT NOT NULL COMMENT '错误消息',
    stack_trace TEXT COMMENT '堆栈跟踪',
    user_id BIGINT COMMENT '用户ID',
    request_path VARCHAR(500) COMMENT '请求路径',
    request_method VARCHAR(10) COMMENT '请求方法',
    occurred_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '发生时间',
    INDEX idx_severity_time (severity, occurred_at),
    INDEX idx_user (user_id),
    INDEX idx_occurred_at (occurred_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '错误日志表';

-- =====================================================
-- 注意：student表的email和phone字段在V2迁移中已经是可选的（允许NULL）
-- 因此不需要额外的ALTER TABLE语句来修改这些字段
-- =====================================================