-- 创建学生表
CREATE TABLE IF NOT EXISTS student (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id VARCHAR(50) NOT NULL UNIQUE COMMENT '学号',
    name VARCHAR(100) NOT NULL COMMENT '姓名',
    class_name VARCHAR(100) COMMENT '班级',
    major VARCHAR(100) COMMENT '专业',
    grade VARCHAR(20) COMMENT '年级',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_student_id (student_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '学生表';

-- 创建作业表
CREATE TABLE IF NOT EXISTS homework (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id BIGINT NOT NULL COMMENT '课程ID',
    chapter_id BIGINT COMMENT '章节ID',
    title VARCHAR(200) NOT NULL COMMENT '作业标题',
    description TEXT COMMENT '作业描述',
    deadline DATETIME COMMENT '截止时间',
    total_score INT COMMENT '总分',
    status VARCHAR(20) DEFAULT 'PUBLISHED' COMMENT '状态',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_course_id (course_id),
    INDEX idx_chapter_id (chapter_id),
    FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '作业表';

-- 创建作业提交表
CREATE TABLE IF NOT EXISTS homework_submission (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    homework_id BIGINT NOT NULL COMMENT '作业ID',
    student_id BIGINT NOT NULL COMMENT '学生ID',
    content TEXT COMMENT '提交内容',
    file_url VARCHAR(500) COMMENT '附件URL',
    score INT COMMENT '得分',
    feedback TEXT COMMENT '批改反馈',
    status VARCHAR(20) DEFAULT 'SUBMITTED' COMMENT '状态',
    submit_time DATETIME COMMENT '提交时间',
    grade_time DATETIME COMMENT '批改时间',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_homework_id (homework_id),
    INDEX idx_student_id (student_id),
    UNIQUE KEY uk_homework_student (homework_id, student_id),
    FOREIGN KEY (homework_id) REFERENCES homework (id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES student (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '作业提交表';

-- 插入一些测试学生数据
INSERT INTO
    student (
        student_id,
        name,
        class_name,
        major,
        grade
    )
VALUES (
        '2023001',
        '张三',
        '计算机1班',
        '计算机科学与技术',
        '2023'
    ),
    (
        '2023002',
        '李四',
        '计算机1班',
        '计算机科学与技术',
        '2023'
    ),
    (
        '2023003',
        '王五',
        '计算机2班',
        '软件工程',
        '2023'
    ),
    (
        '2023004',
        '赵六',
        '计算机2班',
        '软件工程',
        '2023'
    ),
    (
        '2023005',
        '钱七',
        '计算机3班',
        '人工智能',
        '2023'
    );