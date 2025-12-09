# 🚀 Stock Alert System - Server Setup Guide

## ✅ 已完成修复的问题

1. **环境变量配置** ✅
   - 创建了 `.env` 文件，正确存储 Resend API 密钥
   - 添加了 `dotenv` 依赖，确保后端正确读取环境变量

2. **后端服务器配置** ✅
   - 修复了 CORS 配置，支持跨域请求
   - 添加了 API 密钥验证，确保服务器启动时检查密钥
   - 改进了日志记录，提供更详细的错误信息

3. **前端 API 调用地址** ✅
   - 统一了所有 API 调用地址为 `http://localhost:3001`
   - 确保前端和后端通信一致性

4. **定时任务逻辑** ✅
   - 改进了定时任务的错误处理和日志记录
   - 添加了异步错误处理，防止定时任务崩溃

5. **Resend 配置** ✅
   - 使用已验证的 `onboarding@resend.dev` 作为发件人地址
   - 确保邮件不会被 Resend 系统阻止

## 🚀 启动服务器

### 步骤 1: 启动后端服务器
```bash
cd server
npm start
```

**预期输出：**
```
🚀 Stock Alert API server running on port 3001
📧 Resend API key configured: Yes
🌐 Server accessible from: http://localhost:3001 and http://26.26.26.1:3001
```

### 步骤 2: 启动前端应用
```bash
# 在新终端中
cd ..
npm run dev
```

**预期输出：**
```
Vite server running at http://localhost:5173
```

## 🧪 测试系统

### 测试后端连接
```bash
curl http://localhost:3001/api/health
```

**预期响应：**
```json
{"status":"OK","message":"Stock Alert API is running"}
```

### 测试邮件发送
1. 访问前端页面：`http://localhost:5173`
2. 导航到 "Stock Alerts" 页面
3. 设置您的邮箱地址
4. 启用自动监控或手动触发测试

## 🔧 故障排除

### 服务器无法启动
- 检查 `.env` 文件是否存在且包含正确的 API 密钥
- 确保端口 3001 没有被其他程序占用

### 邮件发送失败
- 检查 Resend API 密钥是否正确
- 验证发件人地址为 `onboarding@resend.dev`
- 检查网络连接是否正常

### 定时任务不工作
- 检查浏览器控制台是否有错误信息
- 确保前端页面保持打开状态（定时任务在前端执行）

## 📊 系统特性

- **5分钟监控间隔**：自动检查库存水平
- **24小时冷却期**：防止重复警报
- **多种警报类型**：缺货、库存临界、异常消耗
- **详细日志记录**：实时监控系统状态
- **CORS 支持**：前后端无缝通信

## 📧 邮件模板

系统使用专业的 HTML 邮件模板，包含：
- 响应式设计
- 清晰的警报信息
- 详细的产品数据
- 操作建议

系统现在应该可以正常工作了！如果仍有问题，请检查控制台日志获取详细错误信息。