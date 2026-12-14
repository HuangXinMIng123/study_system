-- =====================================================
-- V15: 统一核心教学业务表关联与放宽字符长度至 VARCHAR(255)
-- 说明：
--   1. 放宽课程、学生、作业、学期、待办与用户名称/编码字段长度，避免长名称截断；
--   2. 为 student 表补充 user_id 外键关联，打通统一登录账号与教学学生名册；
--   3. 幂等补齐演示账号 student1 与核心课程、作业、公告消息关联数据。
-- =====================================================

-- 1. 放宽基础字段长度至 VARCHAR(255)
ALTER TABLE `user`
    MODIFY COLUMN username VARCHAR(255) NOT NULL COMMENT '用户名',
    MODIFY COLUMN real_name VARCHAR(255) NULL COMMENT '真实姓名';

ALTER TABLE student
    MODIFY COLUMN student_id VARCHAR(255) NOT NULL COMMENT '学号',
    MODIFY COLUMN name VARCHAR(255) NOT NULL COMMENT '姓名',
    MODIFY COLUMN class_name VARCHAR(255) NULL COMMENT '班级',
    MODIFY COLUMN major VARCHAR(255) NULL COMMENT '专业',
    MODIFY COLUMN grade VARCHAR(255) NULL COMMENT '年级',
    ADD COLUMN user_id BIGINT NULL COMMENT '关联用户ID',
    ADD UNIQUE INDEX uk_student_user_id (user_id);

ALTER TABLE course
    MODIFY COLUMN name VARCHAR(255) NOT NULL COMMENT '课程名称',
    MODIFY COLUMN course_code VARCHAR(255) NULL COMMENT '课程代码',
    MODIFY COLUMN semester VARCHAR(255) NOT NULL COMMENT '学期',
    MODIFY COLUMN course_type VARCHAR(255) NOT NULL COMMENT '课程类型',
    MODIFY COLUMN classroom VARCHAR(255) NULL COMMENT '上课教室';

ALTER TABLE course_student
    MODIFY COLUMN student_id VARCHAR(255) NOT NULL COMMENT '学生学号',
    MODIFY COLUMN student_name VARCHAR(255) NOT NULL COMMENT '学生姓名',
    MODIFY COLUMN department VARCHAR(255) NULL COMMENT '院系',
    MODIFY COLUMN class_name VARCHAR(255) NULL COMMENT '班级';

ALTER TABLE homework
    MODIFY COLUMN title VARCHAR(255) NOT NULL COMMENT '作业标题';

ALTER TABLE semester_config
    MODIFY COLUMN semester_name VARCHAR(255) NOT NULL COMMENT '学期名称';

ALTER TABLE teacher_task
    MODIFY COLUMN title VARCHAR(255) NOT NULL COMMENT '任务标题';

ALTER TABLE message
    MODIFY COLUMN title VARCHAR(255) NOT NULL COMMENT '消息标题';

-- 2. 幂等确保默认教学演示课程存在（针对全新初始化库场景）
INSERT INTO course (name, course_code, teacher_id, semester, course_type, credit, total_hours, status, week_day, start_time, end_time, classroom)
SELECT '创新方法与TRIZ思维训练', 'INNO101', u.id, '2025-2026-1', '专业必修', 2.0, 32, 'PUBLISHED', 1, '08:00:00', '09:40:00', '创新中心A301'
FROM `user` u
WHERE u.username = 'teacher1'
  AND NOT EXISTS (SELECT 1 FROM course c WHERE c.course_code = 'INNO101')
LIMIT 1;

INSERT INTO course (name, course_code, teacher_id, semester, course_type, credit, total_hours, status, week_day, start_time, end_time, classroom)
SELECT '大学生创新创业项目实务', 'INNO204', u.id, '2025-2026-1', '公共选修', 2.0, 32, 'PUBLISHED', 3, '14:00:00', '15:40:00', '教学楼B205'
FROM `user` u
WHERE u.username = 'teacher1'
  AND NOT EXISTS (SELECT 1 FROM course c WHERE c.course_code = 'INNO204')
LIMIT 1;

-- 3. 绑定 student1（李明）到 student 表并幂等加入 INNO101 课程名册
INSERT INTO student (student_id, name, class_name, major, grade, user_id)
SELECT '2023006', COALESCE(u.real_name, '李明'), '创新实验1班', '计算机科学与技术', '2023', u.id
FROM `user` u
WHERE u.username = 'student1'
  AND NOT EXISTS (SELECT 1 FROM student s WHERE s.student_id = '2023006')
LIMIT 1;

UPDATE student s
JOIN `user` u ON u.username = 'student1'
SET s.user_id = u.id
WHERE s.student_id = '2023006'
  AND s.user_id IS NULL;

INSERT INTO course_student (course_id, student_id, student_name, department, class_name, sync_time)
SELECT c.id, s.student_id, s.name, s.major, s.class_name, NOW()
FROM course c
JOIN student s ON s.student_id = '2023006'
WHERE c.course_code = 'INNO101'
  AND NOT EXISTS (
      SELECT 1 FROM course_student cs
      WHERE cs.course_id = c.id AND cs.student_id = s.student_id
  )
LIMIT 1;

-- 4. 幂等补齐示例作业（供新库首启演示）
INSERT INTO homework (course_id, title, description, deadline, total_score, status)
SELECT c.id, 'TRIZ 40条发明原理案例拆解', '结合日常工程或生活痛点，选取不少于2项TRIZ发明原理进行创新方案拆解分析。', DATE_ADD(NOW(), INTERVAL 7 DAY), 100, 'PUBLISHED'
FROM course c
WHERE c.course_code = 'INNO101'
  AND NOT EXISTS (SELECT 1 FROM homework h WHERE h.course_id = c.id)
LIMIT 1;

INSERT INTO homework (course_id, title, description, deadline, total_score, status)
SELECT c.id, '商业模式画布九宫格初稿', '围绕拟申报的大创项目撰写九宫格商业模式画布初稿并说明核心价值主张。', DATE_ADD(NOW(), INTERVAL 10 DAY), 100, 'PUBLISHED'
FROM course c
WHERE c.course_code = 'INNO204'
  AND NOT EXISTS (SELECT 1 FROM homework h WHERE h.course_id = c.id)
LIMIT 1;
