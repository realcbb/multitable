# 📦 文件存储配置

支持本地存储和 MinIO 对象存储两种方式，通过环境变量切换。

## 🔧 配置方式

### 方案 A：本地存储（默认）

```bash
# .env 文件
STORAGE_TYPE=local
```

**特点：**
- ✅ 简单，无需额外服务
- ✅ 开发测试方便
- ❌ 扩展性差，不适合多实例部署

**存储路径：**
- 图片：`./uploads/images/`
- 语音：`./uploads/voices/`

**访问 URL：**
- `http://localhost:3000/uploads/images/xxx.jpg`

---

### 方案 B：MinIO 对象存储

```bash
# .env 文件
STORAGE_TYPE=minio
MINIO_ENDPOINT=http://minio:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=multitable
```

**特点：**
- ✅ 支持分布式存储
- ✅ 适合生产环境
- ✅ 兼容 S3 API
- ❌ 需要额外部署 MinIO 服务

**启动 MinIO：**
```bash
docker-compose --profile minio up -d
```

**访问 MinIO 控制台：**
- http://localhost:9001
- 账号：minioadmin
- 密码：minioadmin

---

## 🚀 部署

### 本地存储
```bash
docker-compose up -d
```

### MinIO 存储
```bash
# 启动 MinIO + 应用
docker-compose --profile minio up -d
```

---

## 📋 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `STORAGE_TYPE` | 存储类型：local/minio | local |
| `STORAGE_LOCAL_PATH` | 本地存储路径 | /app/uploads |
| `STORAGE_LOCAL_BASE_URL` | 本地访问基础 URL | http://localhost:3000/uploads |
| `MINIO_ENDPOINT` | MinIO 地址 | http://minio:9000 |
| `MINIO_ACCESS_KEY` | MinIO 访问密钥 | minioadmin |
| `MINIO_SECRET_KEY` | MinIO 密钥 | minioadmin |
| `MINIO_BUCKET` | MinIO 桶名 | multitable |

---

## 📝 API 接口

### 上传图片
```bash
POST /api/upload/image
Content-Type: multipart/form-data

file: <image file>

Response:
{
  "success": true,
  "url": "http://localhost:3000/uploads/images/xxx.jpg"
}
```

### 上传语音
```bash
POST /api/upload/voice
Content-Type: multipart/form-data

file: <audio file>

Response:
{
  "success": true,
  "url": "http://localhost:3000/uploads/voices/xxx.mp3"
}
```

---

**锤子 🔨 出品**
