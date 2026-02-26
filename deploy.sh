#!/bin/bash

# 🔨 多维表格系统 - 一键部署脚本
# 用法：bash deploy.sh

set -e

echo "=========================================="
echo "🔨 多维表格系统 - 开始部署"
echo "=========================================="

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查命令是否存在
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo -e "${RED}❌ 错误：$1 未安装${NC}"
        return 1
    fi
    return 0
}

# 检查前置条件
echo ""
echo "📋 检查前置条件..."

if ! check_command docker; then
    echo -e "${RED}请先安装 Docker: https://docs.docker.com/get-docker/${NC}"
    exit 1
fi

if ! check_command docker-compose; then
    # 尝试 docker compose (新版)
    if ! docker compose version &> /dev/null; then
        echo -e "${RED}请先安装 Docker Compose${NC}"
        exit 1
    fi
    DOCKER_COMPOSE_CMD="docker compose"
else
    DOCKER_COMPOSE_CMD="docker-compose"
fi

if ! check_command mysql; then
    echo -e "${YELLOW}⚠️  mysql 命令未找到，跳过数据库初始化，请手动执行 init.sql${NC}"
    SKIP_DB_INIT=true
else
    SKIP_DB_INIT=false
fi

echo -e "${GREEN}✅ 检查通过${NC}"

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "📂 工作目录：$SCRIPT_DIR"

# 初始化数据库
echo ""
echo "🗄️  初始化数据库..."

if [ "$SKIP_DB_INIT" = false ]; then
    read -p "MySQL 主机 (默认: 127.0.0.1): " MYSQL_HOST
    MYSQL_HOST=${MYSQL_HOST:-127.0.0.1}
    
    read -p "MySQL 端口 (默认: 3306): " MYSQL_PORT
    MYSQL_PORT=${MYSQL_PORT:-3306}
    
    read -p "MySQL 用户名 (默认: chuizi): " MYSQL_USER
    MYSQL_USER=${MYSQL_USER:-chuizi}
    
    read -sp "MySQL 密码 (默认: chuizi): " MYSQL_PASS
    echo ""
    MYSQL_PASS=${MYSQL_PASS:-chuizi}
    
    echo "正在连接 MySQL..."
    
    if mysql -h"$MYSQL_HOST" -P"$MYSQL_PORT" -u"$MYSQL_USER" -p"$MYSQL_PASS" -e "SELECT 1" &> /dev/null; then
        echo -e "${GREEN}✅ MySQL 连接成功${NC}"
        
        # 执行初始化脚本
        mysql -h"$MYSQL_HOST" -P"$MYSQL_PORT" -u"$MYSQL_USER" -p"$MYSQL_PASS" < init.sql
        echo -e "${GREEN}✅ 数据库初始化完成${NC}"
        
        # 更新 docker-compose.yml 中的数据库配置
        if [ "$MYSQL_HOST" != "127.0.0.1" ]; then
            # 如果不是 localhost，需要修改 backend 连接配置
            sed -i.bak "s/host.docker.internal/$MYSQL_HOST/g" docker-compose.yml
            echo "✅ 已更新数据库主机配置：$MYSQL_HOST"
        fi
    else
        echo -e "${RED}❌ MySQL 连接失败，请检查：${NC}"
        echo "   1. MySQL 是否运行"
        echo "   2. 用户名密码是否正确"
        echo "   3. 是否允许远程连接"
        echo ""
        echo "你可以手动执行数据库初始化："
        echo "  mysql -h $MYSQL_HOST -P $MYSQL_PORT -u $MYSQL_USER -p < init.sql"
        echo ""
        read -p "是否继续部署？(y/N): " CONTINUE
        if [ "$CONTINUE" != "y" ] && [ "$CONTINUE" != "Y" ]; then
            echo "部署已取消"
            exit 1
        fi
    fi
else
    echo -e "${YELLOW}⚠️  跳过数据库初始化${NC}"
    echo "请手动执行：mysql -u chuizi -pchuizi < init.sql"
fi

# 构建并启动
echo ""
echo "🐳 构建 Docker 镜像..."

$DOCKER_COMPOSE_CMD down 2>/dev/null || true
$DOCKER_COMPOSE_CMD build

echo ""
echo "🚀 启动服务..."

$DOCKER_COMPOSE_CMD up -d

# 等待服务启动
echo ""
echo "⏳ 等待服务启动..."
sleep 10

# 检查服务状态
echo ""
echo "📊 服务状态:"
$DOCKER_COMPOSE_CMD ps

# 检查后端是否就绪
echo ""
echo "🔍 检查后端服务..."
for i in {1..30}; do
    if curl -s http://localhost:3000/api/tables > /dev/null 2>&1; then
        echo -e "${GREEN}✅ 后端服务已就绪${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${YELLOW}⚠️  后端服务可能还未完全启动，请稍后检查${NC}"
    else
        echo -n "."
        sleep 2
    fi
done

# 显示访问信息
echo ""
echo "=========================================="
echo -e "${GREEN}🎉 部署完成！${NC}"
echo "=========================================="
echo ""
echo "📱 访问地址:"
echo "   前端：http://localhost:8080"
echo "   后端：http://localhost:3000/api"
echo ""
echo "📝 常用命令:"
echo "   查看日志：$DOCKER_COMPOSE_CMD logs -f"
echo "   停止服务：$DOCKER_COMPOSE_CMD down"
echo "   重启服务：$DOCKER_COMPOSE_CMD restart"
echo ""
echo "=========================================="
