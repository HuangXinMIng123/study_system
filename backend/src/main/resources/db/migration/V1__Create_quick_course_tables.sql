-- =====================================================
-- 快速建课模块数据库迁移脚本 V1
-- 创建所有核心表和初始化系统模板数据
-- =====================================================

-- 1. 课程模板表
CREATE TABLE course_template (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL COMMENT '模板名称',
    type VARCHAR(50) NOT NULL COMMENT '模板类型',
    is_system BOOLEAN NOT NULL DEFAULT FALSE COMMENT '是否系统模板',
    creator_id BIGINT COMMENT '创建者ID（自定义模板）',
    config JSON COMMENT '模板配置（教学环节）',
    description TEXT COMMENT '模板描述',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_creator_id (creator_id),
    INDEX idx_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='课程模板表';

-- 2. 课程表
CREATE TABLE course (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL COMMENT '课程名称',
    course_code VARCHAR(50) COMMENT '课程代码',
    teacher_id BIGINT NOT NULL COMMENT '教师ID',
    semester VARCHAR(50) NOT NULL COMMENT '学期',
    course_type VARCHAR(50) NOT NULL COMMENT '课程类型',
    credit DECIMAL(3,1) COMMENT '学分',
    total_hours INT COMMENT '总学时',
    template_id BIGINT COMMENT '使用的模板ID',
    status VARCHAR(20) DEFAULT 'DRAFT' COMMENT '状态：DRAFT/PUBLISHED/ARCHIVED',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_teacher_id (teacher_id),
    INDEX idx_semester (semester)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='课程表';

-- 3. 章节表
CREATE TABLE chapter (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    course_id BIGINT NOT NULL COMMENT '课程ID',
    name VARCHAR(200) NOT NULL COMMENT '章节名称',
    parent_id BIGINT COMMENT '父章节ID',
    order_index INT NOT NULL COMMENT '排序序号',
    description TEXT COMMENT '章节描述',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_course_id (course_id),
    INDEX idx_parent_id (parent_id),
    CONSTRAINT fk_chapter_course FOREIGN KEY (course_id) REFERENCES course(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='章节表';

-- 4. 资源表
CREATE TABLE resource (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    course_id BIGINT NOT NULL COMMENT '课程ID',
    chapter_id BIGINT COMMENT '关联的章节ID',
    name VARCHAR(200) NOT NULL COMMENT '资源名称',
    type VARCHAR(50) NOT NULL COMMENT '资源类型：PPT/WORD/PDF/VIDEO/AUDIO',
    file_size BIGINT COMMENT '文件大小（字节）',
    file_url VARCHAR(500) NOT NULL COMMENT 'MinIO文件URL',
    file_identifier VARCHAR(100) NOT NULL COMMENT '文件唯一标识符（UUID）',
    uploader_id BIGINT NOT NULL COMMENT '上传者ID',
    current_version INT DEFAULT 1 COMMENT '当前版本号',
    upload_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_course_id (course_id),
    INDEX idx_chapter_id (chapter_id),
    INDEX idx_type (type),
    CONSTRAINT uk_file_identifier UNIQUE (file_identifier),
    CONSTRAINT fk_resource_course FOREIGN KEY (course_id) REFERENCES course(id) ON DELETE CASCADE,
    CONSTRAINT fk_resource_chapter FOREIGN KEY (chapter_id) REFERENCES chapter(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源表';

-- 5. 资源版本表
CREATE TABLE resource_version (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    resource_id BIGINT NOT NULL COMMENT '资源ID',
    version_number INT NOT NULL COMMENT '版本号',
    file_url VARCHAR(500) NOT NULL COMMENT '该版本的文件URL',
    file_size BIGINT COMMENT '文件大小',
    upload_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    uploader_id BIGINT NOT NULL COMMENT '上传者ID',
    is_current BOOLEAN NOT NULL DEFAULT FALSE COMMENT '是否当前版本',
    INDEX idx_resource_id (resource_id),
    CONSTRAINT uk_resource_version UNIQUE (resource_id, version_number),
    CONSTRAINT fk_version_resource FOREIGN KEY (resource_id) REFERENCES resource(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资源版本表';

-- 6. 课程包表
CREATE TABLE course_package (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    course_id BIGINT NOT NULL COMMENT '课程ID',
    version VARCHAR(20) NOT NULL COMMENT '版本号',
    package_url VARCHAR(500) NOT NULL COMMENT '课程包文件URL',
    package_size BIGINT COMMENT '课程包大小（字节）',
    share_scope VARCHAR(20) DEFAULT 'PRIVATE' COMMENT '共享范围：PRIVATE/DEPARTMENT/SCHOOL/PUBLIC',
    creator_id BIGINT NOT NULL COMMENT '创建者ID',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    download_count INT DEFAULT 0 COMMENT '下载次数',
    INDEX idx_course_id (course_id),
    INDEX idx_share_scope (share_scope),
    CONSTRAINT fk_package_course FOREIGN KEY (course_id) REFERENCES course(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='课程包表';

-- 7. PPT解析结果表
CREATE TABLE ppt_parse_result (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    resource_id BIGINT NOT NULL COMMENT '资源ID',
    parse_status VARCHAR(20) NOT NULL COMMENT '解析状态：PENDING/SUCCESS/FAILED',
    accuracy_rate DECIMAL(5,2) COMMENT '解析准确率',
    chapters_generated INT COMMENT '生成的章节数',
    questions_generated INT COMMENT '生成的题目数',
    keywords JSON COMMENT '识别的关键知识点',
    error_message TEXT COMMENT '解析失败的错误信息',
    parse_time DATETIME COMMENT '解析完成时间',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_resource_id (resource_id),
    CONSTRAINT fk_parse_resource FOREIGN KEY (resource_id) REFERENCES resource(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='PPT解析结果表';

-- 8. 学生名单表
CREATE TABLE course_student (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    course_id BIGINT NOT NULL COMMENT '课程ID',
    student_id VARCHAR(50) NOT NULL COMMENT '学生学号',
    student_name VARCHAR(100) NOT NULL COMMENT '学生姓名',
    department VARCHAR(100) COMMENT '院系',
    class_name VARCHAR(100) COMMENT '班级',
    sync_time DATETIME COMMENT '最后同步时间',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_course_id (course_id),
    CONSTRAINT uk_course_student UNIQUE (course_id, student_id),
    CONSTRAINT fk_student_course FOREIGN KEY (course_id) REFERENCES course(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='学生名单表';

-- =====================================================
-- 初始化5种系统预定义模板数据
-- =====================================================

-- 1. 理论课模板
INSERT INTO course_template (name, type, is_system, config, description, create_time, update_time) VALUES (
    '理论课模板',
    '理论课',
    TRUE,
    JSON_OBJECT(
        'stages', JSON_ARRAY(
            JSON_OBJECT('name', '签到', 'duration', 5, 'order', 1),
            JSON_OBJECT('name', '课前测试', 'duration', 10, 'order', 2),
            JSON_OBJECT('name', '讲授', 'duration', 60, 'order', 3),
            JSON_OBJECT('name', '课堂互动', 'duration', 15, 'order', 4),
            JSON_OBJECT('name', '课后作业', 'duration', 0, 'order', 5)
        )
    ),
    '适用于传统理论课程，包含签到、课前测试、讲授、课堂互动和课后作业等环节',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- 2. 实验课模板
INSERT INTO course_template (name, type, is_system, config, description, create_time, update_time) VALUES (
    '实验课模板',
    '实验课',
    TRUE,
    JSON_OBJECT(
        'stages', JSON_ARRAY(
            JSON_OBJECT('name', '签到', 'duration', 5, 'order', 1),
            JSON_OBJECT('name', '实验说明', 'duration', 15, 'order', 2),
            JSON_OBJECT('name', '实验操作', 'duration', 60, 'order', 3),
            JSON_OBJECT('name', '实验报告提交', 'duration', 10, 'order', 4)
        )
    ),
    '适用于实验课程，包含签到、实验说明、实验操作和实验报告提交等环节',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- 3. 实训课模板
INSERT INTO course_template (name, type, is_system, config, description, create_time, update_time) VALUES (
    '实训课模板',
    '实训课',
    TRUE,
    JSON_OBJECT(
        'stages', JSON_ARRAY(
            JSON_OBJECT('name', '签到', 'duration', 5, 'order', 1),
            JSON_OBJECT('name', '任务分配', 'duration', 10, 'order', 2),
            JSON_OBJECT('name', '实训指导', 'duration', 50, 'order', 3),
            JSON_OBJECT('name', '成果展示', 'duration', 20, 'order', 4),
            JSON_OBJECT('name', '评价', 'duration', 5, 'order', 5)
        )
    ),
    '适用于实训课程，包含签到、任务分配、实训指导、成果展示和评价等环节',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- 4. 通识课模板
INSERT INTO course_template (name, type, is_system, config, description, create_time, update_time) VALUES (
    '通识课模板',
    '通识课',
    TRUE,
    JSON_OBJECT(
        'stages', JSON_ARRAY(
            JSON_OBJECT('name', '签到', 'duration', 5, 'order', 1),
            JSON_OBJECT('name', '讨论', 'duration', 20, 'order', 2),
            JSON_OBJECT('name', '讲授', 'duration', 40, 'order', 3),
            JSON_OBJECT('name', '小组活动', 'duration', 20, 'order', 4),
            JSON_OBJECT('name', '总结', 'duration', 5, 'order', 5)
        )
    ),
    '适用于通识课程，包含签到、讨论、讲授、小组活动和总结等环节',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- 5. 翻转课堂模板
INSERT INTO course_template (name, type, is_system, config, description, create_time, update_time) VALUES (
    '翻转课堂模板',
    '翻转课堂',
    TRUE,
    JSON_OBJECT(
        'stages', JSON_ARRAY(
            JSON_OBJECT('name', '课前视频', 'duration', 0, 'order', 1),
            JSON_OBJECT('name', '签到', 'duration', 5, 'order', 2),
            JSON_OBJECT('name', '小组讨论', 'duration', 30, 'order', 3),
            JSON_OBJECT('name', '成果展示', 'duration', 30, 'order', 4),
            JSON_OBJECT('name', '教师点评', 'duration', 25, 'order', 5)
        )
    ),
    '适用于翻转课堂教学模式，包含课前视频、签到、小组讨论、成果展示和教师点评等环节',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
