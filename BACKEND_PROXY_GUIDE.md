# 🔧 后端代理配置指南

## 问题说明

### 原始问题
前端直接调用和风天气 API 时，会遇到以下问题：
- ❌ **跨域错误** (CORS) - 浏览器阻止跨域请求
- ❌ **Failed to fetch** - 网络请求失败
- ❌ **API Key 泄露** - 前端代码暴露密钥

### 解决方案
✅ **使用 Node.js 后端代理转发请求**
- 前端 → 后端 (localhost:3001) → 和风天气 API
- 后端添加 CORS 支持，解决跨域问题
- API Key 保存在后端，不会泄露

---

## 🚀 快速开始

### 第一步：配置 API Key

编辑 `.env` 文件：

```env
# 和风天气 API Key（必需）
QWEATHER_API_KEY=你的实际API密钥

# 端口（可选，默认 3001）
PORT=3001
```

**获取 API Key：**
1. 访问 https://www.qweather.com/
2. 注册并登录
3. 创建项目获取 API Key
4. 免费版支持每日 1000 次调用

### 第二步：启动服务

```bash
# 方式 1：同时启动前端和后端（推荐）
npm run dev:all

# 方式 2：分别启动
# 终端 1 - 启动后端
npm run dev:server

# 终端 2 - 启动前端
npm run dev
```

### 第三步：验证服务

访问以下地址验证服务是否正常：

- **健康检查**：http://localhost:3001/health
- **前端页面**：http://localhost:5173/

健康检查应返回：
```json
{
  "ok": true,
  "service": "backend-proxy"
}
```

---

## 📡 API 接口说明

### 1. 获取实时天气

**请求：**
```
GET http://localhost:3001/api/weather/now?location=101010100
```

**参数：**
- `location`: 城市 ID（和风天气 Location ID）

**成功响应：**
```json
{
  "code": "200",
  "updateTime": "2024-01-01T12:00+08:00",
  "now": {
    "temp": "25",
    "feelsLike": "26",
    "text": "晴",
    "windScale": "3",
    "windDir": "南风",
    "humidity": "60"
  }
}
```

**错误响应：**
```json
{
  "code": "400",
  "error": "Missing location parameter"
}
```

### 2. 获取3天天气预报

**请求：**
```
GET http://localhost:3001/api/weather/3d?location=101010100
```

**成功响应：**
```json
{
  "code": "200",
  "daily": [
    {
      "fxDate": "2024-01-01",
      "tempMax": "28",
      "tempMin": "18",
      "textDay": "晴"
    },
    {
      "fxDate": "2024-01-02",
      "tempMax": "30",
      "tempMin": "20",
      "textDay": "多云"
    }
  ]
}
```

### 3. 获取空气质量

**请求：**
```
GET http://localhost:3001/api/weather/air?location=101010100
```

---

## 🔍 测试 API

### 使用浏览器测试

直接在浏览器地址栏输入：
```
http://localhost:3001/api/weather/now?location=101010100
```

### 使用 curl 测试

```bash
# 测试实时天气
curl "http://localhost:3001/api/weather/now?location=101010100"

# 测试天气预报
curl "http://localhost:3001/api/weather/3d?location=101010100"

# 测试健康检查
curl "http://localhost:3001/health"
```

### 使用 Postman 测试

1. 打开 Postman
2. 创建新请求
3. 输入 URL：`http://localhost:3001/api/weather/now?location=101010100`
4. 点击 Send

---

## 🏗️ 架构说明

### 数据流

```
┌─────────────┐
│   前端页面   │  (localhost:5173)
│  Temperature │
│    View      │
└──────┬──────┘
       │
       │ Axios 请求
       │ GET /api/weather/now?location=101010100
       ▼
┌─────────────┐
│  Node.js    │  (localhost:3001)
│  后端代理    │  - 添加 CORS
│  Express    │  - 转发请求
└──────┬──────┘
       │
       │ Fetch 请求
       │ 添加 API Key
       ▼
┌─────────────┐
│  和风天气   │  (devapi.qWeather.com)
│   API       │  - 验证 API Key
│             │  - 返回数据
└──────┬──────┘
       │
       │ 原始响应
       ▼
┌─────────────┐
│  Node.js    │
│  后端代理    │  - 添加 CORS 头
│             │  - 返回给前端
└──────┬──────┘
       │
       │ 带 CORS 的响应
       ▼
┌─────────────┐
│   前端页面   │  ✅ 成功获取数据
│             │  - 更新 UI
└─────────────┘
```

### 代码位置

```
项目根目录/
├── server/
│   └── index.js          ← 后端代理代码（天气 API 路由在这里）
├── src/
│   └── api/
│       ├── request.js    ← Axios 配置（指向后端）
│       └── weather.js    ← 天气 API 封装（调用后端接口）
└── .env                  ← 环境变量（API Key）
```

---

## ✅ 优势对比

### 迁移前（直接调用）
```
前端 → ❌ 跨域被阻止 → 和风天气 API
```
- ❌ 浏览器 CORS 限制
- ❌ Failed to fetch 错误
- ❌ API Key 暴露在前端代码
- ❌ 无法控制请求频率

### 迁移后（后端代理）
```
前端 → ✅ 后端代理 → ✅ 和风天气 API
      (同源请求)      (服务器端请求)
```
- ✅ 无跨域问题（CORS 已配置）
- ✅ 稳定的请求转发
- ✅ API Key 安全存储在后端
- ✅ 可以添加缓存、限流等功能

---

## 🛠️ 故障排查

### 问题 1：后端启动失败

**错误信息：**
```
Error: Server missing QWeather API key
```

**解决方案：**
1. 检查 `.env` 文件是否存在
2. 确认 `QWEATHER_API_KEY` 已配置
3. 重启后端服务

### 问题 2：前端请求失败

**错误信息：**
```
Failed to fetch
ERR_CONNECTION_REFUSED
```

**解决方案：**
1. 确认后端服务已启动（`npm run dev:server`）
2. 检查后端是否运行在 3001 端口
3. 访问 http://localhost:3001/health 验证

### 问题 3：API 返回错误

**错误信息：**
```
{ "code": "401", "error": "Invalid API key" }
```

**解决方案：**
1. 检查 API Key 是否正确
2. 确认和风天气账号状态正常
3. 检查是否超出每日调用限额

### 问题 4：跨域错误仍然存在

**错误信息：**
```
Access to fetch at '...' from origin '...' has been blocked by CORS policy
```

**解决方案：**
1. 确认请求的是后端地址（`localhost:3001`）
2. 不要直接调用和风天气 API
3. 检查 `server/index.js` 中的 `app.use(cors())` 是否存在

---

## 🔒 安全建议

### 1. 保护 API Key

```bash
# ✅ 正确：添加到 .gitignore
echo ".env" >> .gitignore

# ❌ 错误：提交到 Git
git add .env  # 不要这样做！
```

### 2. 环境变量管理

创建 `.env.example` 文件（可以提交）：
```env
QWEATHER_API_KEY=YOUR_API_KEY_HERE
PORT=3001
```

实际 `.env` 文件（不要提交）：
```env
QWEATHER_API_KEY=你的真实密钥
PORT=3001
```

### 3. 生产环境部署

生产环境应该：
- ✅ 使用环境变量，不写死在代码中
- ✅ 配置 HTTPS
- ✅ 添加请求限流
- ✅ 记录访问日志
- ✅ 设置 CORS 白名单

---

## 📊 性能优化建议

### 1. 添加缓存

```javascript
// server/index.js
const cache = new Map()
const CACHE_DURATION = 5 * 60 * 1000 // 5分钟

app.get('/api/weather/now', async (req, res) => {
  const { location } = req.query
  const cacheKey = `weather:${location}`
  
  // 检查缓存
  const cached = cache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return res.json(cached.data)
  }
  
  // 请求 API
  const response = await fetch(url)
  const data = await response.json()
  
  // 更新缓存
  cache.set(cacheKey, {
    data,
    timestamp: Date.now()
  })
  
  return res.json(data)
})
```

### 2. 添加请求限流

```javascript
import rateLimit from 'express-rate-limit'

const weatherLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100, // 最多100次请求
  message: 'Too many requests'
})

app.use('/api/weather', weatherLimiter)
```

---

## 📝 开发调试

### 查看后端日志

启动后端时会显示：
```
✅ Backend proxy server running at http://localhost:3001
   - LLM API: POST /api/llm/chat
   - Weather API: GET /api/weather/now, /api/weather/3d, /api/weather/air
   - Health check: GET /health
```

### 开启详细日志

在 `server/index.js` 中添加：

```javascript
// 请求日志中间件
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`)
  next()
})
```

### 前端调试

在浏览器 DevTools 中：
1. 打开 Network 面板
2. 查看请求详情
3. 检查请求 URL 是否为 `localhost:3001`
4. 查看响应数据

---

## 🎯 总结

### 核心要点

1. **前端不直接调用第三方 API**
   - 所有请求通过后端代理
   - 避免跨域问题

2. **API Key 只存在后端**
   - 前端代码不包含密钥
   - 提高安全性

3. **统一错误处理**
   - 后端统一处理 API 错误
   - 前端只需处理一种响应格式

4. **易于扩展**
   - 可以添加缓存
   - 可以添加限流
   - 可以添加日志

### 下一步

- ✅ 配置 API Key
- ✅ 启动后端服务
- ✅ 测试 API 接口
- ✅ 开始使用天气功能

**现在你可以稳定地获取天气数据，不再遇到 Failed to fetch 错误！** 🎉
