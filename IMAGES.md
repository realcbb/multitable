# 🐳 宿主机已有镜像

## Mac 宿主机上的镜像

以下镜像已在 Mac 上存在，构建 Docker 时优先复用：

| 镜像 | 版本 | 用途 |
|------|------|------|
| `node` | `22-slim` | 前端构建 |
| `nginx` | `alpine3.20-slim-arm64` | 前端运行 |
| `openjdk` | `17.0.2-slim-arm64` | 后端运行 |

## 当前 Dockerfile 使用的镜像

### 前端 (frontend/Dockerfile)
```dockerfile
FROM node:22-slim AS build          # ✅ 已有
FROM nginx:alpine3.20-slim-arm64    # ✅ 已有
```

### 后端 (backend/Dockerfile)
```dockerfile
FROM maven:3.9-eclipse-temurin-17 AS build   # ❓ 待确认
FROM openjdk:17.0.2-slim-arm64               # ✅ 已有
```

---

**锤子 🔨 记录**
