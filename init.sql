-- 多维表格系统 - 数据库初始化脚本
-- 在 MySQL 8.0 中执行

CREATE DATABASE IF NOT EXISTS chuizi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE chuizi;

-- 表格定义表
CREATE TABLE IF NOT EXISTS tables (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_deleted (deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 字段定义表
CREATE TABLE IF NOT EXISTS fields (
  id VARCHAR(36) PRIMARY KEY,
  table_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL COMMENT 'text,number,date,single_select,multi_select',
  options JSON COMMENT '选项配置，用于单选/多选',
  order_index INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_table_id (table_id),
  INDEX idx_deleted (deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 数据记录表
CREATE TABLE IF NOT EXISTS records (
  id VARCHAR(36) PRIMARY KEY,
  table_id VARCHAR(36) NOT NULL,
  data JSON NOT NULL COMMENT '动态字段数据',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_table_id (table_id),
  INDEX idx_deleted (deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 填表任务表（新增）
CREATE TABLE IF NOT EXISTS form_tasks (
  id VARCHAR(36) PRIMARY KEY,
  table_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  share_token VARCHAR(64) UNIQUE NOT NULL COMMENT '分享令牌',
  status VARCHAR(20) DEFAULT 'active' COMMENT 'active,closed',
  expire_at TIMESTAMP NULL COMMENT '过期时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_table_id (table_id),
  INDEX idx_share_token (share_token),
  INDEX idx_deleted (deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 填表提交记录表（新增）
CREATE TABLE IF NOT EXISTS form_submissions (
  id VARCHAR(36) PRIMARY KEY,
  task_id VARCHAR(36) NOT NULL,
  table_id VARCHAR(36) NOT NULL,
  data JSON NOT NULL COMMENT '提交的数据',
  client_info JSON COMMENT '客户端信息',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_task_id (task_id),
  INDEX idx_table_id (table_id),
  INDEX idx_deleted (deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
