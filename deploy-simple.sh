#!/bin/bash

# 🔨 多维表格系统 - 极简部署脚本
# 用法：bash deploy-simple.sh

set -e

echo "🔨 开始部署..."

# 检查 Docker
if ! command -v docker &> /dev/null; then
    echo "❌ 错误：Docker 未安装"
    exit 1
fi

# 检查 docker-compose
if command -v docker-compose &> /dev/null; then
    DC="docker-compose"
elif docker compose version &> /dev/null; then
    DC="docker compose"
else
    echo "❌ 错误：Docker Compose 未安装"
    exit 1
fi

cd "$(dirname "$0")"

# 数据库初始化（可选）
if command -v mysql &> /dev/null; then
    echo "📦 初始化数据库..."
    mysql -u chuizi -pchuizi -e "CREATE DATABASE IF NOT EXISTS chuizi CHARACTER SET utf8mb4;" 2>/dev/null || true
    mysql -u chuizi -pchuizi chuizi < init.sql 2>/dev/null && echo "✅ 数据库就绪" || echo "⚠️ 数据库初始化失败，请手动执行"
fi

# 构建启动
echo "🐳 构建并启动..."
$DC down 2>/dev/null || true
$DC up -d --build

echo ""
echo "⏳ 等待启动..."
sleep 15

echo ""
echo "🎉 完成！"
echo "前端：http://localhost:8080"
echo "后端：http://localhost:3000/api"
echo ""
echo "查看日志：$DC logs -f"
