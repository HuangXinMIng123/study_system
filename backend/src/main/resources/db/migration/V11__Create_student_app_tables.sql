-- =====================================================
-- 学生端核心功能 - 数据库迁移脚本 V11
-- 创建学生课程、个人资料、选课关联、作业、待办等表
-- 修复 Hibernate validate 模式下缺失表导致的启动失败
-- =====================================================

-- 1. 学生课程表（学生端展示用的课程信息）
CREATE TABLE IF NOT EXISTS student_course (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    code VARCHAR(20) NOT NULL COMMENT '课程代号',
    name VARCHAR(100) NOT NULL COMMENT '课程名称',
    professor VARCHAR(50) COMMENT '授课教师',
    room VARCHAR(50) COMMENT '上课教室',
    time VARCHAR(30) COMMENT '上课时间',
    image_url VARCHAR(500) COMMENT '课程封面图片URL',
    is_live BOOLEAN DEFAULT FALSE COMMENT '是否正在直播/上课中',
    progress INT DEFAULT 0 COMMENT '学习进度百分比',
    attendance INT DEFAULT 0 COMMENT '出勤率百分比',
    INDEX idx_code (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '学生课程表';

-- 2. 学生个人资料表
CREATE TABLE IF NOT EXISTS student_profile (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    user_id BIGINT NOT NULL UNIQUE COMMENT '关联用户ID',
    student_id VARCHAR(30) COMMENT '学号',
    major VARCHAR(50) COMMENT '专业',
    year VARCHAR(20) COMMENT '年级/入学年份',
    avatar VARCHAR(500) COMMENT '头像URL',
    stats_days INT DEFAULT 0 COMMENT '累计学习天数',
    stats_hours INT DEFAULT 0 COMMENT '累计学习小时数',
    stats_points INT DEFAULT 0 COMMENT '累计积分',
    CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '学生个人资料表';

-- 3. 学生选课关联表
CREATE TABLE IF NOT EXISTS student_course_enrollment (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    course_id BIGINT NOT NULL COMMENT '课程ID',
    enroll_time DATETIME COMMENT '选课时间',
    INDEX idx_user_id (user_id),
    INDEX idx_course_id (course_id),
    CONSTRAINT fk_enrollment_user FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE,
    CONSTRAINT fk_enrollment_course FOREIGN KEY (course_id) REFERENCES student_course (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '学生选课关联表';

-- 4. 学生作业表（学生端作业视图）
CREATE TABLE IF NOT EXISTS student_homework (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    title VARCHAR(200) NOT NULL COMMENT '作业标题',
    course_id BIGINT COMMENT '关联课程ID',
    user_id BIGINT NOT NULL COMMENT '学生用户ID',
    status VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT '状态：pending/submitted/graded',
    deadline VARCHAR(50) COMMENT '截止时间',
    score INT COMMENT '得分',
    total_score INT COMMENT '总分',
    rank_info VARCHAR(50) COMMENT '排名信息',
    average INT COMMENT '平均分',
    INDEX idx_user_id (user_id),
    INDEX idx_course_id (course_id),
    CONSTRAINT fk_shomework_user FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE,
    CONSTRAINT fk_shomework_course FOREIGN KEY (course_id) REFERENCES student_course (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '学生作业表';

-- 5. 学生待办表
CREATE TABLE IF NOT EXISTS student_todo (
    id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    title VARCHAR(200) NOT NULL COMMENT '待办标题',
    subtitle VARCHAR(200) COMMENT '副标题/描述',
    deadline VARCHAR(50) COMMENT '截止时间',
    urgent BOOLEAN DEFAULT FALSE COMMENT '是否紧急',
    completed BOOLEAN DEFAULT FALSE COMMENT '是否已完成',
    user_id BIGINT NOT NULL COMMENT '学生用户ID',
    INDEX idx_user_id (user_id),
    INDEX idx_completed (completed),
    CONSTRAINT fk_todo_user FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '学生待办表';
