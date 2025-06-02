# DeepSeek API 配置说明

## 1. 获取 API 密钥

1. 访问 [DeepSeek 平台](https://platform.deepseek.com/)
2. 注册账号并登录
3. 在控制台中创建 API 密钥
4. 复制您的 API 密钥

## 2. 配置环境变量

在项目根目录创建 `.env.local` 文件，添加以下内容：

```bash
# DeepSeek API配置
DEEPSEEK_API_KEY=your_deepseek_api_key_here
NEXT_PUBLIC_DEEPSEEK_API_KEY=your_deepseek_api_key_here
```

**重要说明：**

- `DEEPSEEK_API_KEY` 用于服务端调用
- `NEXT_PUBLIC_DEEPSEEK_API_KEY` 用于客户端调用
- 请将 `your_deepseek_api_key_here` 替换为您的真实 API 密钥
- `.env.local` 文件已在 `.gitignore` 中，不会被提交到代码仓库

## 3. 重启开发服务器

配置完成后，重启 Next.js 开发服务器：

```bash
npm run dev
```

## 4. 测试 AI 功能

现在您可以在应用中使用真实的 DeepSeek AI 来分析数据和生成图表了！

## 故障排除

如果遇到问题：

1. **API 密钥错误**: 检查密钥是否正确配置
2. **网络问题**: 确保可以访问 `https://api.deepseek.com`
3. **额度不足**: 检查 DeepSeek 账户余额
4. **CORS 错误**: 在生产环境中建议使用服务端 API 路由

## API 使用说明

系统会自动调用 DeepSeek API 进行：

- 数据结构分析
- 图表类型推荐
- 智能配置生成
- 可视化建议

如果 API 调用失败，系统会自动回退到本地算法，确保功能正常运行。
