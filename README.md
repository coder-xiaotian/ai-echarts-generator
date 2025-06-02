# 🚀 AI ECharts 智能图表生成器

> 基于 Next.js + DeepSeek AI 的全栈 SaaS 图表生成平台

一个功能完整的商业级 AI 图表生成平台，用户可以通过自然语言描述生成专业的数据可视化图表，支持付费订阅、多轮对话优化、图表管理等完整的 SaaS 功能。

## ✨ 核心功能

### 🤖 AI 智能生成

- **智能图表推荐**: DeepSeek AI 分析数据特征，自动选择最适合的图表类型
- **多轮对话优化**: 支持连续对话，持续优化图表效果
- **自然语言处理**: 理解中文描述需求，智能生成配置

### 👥 用户系统

- **多种登录方式**: 邮箱注册、Google、GitHub OAuth
- **用户仪表板**: 图表管理、使用统计、订阅状态
- **图表保存分享**: 支持私有/公开分享，生成分享链接

### 💰 商业模式

- **订阅付费**: 集成 Stripe 支付，支持多种订阅计划
- **使用限制**: 基于订阅等级的月度使用次数限制
- **升级提醒**: 智能提醒用户升级订阅

### 📊 数据支持

- **多格式支持**: CSV、Excel、JSON 数据上传
- **智能解析**: 自动识别数据类型和结构
- **实时预览**: 即时生成图表预览

### 🎨 图表类型

- 折线图、柱状图、饼图、散点图、面积图
- 智能配色方案和交互效果
- 专业级图表配置和样式

## 🛠 技术栈

### 前端技术

- **Next.js 15**: React 全栈框架，App Router
- **HeroUI**: 现代化 React 组件库
- **Tailwind CSS**: 原子化 CSS 框架
- **ECharts**: 专业数据可视化库
- **Framer Motion**: 流畅动画效果

### 后端技术

- **Next.js API Routes**: 无服务器 API
- **Prisma**: 现代化数据库 ORM
- **SQLite**: 轻量级嵌入式数据库
- **NextAuth.js**: 全功能认证系统

### 第三方集成

- **DeepSeek API**: AI 智能分析
- **Stripe**: 支付处理和订阅管理
- **OAuth**: Google、GitHub 社交登录

## 🚀 快速开始

### 环境要求

- Node.js 18+
- Git
- SQLite (无需安装，自动创建)

### 1. 克隆项目

\`\`\`bash
git clone https://github.com/your-username/ai-echarts-generator.git
cd ai-echarts-generator
\`\`\`

### 2. 安装依赖

\`\`\`bash
npm install
\`\`\`

### 3. 环境配置

复制环境变量文件：
\`\`\`bash
cp env.example .env.local
\`\`\`

编辑 \`.env.local\` 文件，配置必要的环境变量：
\`\`\`env

# SQLite 数据库 (无需安装数据库服务器)

DATABASE_URL="file:./dev.db"

# NextAuth

NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# DeepSeek AI

NEXT_PUBLIC_DEEPSEEK_API_KEY="your-deepseek-api-key"

# Stripe（可选，用于支付功能）

STRIPE*SECRET_KEY="sk_test*..."
STRIPE*PUBLISHABLE_KEY="pk_test*..."
\`\`\`

### 4. 数据库设置

\`\`\`bash

# 生成 Prisma 客户端

npm run db:generate

# 创建 SQLite 数据库并推送模式

npm run db:push

# 初始化并检查数据库连接

npm run db:init
\`\`\`

### 5. 启动开发服务器

\`\`\`bash
npm run dev
\`\`\`

访问 http://localhost:3000

## 📸 产品截图

### 主页面

![主页面](./screenshots/homepage.png)

### AI 图表生成

![AI生成](./screenshots/ai-generation.png)

### 用户仪表板

![仪表板](./screenshots/dashboard.png)

### 订阅管理

![订阅](./screenshots/subscription.png)

## 💰 商业模式

### 免费版

- ✅ 每月 5 次图表生成
- ✅ 基础图表类型
- ✅ 标准 AI 分析
- ✅ 图表导出

### 专业版 ($29/月)

- ✅ 每月 100 次图表生成
- ✅ 高级图表类型
- ✅ 深度 AI 分析
- ✅ 图表分享功能
- ✅ 优先技术支持
- ✅ API 访问权限

### 企业版 ($99/月)

- ✅ 无限图表生成
- ✅ 所有图表类型
- ✅ 高级 AI 分析
- ✅ 团队协作功能
- ✅ 白标解决方案
- ✅ 专属客户服务
- ✅ API 无限制访问

## 🎯 使用场景

### 商业分析

- 销售数据分析
- 市场趋势报告
- 财务数据可视化
- KPI 指标监控

### 学术研究

- 实验数据分析
- 论文图表制作
- 统计结果展示
- 研究报告可视化

### 个人项目

- 个人数据分析
- 项目进度跟踪
- 生活数据统计
- 学习成果展示

## 🔧 API 文档

### 图表生成 API

\`\`\`http
POST /api/charts/generate
Content-Type: application/json
Authorization: Bearer {token}

{
"data": [...],
"description": "生成销售趋势折线图",
"conversationHistory": [...]
}
\`\`\`

### 图表管理 API

\`\`\`http
GET /api/charts
Authorization: Bearer {token}
\`\`\`

更多 API 文档请查看 [API 文档](./docs/api.md)

## 🔐 安全特性

- **数据安全**: 所有数据传输使用 HTTPS 加密
- **用户隐私**: 严格的数据访问控制和隐私保护
- **API 安全**: 请求验证、速率限制、输入验证
- **支付安全**: Stripe 安全支付处理

## 📈 性能优化

- **前端优化**: 代码分割、懒加载、缓存策略
- **后端优化**: 数据库索引、查询优化、连接池
- **CDN 加速**: 静态资源全球加速
- **缓存机制**: Redis 缓存热点数据

## 🌍 部署方案

### Vercel 部署（推荐）

- 一键部署到 Vercel
- 自动 HTTPS 和 CDN
- 无服务器函数支持

### Docker 部署

- 完整的 Docker 容器化
- 支持 Docker Compose
- 便于自部署和扩展

### 自定义服务器

- PM2 进程管理
- Nginx 反向代理
- 支持集群部署

详细部署指南请查看 [部署文档](./DEPLOYMENT.md)

## 🤝 贡献指南

我们欢迎社区贡献！请查看 [贡献指南](./CONTRIBUTING.md)

### 开发流程

1. Fork 项目
2. 创建特性分支
3. 提交代码变更
4. 创建 Pull Request

### 代码规范

- ESLint + Prettier 代码格式化
- 类型安全的 TypeScript
- 组件化开发模式

## 📄 许可证

本项目基于 MIT 许可证开源 - 查看 [LICENSE](./LICENSE) 文件

## 🎉 致谢

- [Next.js](https://nextjs.org/) - 强大的 React 框架
- [HeroUI](https://heroui.com/) - 优秀的 UI 组件库
- [ECharts](https://echarts.apache.org/) - 专业的图表库
- [DeepSeek](https://www.deepseek.com/) - 优秀的 AI 服务
- [Stripe](https://stripe.com/) - 可靠的支付平台

## 📞 联系我们

- 🌐 官网: [https://ai-charts.com](https://ai-charts.com)
- 📧 邮箱: support@ai-charts.com
- 💬 反馈: [GitHub Issues](https://github.com/your-username/ai-echarts-generator/issues)
- 📱 社交: [Twitter](https://twitter.com/ai_charts)

---

⭐ 如果这个项目对您有帮助，请给我们一个 Star！

🚀 立即体验：[在线演示](https://ai-charts.demo.com)
