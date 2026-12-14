-- =====================================================
-- V8: 创建知识点表
-- 用于存储从GitHub API获取的学习知识点
-- =====================================================

CREATE TABLE IF NOT EXISTS knowledge_point (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL COMMENT '知识点标题',
    content TEXT COMMENT '知识点内容',
    source VARCHAR(100) COMMENT '来源（如GitHub repo）',
    tags VARCHAR(500) COMMENT '标签（逗号分隔）',
    category VARCHAR(50) COMMENT '分类',
    difficulty VARCHAR(20) COMMENT '难度等级',
    author VARCHAR(100) COMMENT '作者',
    github_url VARCHAR(500) COMMENT 'GitHub原始URL',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_category (category),
    INDEX idx_source (source),
    FULLTEXT INDEX ft_content (title, content)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='知识点表';
