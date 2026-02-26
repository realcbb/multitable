# 🔨 多维表格系统

类似飞书的简化版多维表格系统，支持表格和表单两种视图。

## 技术栈

- **前端**: React + TypeScript + Vite + Ant Design
- **后端**: Spring Boot 3 + Java 17 + MyBatis-Plus
- **数据库**: MySQL 8.0
- **部署**: Docker + docker-compose

## 功能特性

- ✅ 创建/删除表格
- ✅ 自定义字段（**文本、数字、日期、单选、多选、图片、语音**）
- ✅ 字段高级配置（**必填、校验规则、联动规则**）
- ✅ 表格视图（增删改查、**支持筛选+排序+分页**）
- ✅ **多字段高级筛选**（支持 AND/OR 逻辑）
- ✅ 表单视图（填写提交）
- ✅ **填表任务**（PC 创建任务，生成链接分享给移动端）
- ✅ **移动端填表页面**（响应式设计，支持微信打开）
- ✅ **数据导出**（CSV格式）
- ✅ **文件上传**（图片、语音）

## 快速开始

### 1. 数据库准备

确保宿主机 MySQL 8.0 运行，并创建数据库：

```sql
CREATE DATABASE chuizi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. 创建数据表

```sql
USE chuizi;

CREATE TABLE tables (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0
);

CREATE TABLE fields (
  id VARCHAR(36) PRIMARY KEY,
  table_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL, -- text, number, date, single_select, multi_select, image, voice
  options JSON,
  order_index INT DEFAULT 0,
  required TINYINT DEFAULT 0, -- 0-非必填，1-必填
  validation JSON, -- 校验规则: {"type": "phone", "min": 1, "max": 100}
  rules JSON, -- 联动规则
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0
);

CREATE TABLE records (
  id VARCHAR(36) PRIMARY KEY,
  table_id VARCHAR(36) NOT NULL,
  data JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted TINYINT DEFAULT 0,
  INDEX idx_table_id (table_id)
);
```

### 3. Docker 部署

```bash
# 构建并启动
docker-compose up -d --build

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

### 4. 访问

- **前端**: http://localhost:8080
- **后端 API**: http://localhost:3000/api

## API 接口

### 表格
- `POST /api/tables` - 创建表格
- `GET /api/tables` - 获取所有表格
- `GET /api/tables/{id}` - 获取表格详情（含字段）
- `DELETE /api/tables/{id}` - 删除表格
- `GET /api/tables/{id}/export` - 导出数据（CSV）

### 字段
- `POST /api/tables/{id}/fields` - 添加字段
- `PUT /api/fields/{id}` - 更新字段（选项、必填、校验规则、联动规则）
- `DELETE /api/fields/{id}` - 删除字段

### 记录
- `GET /api/tables/{id}/records` - 获取记录（支持分页、筛选、排序）
- `POST /api/tables/{id}/records` - 创建记录
- `PUT /api/records/{id}` - 更新记录
- `DELETE /api/records/{id}` - 删除记录
- `POST /api/tables/{id}/records/filter` - **多字段高级筛选**

### 填表任务
- `POST /api/tasks` - 创建任务
- `GET /api/tasks` - 获取任务列表
- `GET /api/tasks/{id}` - 获取任务详情
- `PUT /api/tasks/{id}` - 更新任务
- `DELETE /api/tasks/{id}` - 删除任务
- `GET /api/form/{shareToken}` - 移动端获取表单数据
- `POST /api/tasks/{id}/submissions` - 提交表单
- `GET /api/tasks/{id}/submissions` - 查看提交记录

### 文件上传
- `POST /api/upload/image` - 上传图片
- `POST /api/upload/voice` - 上传语音

## 开发模式

### 后端
```bash
cd backend
mvn spring-boot:run
```

### 前端
```bash
cd frontend
npm install
npm run dev
```

## 注意事项

- 后端连接宿主机 MySQL 使用 `host.docker.internal`
- 确保 MySQL 允许远程连接
- 防火墙需要开放 3306 端口

## 🐳 宿主机已有镜像

以下镜像已在 Mac 宿主机上存在，优先复用：

| 镜像 | 用途 |
|------|------|
| `node:22-slim` | 前端构建 |
| `nginx:alpine3.20-slim-arm64` | 前端运行 |
| `openjdk:17.0.2-slim-arm64` | 后端运行 |

---

**锤子 🔨 出品**
