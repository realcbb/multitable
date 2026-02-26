# 🔨 升级说明

## 新增功能（2025-02-25）

### 1. 数据记录筛选和修改
- **筛选**: 表格视图支持按字段筛选
- **修改**: 点击编辑按钮可修改任意记录
- **删除**: 支持单条删除记录

### 2. 填表任务功能
- **PC 端创建任务**: 点击"创建填表任务"按钮
- **生成分享链接**: 自动生成长链接，可复制分享
- **移动端填表**: 手机打开链接即可填表
- **任务管理**: 查看任务列表、关闭任务、复制链接

### 3. Maven 构建优化
- **缓存优化**: Dockerfile 优化，优先缓存依赖下载
- **减少重复下载**: pom.xml 变化时才重新下载依赖

## 📋 升级步骤

### 1. 更新数据库（执行新表）
```bash
# 在宿主机执行
mysql -u chuizi -pchuizi chuizi << EOF
CREATE TABLE IF NOT EXISTS form_tasks (
  id VARCHAR(36) PRIMARY KEY,
  table_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  share_token VARCHAR(64) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'active',
  expire_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_table_id (table_id),
  INDEX idx_share_token (share_token)
);

CREATE TABLE IF NOT EXISTS form_submissions (
  id VARCHAR(36) PRIMARY KEY,
  task_id VARCHAR(36) NOT NULL,
  table_id VARCHAR(36) NOT NULL,
  data JSON NOT NULL,
  client_info JSON,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_task_id (task_id),
  INDEX idx_table_id (table_id)
);
EOF
```

### 2. 重新构建部署
```bash
cd multitable
docker-compose down
docker-compose up -d --build
```

### 3. 访问
- 管理后台：http://localhost:8080
- 填表页面：http://localhost:8080/form/{shareToken}

---

**锤子 🔨 出品**
