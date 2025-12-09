# 监控服务器设置指南

## 问题修复

已修复以下问题：

### 1. API端口配置错误 ✅
- **问题**：前端API客户端配置为 `localhost:3001`，但监控服务器运行在 `3004` 端口
- **修复**：更新 `src/utils/api-client.ts` 中的端口配置为 `3004`

### 2. 硬编码API调用 ✅
- **问题**：`Settings.tsx` 中直接使用 `fetch('http://localhost:3004/...')` 硬编码调用
- **修复**：改为使用统一的 `apiClient` 实例，确保端口一致性

### 3. 监控服务器未启动 ✅
- **问题**：连接被拒绝说明监控服务器没有运行
- **解决方案**：使用下面的启动脚本

## 启动监控服务器

### 方法1：使用启动脚本
```bash
cd "c:/Users/clare/codebuddy/Projects/MIS 2.js"
node start-monitoring-server.js
```

### 方法2：手动启动
```bash
cd "c:/Users/clare/codebuddy/Projects/MIS 2.js/server"
npm install
node monitoring-server.js
```

## 环境配置

监控服务器需要 `RESEND_API_KEY` 环境变量才能发送邮件。如果不存在 `.env` 文件，启动脚本会自动创建默认配置：

```env
RESEND_API_KEY=your_resend_api_key_here
ADMIN_EMAIL=admin@company.com
MONITORING_PORT=3004
```

**重要提示**：需要获取有效的 Resend API 密钥才能使用邮件功能。

## 验证修复

1. 启动监控服务器
2. 访问前端应用
3. 导航到设置页面
4. 测试邮件监控功能

服务器启动成功后，应该在控制台看到：
```
🚀 Monitoring API server running on port 3004
📧 Resend API key configured: Yes
👀 Monitoring enabled: false
📋 Admin email: admin@company.com
```

## 依赖检查

确保服务器目录已安装必要的依赖：
```bash
cd server
npm install express cors dotenv resend node-cron
```