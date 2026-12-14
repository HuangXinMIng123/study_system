-- ============================================
-- 模拟数据插入脚本
-- 用于快速建课模块测试
-- ============================================
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- 清理现有数据（谨慎使用）
-- DELETE FROM course_student;
-- DELETE FROM ppt_parse_result;
-- DELETE FROM resource_version;
-- DELETE FROM resource;
-- DELETE FROM chapter;
-- DELETE FROM course_package;
-- DELETE FROM course;

-- ============================================
-- 1. 插入教师数据（假设教师表已存在）
-- ============================================
-- 注意：这里假设有一个teacher表，如果没有，需要先创建
-- 教师ID: 1-张老师, 2-李老师, 3-王老师

-- ============================================
-- 2. 插入课程数据
-- ============================================
INSERT INTO
    course (
        id,
        name,
        course_code,
        teacher_id,
        semester,
        course_type,
        credit,
        total_hours,
        template_id,
        status,
        create_time,
        update_time
    )
VALUES (
        1,
        '数据结构与算法',
        'CS101',
        1,
        '2024春季',
        '理论课',
        4.0,
        64,
        1,
        'PUBLISHED',
        NOW(),
        NOW()
    ),
    (
        2,
        'Java程序设计',
        'CS102',
        1,
        '2024春季',
        '理论课',
        3.5,
        56,
        1,
        'PUBLISHED',
        NOW(),
        NOW()
    ),
    (
        3,
        '数据库系统原理',
        'CS201',
        2,
        '2024春季',
        '理论课',
        4.0,
        64,
        1,
        'PUBLISHED',
        NOW(),
        NOW()
    ),
    (
        4,
        'Web开发实验',
        'CS301',
        2,
        '2024春季',
        '实验课',
        2.0,
        32,
        2,
        'PUBLISHED',
        NOW(),
        NOW()
    ),
    (
        5,
        '软件工程实训',
        'CS401',
        3,
        '2024春季',
        '实训课',
        3.0,
        48,
        3,
        'DRAFT',
        NOW(),
        NOW()
    ),
    (
        6,
        '计算机网络',
        'CS202',
        1,
        '2024秋季',
        '理论课',
        4.0,
        64,
        1,
        'DRAFT',
        NOW(),
        NOW()
    ),
    (
        7,
        '操作系统',
        'CS203',
        2,
        '2024秋季',
        '理论课',
        4.0,
        64,
        1,
        'DRAFT',
        NOW(),
        NOW()
    ),
    (
        8,
        '人工智能导论',
        'CS501',
        3,
        '2024秋季',
        '通识课',
        2.0,
        32,
        4,
        'DRAFT',
        NOW(),
        NOW()
    );

-- ============================================
-- 3. 插入学生名单数据
-- ============================================
-- 为课程1（数据结构与算法）添加学生
INSERT INTO
    course_student (
        course_id,
        student_id,
        student_name,
        department,
        class_name,
        sync_time,
        create_time
    )
VALUES (
        1,
        '2021001',
        '张三',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021002',
        '李四',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021003',
        '王五',
        '计算机学院',
        '计算机2021-2班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021004',
        '赵六',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021005',
        '钱七',
        '计算机学院',
        '计算机2021-2班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021006',
        '孙八',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021007',
        '周九',
        '计算机学院',
        '计算机2021-2班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021008',
        '吴十',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021009',
        '郑十一',
        '计算机学院',
        '计算机2021-2班',
        NOW(),
        NOW()
    ),
    (
        1,
        '2021010',
        '王十二',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    );

-- 为课程2（Java程序设计）添加学生
INSERT INTO
    course_student (
        course_id,
        student_id,
        student_name,
        department,
        class_name,
        sync_time,
        create_time
    )
VALUES (
        2,
        '2021001',
        '张三',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        2,
        '2021002',
        '李四',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        2,
        '2021003',
        '王五',
        '计算机学院',
        '计算机2021-2班',
        NOW(),
        NOW()
    ),
    (
        2,
        '2021011',
        '李明',
        '计算机学院',
        '计算机2021-3班',
        NOW(),
        NOW()
    ),
    (
        2,
        '2021012',
        '张伟',
        '计算机学院',
        '计算机2021-3班',
        NOW(),
        NOW()
    ),
    (
        2,
        '2021013',
        '刘洋',
        '计算机学院',
        '计算机2021-3班',
        NOW(),
        NOW()
    ),
    (
        2,
        '2021014',
        '陈静',
        '计算机学院',
        '计算机2021-3班',
        NOW(),
        NOW()
    ),
    (
        2,
        '2021015',
        '杨帆',
        '计算机学院',
        '计算机2021-3班',
        NOW(),
        NOW()
    );

-- 为课程3（数据库系统原理）添加学生
INSERT INTO
    course_student (
        course_id,
        student_id,
        student_name,
        department,
        class_name,
        sync_time,
        create_time
    )
VALUES (
        3,
        '2020001',
        '马云',
        '计算机学院',
        '计算机2020-1班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020002',
        '马化腾',
        '计算机学院',
        '计算机2020-1班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020003',
        '李彦宏',
        '计算机学院',
        '计算机2020-2班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020004',
        '刘强东',
        '计算机学院',
        '计算机2020-1班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020005',
        '张一鸣',
        '计算机学院',
        '计算机2020-2班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020006',
        '雷军',
        '计算机学院',
        '计算机2020-1班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020007',
        '周鸿祎',
        '计算机学院',
        '计算机2020-2班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020008',
        '丁磊',
        '计算机学院',
        '计算机2020-1班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020009',
        '王兴',
        '计算机学院',
        '计算机2020-2班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020010',
        '程维',
        '计算机学院',
        '计算机2020-1班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020011',
        '张勇',
        '计算机学院',
        '计算机2020-2班',
        NOW(),
        NOW()
    ),
    (
        3,
        '2020012',
        '沈南鹏',
        '计算机学院',
        '计算机2020-1班',
        NOW(),
        NOW()
    );

-- 为课程4（Web开发实验）添加学生
INSERT INTO
    course_student (
        course_id,
        student_id,
        student_name,
        department,
        class_name,
        sync_time,
        create_time
    )
VALUES (
        4,
        '2021001',
        '张三',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        4,
        '2021002',
        '李四',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        4,
        '2021003',
        '王五',
        '计算机学院',
        '计算机2021-2班',
        NOW(),
        NOW()
    ),
    (
        4,
        '2021004',
        '赵六',
        '计算机学院',
        '计算机2021-1班',
        NOW(),
        NOW()
    ),
    (
        4,
        '2021005',
        '钱七',
        '计算机学院',
        '计算机2021-2班',
        NOW(),
        NOW()
    );

-- ============================================
-- 4. 插入章节数据
-- ============================================
-- 课程1（数据结构与算法）的章节
INSERT INTO
    chapter (
        id,
        course_id,
        name,
        parent_id,
        order_index,
        description,
        create_time,
        update_time
    )
VALUES (
        1,
        1,
        '第一章：绪论',
        NULL,
        1,
        '数据结构的基本概念',
        NOW(),
        NOW()
    ),
    (
        2,
        1,
        '1.1 什么是数据结构',
        1,
        1,
        '数据结构的定义和重要性',
        NOW(),
        NOW()
    ),
    (
        3,
        1,
        '1.2 基本概念和术语',
        1,
        2,
        '数据、数据元素、数据项等概念',
        NOW(),
        NOW()
    ),
    (
        4,
        1,
        '第二章：线性表',
        NULL,
        2,
        '线性表的定义和操作',
        NOW(),
        NOW()
    ),
    (
        5,
        1,
        '2.1 线性表的定义',
        4,
        1,
        '线性表的逻辑结构',
        NOW(),
        NOW()
    ),
    (
        6,
        1,
        '2.2 顺序存储结构',
        4,
        2,
        '顺序表的实现',
        NOW(),
        NOW()
    ),
    (
        7,
        1,
        '2.3 链式存储结构',
        4,
        3,
        '单链表、双链表、循环链表',
        NOW(),
        NOW()
    ),
    (
        8,
        1,
        '第三章：栈和队列',
        NULL,
        3,
        '栈和队列的定义和应用',
        NOW(),
        NOW()
    ),
    (
        9,
        1,
        '3.1 栈',
        8,
        1,
        '栈的定义和操作',
        NOW(),
        NOW()
    ),
    (
        10,
        1,
        '3.2 队列',
        8,
        2,
        '队列的定义和操作',
        NOW(),
        NOW()
    );

-- 课程2（Java程序设计）的章节
INSERT INTO
    chapter (
        id,
        course_id,
        name,
        parent_id,
        order_index,
        description,
        create_time,
        update_time
    )
VALUES (
        11,
        2,
        '第一章：Java语言概述',
        NULL,
        1,
        'Java的特点和发展历史',
        NOW(),
        NOW()
    ),
    (
        12,
        2,
        '第二章：Java基本语法',
        NULL,
        2,
        '变量、数据类型、运算符',
        NOW(),
        NOW()
    ),
    (
        13,
        2,
        '第三章：面向对象编程',
        NULL,
        3,
        '类、对象、继承、多态',
        NOW(),
        NOW()
    ),
    (
        14,
        2,
        '第四章：异常处理',
        NULL,
        4,
        'try-catch-finally机制',
        NOW(),
        NOW()
    ),
    (
        15,
        2,
        '第五章：集合框架',
        NULL,
        5,
        'List、Set、Map的使用',
        NOW(),
        NOW()
    );

-- 课程3（数据库系统原理）的章节
INSERT INTO
    chapter (
        id,
        course_id,
        name,
        parent_id,
        order_index,
        description,
        create_time,
        update_time
    )
VALUES (
        16,
        3,
        '第一章：数据库系统概述',
        NULL,
        1,
        '数据库的基本概念',
        NOW(),
        NOW()
    ),
    (
        17,
        3,
        '第二章：关系数据库',
        NULL,
        2,
        '关系模型和关系代数',
        NOW(),
        NOW()
    ),
    (
        18,
        3,
        '第三章：SQL语言',
        NULL,
        3,
        'DDL、DML、DCL语句',
        NOW(),
        NOW()
    ),
    (
        19,
        3,
        '第四章：数据库设计',
        NULL,
        4,
        'ER模型和范式理论',
        NOW(),
        NOW()
    ),
    (
        20,
        3,
        '第五章：事务管理',
        NULL,
        5,
        'ACID特性和并发控制',
        NOW(),
        NOW()
    );

-- ============================================
-- 5. 插入资源数据
-- ============================================
-- 课程1的资源
INSERT INTO
    resource (
        id,
        course_id,
        chapter_id,
        name,
        type,
        file_size,
        file_url,
        file_identifier,
        uploader_id,
        current_version,
        upload_time,
        update_time
    )
VALUES (
        1,
        1,
        1,
        '第一章-绪论.pptx',
        'PPT',
        2048576,
        'http://localhost:9000/course-resources/course-1/chapter-1-intro.pptx',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    ),
    (
        2,
        1,
        4,
        '第二章-线性表.pptx',
        'PPT',
        3145728,
        'http://localhost:9000/course-resources/course-1/chapter-2-linear-list.pptx',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    ),
    (
        3,
        1,
        8,
        '第三章-栈和队列.pptx',
        'PPT',
        2621440,
        'http://localhost:9000/course-resources/course-1/chapter-3-stack-queue.pptx',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    ),
    (
        4,
        1,
        NULL,
        '数据结构教学大纲.pdf',
        'PDF',
        524288,
        'http://localhost:9000/course-resources/course-1/syllabus.pdf',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    ),
    (
        5,
        1,
        NULL,
        '课程介绍视频.mp4',
        'VIDEO',
        52428800,
        'http://localhost:9000/course-resources/course-1/intro-video.mp4',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    );

-- 课程2的资源
INSERT INTO
    resource (
        id,
        course_id,
        chapter_id,
        name,
        type,
        file_size,
        file_url,
        file_identifier,
        uploader_id,
        current_version,
        upload_time,
        update_time
    )
VALUES (
        6,
        2,
        11,
        'Java语言概述.pptx',
        'PPT',
        1572864,
        'http://localhost:9000/course-resources/course-2/chapter-1-overview.pptx',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    ),
    (
        7,
        2,
        12,
        'Java基本语法.pptx',
        'PPT',
        2097152,
        'http://localhost:9000/course-resources/course-2/chapter-2-syntax.pptx',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    ),
    (
        8,
        2,
        13,
        '面向对象编程.pptx',
        'PPT',
        3670016,
        'http://localhost:9000/course-resources/course-2/chapter-3-oop.pptx',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    ),
    (
        9,
        2,
        NULL,
        'Java编程规范.pdf',
        'PDF',
        1048576,
        'http://localhost:9000/course-resources/course-2/coding-standards.pdf',
        UUID(),
        1,
        1,
        NOW(),
        NOW()
    );

-- 课程3的资源
INSERT INTO
    resource (
        id,
        course_id,
        chapter_id,
        name,
        type,
        file_size,
        file_url,
        file_identifier,
        uploader_id,
        current_version,
        upload_time,
        update_time
    )
VALUES (
        10,
        3,
        16,
        '数据库系统概述.pptx',
        'PPT',
        2359296,
        'http://localhost:9000/course-resources/course-3/chapter-1-overview.pptx',
        UUID(),
        2,
        1,
        NOW(),
        NOW()
    ),
    (
        11,
        3,
        17,
        '关系数据库.pptx',
        'PPT',
        2883584,
        'http://localhost:9000/course-resources/course-3/chapter-2-relational.pptx',
        UUID(),
        2,
        1,
        NOW(),
        NOW()
    ),
    (
        12,
        3,
        18,
        'SQL语言教程.pptx',
        'PPT',
        4194304,
        'http://localhost:9000/course-resources/course-3/chapter-3-sql.pptx',
        UUID(),
        2,
        1,
        NOW(),
        NOW()
    ),
    (
        13,
        3,
        NULL,
        'MySQL安装指南.pdf',
        'PDF',
        786432,
        'http://localhost:9000/course-resources/course-3/mysql-install.pdf',
        UUID(),
        2,
        1,
        NOW(),
        NOW()
    ),
    (
        14,
        3,
        NULL,
        '数据库设计案例.mp4',
        'VIDEO',
        104857600,
        'http://localhost:9000/course-resources/course-3/design-case.mp4',
        UUID(),
        2,
        1,
        NOW(),
        NOW()
    );

-- ============================================
-- 6. 插入资源版本数据
-- ============================================
-- 为资源1添加版本历史
INSERT INTO
    resource_version (
        resource_id,
        version_number,
        file_url,
        file_size,
        upload_time,
        uploader_id,
        is_current
    )
VALUES (
        1,
        1,
        'http://localhost:9000/course-resources/course-1/chapter-1-intro.pptx',
        2048576,
        NOW(),
        1,
        TRUE
    );

-- 为资源2添加版本历史（有2个版本）
INSERT INTO
    resource_version (
        resource_id,
        version_number,
        file_url,
        file_size,
        upload_time,
        uploader_id,
        is_current
    )
VALUES (
        2,
        1,
        'http://localhost:9000/course-resources/course-1/chapter-2-linear-list-v1.pptx',
        3000000,
        DATE_SUB(NOW(), INTERVAL 7 DAY),
        1,
        FALSE
    ),
    (
        2,
        2,
        'http://localhost:9000/course-resources/course-1/chapter-2-linear-list.pptx',
        3145728,
        NOW(),
        1,
        TRUE
    );

-- ============================================
-- 7. 插入PPT解析结果数据
-- ============================================
INSERT INTO
    ppt_parse_result (
        resource_id,
        parse_status,
        accuracy_rate,
        chapters_generated,
        questions_generated,
        keywords,
        error_message,
        parse_time,
        create_time
    )
VALUES (
        1,
        'SUCCESS',
        92.50,
        3,
        5,
        '["数据结构", "算法", "抽象数据类型", "时间复杂度", "空间复杂度"]',
        NULL,
        NOW(),
        NOW()
    ),
    (
        2,
        'SUCCESS',
        88.30,
        4,
        6,
        '["线性表", "顺序表", "链表", "时间复杂度", "空间复杂度"]',
        NULL,
        NOW(),
        NOW()
    ),
    (
        3,
        'SUCCESS',
        90.00,
        3,
        4,
        '["栈", "队列", "后进先出", "先进先出", "应用场景"]',
        NULL,
        NOW(),
        NOW()
    ),
    (
        6,
        'SUCCESS',
        85.00,
        2,
        3,
        '["Java", "JVM", "跨平台", "面向对象"]',
        NULL,
        NOW(),
        NOW()
    ),
    (
        10,
        'PENDING',
        NULL,
        NULL,
        NULL,
        NULL,
        NULL,
        NULL,
        NOW()
    );

-- ============================================
-- 8. 插入课程包数据
-- ============================================
INSERT INTO
    course_package (
        course_id,
        version,
        package_url,
        package_size,
        share_scope,
        creator_id,
        create_time,
        download_count
    )
VALUES (
        1,
        'v1.0.0',
        'http://localhost:9000/course-packages/course-1-v1.0.0.zip',
        62914560,
        'SCHOOL',
        1,
        NOW(),
        15
    ),
    (
        2,
        'v1.0.0',
        'http://localhost:9000/course-packages/course-2-v1.0.0.zip',
        41943040,
        'DEPARTMENT',
        1,
        NOW(),
        8
    ),
    (
        3,
        'v1.0.0',
        'http://localhost:9000/course-packages/course-3-v1.0.0.zip',
        125829120,
        'PUBLIC',
        2,
        NOW(),
        32
    );

-- ============================================
-- 完成
-- ============================================
SELECT '模拟数据插入完成！' AS message;

-- 验证数据
SELECT '课程数量：' AS info, COUNT(*) AS count
FROM course
UNION ALL
SELECT '学生选课数量：', COUNT(*)
FROM course_student
UNION ALL
SELECT '章节数量：', COUNT(*)
FROM chapter
UNION ALL
SELECT '资源数量：', COUNT(*)
FROM resource
UNION ALL
SELECT '资源版本数量：', COUNT(*)
FROM resource_version
UNION ALL
SELECT 'PPT解析记录：', COUNT(*)
FROM ppt_parse_result
UNION ALL
SELECT '课程包数量：', COUNT(*)
FROM course_package;