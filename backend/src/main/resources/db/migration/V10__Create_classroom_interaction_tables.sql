-- =====================================================
-- 课堂交互功能 - 数据库迁移脚本 V10
-- 创建课堂交互题、回答和聊天消息表
-- =====================================================

-- 1. 课堂交互题表
CREATE TABLE IF NOT EXISTS class_questions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    session_id BIGINT NOT NULL COMMENT '会话ID',
    question_type VARCHAR(20) COMMENT '题目类型：SINGLE_CHOICE, MULTI_CHOICE, TEXT',
    content TEXT NOT NULL COMMENT '题目内容/选项',
    correct_answer VARCHAR(255) COMMENT '正确答案',
    status VARCHAR(20) DEFAULT 'ACTIVE' COMMENT '状态：ACTIVE/FINISHED',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_session_id (session_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '课堂交互题表';

-- 2. 课堂交互题回答表
CREATE TABLE IF NOT EXISTS class_question_answers (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    question_id BIGINT NOT NULL COMMENT '题目ID',
    student_id BIGINT NOT NULL COMMENT '学生ID',
    student_name VARCHAR(100) COMMENT '学生姓名',
    answer_content TEXT NOT NULL COMMENT '回答内容',
    is_correct BOOLEAN COMMENT '是否正确',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '回答时间',
    INDEX idx_question_id (question_id),
    INDEX idx_student_id (student_id),
    UNIQUE KEY uk_question_student (question_id, student_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '课堂交互题回答表';

-- 3. 课堂聊天消息表
CREATE TABLE IF NOT EXISTS classroom_messages (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    session_id BIGINT NOT NULL COMMENT '会话ID',
    sender_id BIGINT NOT NULL COMMENT '发送者ID',
    sender_name VARCHAR(100) COMMENT '发送者姓名',
    sender_type VARCHAR(20) COMMENT '发送者类型：TEACHER, STUDENT',
    content TEXT NOT NULL COMMENT '消息内容',
    message_type VARCHAR(20) DEFAULT 'TEXT' COMMENT '消息类型：TEXT, IMAGE',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
    INDEX idx_session_id (session_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '课堂聊天消息表';
