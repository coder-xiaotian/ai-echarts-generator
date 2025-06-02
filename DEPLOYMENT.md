# AI ECharts 智能图表生成器 - 完整部署指南

## 项目概述

这是一个基于 Next.js 的全栈 AI 图表生成平台，包含以下核心功能：

### 🚀 核心功能

- **AI 智能图表生成**: 基于 DeepSeek API 的智能图表推荐和生成
- **多轮对话优化**: 支持连续对话优化图表效果
- **用户认证系统**: 支持邮箱注册、Google、GitHub 登录
- **订阅付费模式**: 集成 Stripe 支付，支持多种订阅计划
- **图表管理**: 图表保存、分享、搜索、分类管理
- **使用限制控制**: 基于订阅计划的月度使用次数限制
- **数据分析统计**: 用户使用情况和性能监控

### 💰 商业模式

- **免费版**: 每月 5 次图表生成
- **专业版**: 每月 100 次图表生成 + 高级功能
- **企业版**: 无限制使用 + 团队协作功能

## 技术栈

### 前端

- **Next.js 15**: React 全栈框架
- **HeroUI**: 现代化 UI 组件库
- **Tailwind CSS**: 原子化 CSS 框架
- **ECharts**: 专业图表库
- **Framer Motion**: 动画库

### 后端

- **Next.js API Routes**: 服务端 API
- **Prisma**: 现代化数据库 ORM
- **PostgreSQL**: 主数据库
- **NextAuth.js**: 认证系统

### 支付与 AI

- **Stripe**: 支付处理
- **DeepSeek API**: AI 图表生成

## 环境准备

### 环境要求

- Node.js 18+
- Git
- SQLite (自动创建，无需安装)

### 1. 克隆项目

```bash
git clone https://github.com/your-username/ai-echarts-generator.git
cd ai-echarts-generator
```

### 2. 安装依赖

```bash
npm install
```

## 数据库配置

### 1. SQLite 数据库 (推荐用于开发和小规模部署)

SQLite 是一个轻量级的嵌入式数据库，无需安装和配置独立的数据库服务器，非常适合开发环境和中小型应用。

### 2. 配置环境变量

复制环境变量示例文件：

```bash
cp env.example .env.local
```

编辑 `.env.local` 文件：

```env
# SQLite 数据库 (自动创建在项目根目录)
DATABASE_URL="file:./dev.db"

# NextAuth 配置
NEXTAUTH_SECRET="生成一个随机密钥"
NEXTAUTH_URL="http://localhost:3000"

# DeepSeek AI
NEXT_PUBLIC_DEEPSEEK_API_KEY="你的DeepSeek API密钥"

# Stripe 配置（稍后配置）
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
```

### 3. 初始化数据库

```bash
# 生成 Prisma 客户端
npm run db:generate

# 推送数据库模式到 SQLite
npm run db:push

# 初始化数据库并检查连接
npm run db:init

# 查看数据库（可选）
npm run db:studio
```

**注意**: SQLite 数据库文件 `dev.db` 会自动在项目根目录创建，请确保将其添加到 `.gitignore` 中（已包含）。

## 第三方服务配置

### 1. DeepSeek AI API

1. 访问 [DeepSeek 官网](https://www.deepseek.com/)
2. 注册账号并获取 API 密钥
3. 在 `.env.local` 中配置：
   ```env
   NEXT_PUBLIC_DEEPSEEK_API_KEY="your-api-key"
   ```

### 2. Google OAuth（可选）

1. 访问 [Google Cloud Console](https://console.cloud.google.com/)
2. 创建项目和 OAuth 2.0 凭据
3. 配置重定向 URI: `http://localhost:3000/api/auth/callback/google`
4. 添加到环境变量：
   ```env
   GOOGLE_CLIENT_ID="your-client-id"
   GOOGLE_CLIENT_SECRET="your-client-secret"
   ```

### 3. GitHub OAuth（可选）

1. 访问 GitHub Settings > Developer settings > OAuth Apps
2. 创建新的 OAuth App
3. 配置回调 URL: `http://localhost:3000/api/auth/callback/github`
4. 添加到环境变量：
   ```env
   GITHUB_CLIENT_ID="your-client-id"
   GITHUB_CLIENT_SECRET="your-client-secret"
   ```

### 4. Stripe 支付配置

1. 注册 [Stripe 账号](https://stripe.com/)
2. 获取测试密钥
3. 创建产品和价格：
   - 专业版：月付 $29
   - 企业版：月付 $99
4. 配置环境变量：

   ```env
   STRIPE_SECRET_KEY="sk_test_..."
   STRIPE_PUBLISHABLE_KEY="pk_test_..."
   STRIPE_PRO_PRICE_ID="price_..."
   STRIPE_ENTERPRISE_PRICE_ID="price_..."
   ```

5. 配置 Webhook：
   - URL: `https://yourdomain.com/api/webhook/stripe`
   - 事件: `checkout.session.completed`, `customer.subscription.updated` 等

## 本地开发

### 1. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 2. 测试核心功能

1. **用户注册**: 访问 `/auth/signup` 创建账号
2. **上传数据**: 上传 CSV/Excel/JSON 文件
3. **AI 生成**: 描述需求生成图表
4. **图表管理**: 在仪表板查看和管理图表
5. **订阅升级**: 测试 Stripe 支付流程

## 生产部署

### 1. Vercel 部署（推荐）

#### 准备工作

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录 Vercel
vercel login
```

#### 数据库部署

使用 Supabase 或 PlanetScale：

**Supabase 方式:**

1. 访问 [Supabase](https://supabase.com/)
2. 创建新项目
3. 获取数据库连接字符串
4. 更新环境变量

**PlanetScale 方式:**

1. 访问 [PlanetScale](https://planetscale.com/)
2. 创建数据库
3. 获取连接字符串

#### 部署应用

```bash
# 部署到 Vercel
vercel

# 设置环境变量
vercel env add DATABASE_URL
vercel env add NEXTAUTH_SECRET
vercel env add NEXT_PUBLIC_DEEPSEEK_API_KEY
vercel env add STRIPE_SECRET_KEY
# ... 添加所有必要的环境变量

# 重新部署
vercel --prod
```

### 2. Docker 部署

#### 创建 Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
```

#### 部署命令

```bash
# 构建镜像
docker build -t ai-charts .

# 运行容器
docker run -p 3000:3000 --env-file .env.production ai-charts
```

### 3. 自定义服务器部署

#### 使用 PM2

```bash
# 安装 PM2
npm install -g pm2

# 构建项目
npm run build

# 启动应用
pm2 start npm --name "ai-charts" -- start

# 设置开机启动
pm2 startup
pm2 save
```

## 性能优化

### 1. 数据库优化

```sql
-- 创建索引
CREATE INDEX idx_charts_user_id ON charts(user_id);
CREATE INDEX idx_usage_logs_user_id ON usage_logs(user_id);
CREATE INDEX idx_usage_logs_created_at ON usage_logs(created_at);
```

### 2. 缓存策略

- Redis 缓存用户会话
- CDN 缓存静态资源
- API 响应缓存

### 3. 监控配置

- Vercel Analytics
- Sentry 错误监控
- Stripe Dashboard 支付监控

## 安全配置

### 1. 环境变量安全

- 使用强随机密钥
- 定期轮换 API 密钥
- 生产环境使用安全的环境变量管理

### 2. 数据库安全

- 启用 SSL 连接
- 定期备份数据
- 限制数据库访问权限

### 3. API 安全

- 实现速率限制
- 输入验证和清理
- CORS 配置

## 维护和监控

### 1. 日志管理

- 应用日志收集
- 错误监控告警
- 性能指标追踪

### 2. 备份策略

- 自动数据库备份
- 用户数据导出
- 灾难恢复计划

### 3. 更新维护

- 依赖包安全更新
- API 版本兼容性
- 用户功能反馈收集

## 故障排除

### 常见问题

1. **数据库连接失败**

   - 检查 DATABASE_URL 格式
   - 确认数据库服务运行状态
   - 验证网络连接

2. **AI API 调用失败**

   - 检查 API 密钥有效性
   - 确认 API 使用配额
   - 查看 API 响应错误

3. **支付功能异常**
   - 验证 Stripe 密钥配置
   - 检查 Webhook 端点
   - 确认产品价格 ID

### 联系支持

- 技术问题：查看项目 GitHub Issues
- 商务合作：联系项目维护者
- 安全问题：发送私密报告

---

## 📋 部署检查清单

### 开发环境

- [ ] Node.js 18+ 已安装
- [ ] SQLite 数据库已配置
- [ ] 环境变量已正确设置
- [ ] DeepSeek API 密钥已配置
- [ ] 数据库迁移已完成
- [ ] 本地开发服务器可正常启动

### 生产环境

- [ ] 生产数据库已准备
- [ ] 所有环境变量已配置
- [ ] SSL 证书已配置
- [ ] Stripe Webhook 已设置
- [ ] OAuth 回调 URL 已更新
- [ ] CDN 和缓存已配置
- [ ] 监控和告警已设置
- [ ] 备份策略已实施

部署完成后，您将拥有一个功能完整的 AI 图表生成 SaaS 平台！🎉
