# Backend Proxy Server

后端代理服务，提供天气 API 和 LLM API 的代理转发功能，解决跨域问题。

## 1) 配置环境变量

复制 `.env.example` 到 `.env` 并填写配置：

```bash
cp .env.example .env
```

必需配置：

- `QWEATHER_API_KEY`: 和风天气 API Key（获取地址：https://www.qweather.com/）

可选配置：

- `PORT` (默认 `3001`)
- `LLM_API_KEY`: LLM 服务 API Key
- `LLM_BASE_URL` (默认 `https://dashscope.aliyuncs.com/compatible-mode/v1`)
- `LLM_MODEL` (默认 `qwen3.6-plus`)

## 2) 启动服务器

```bash
# 只启动后端服务
npm run dev:server

# 同时启动前端和后端（推荐）
npm run dev:all
```

## 3) API 接口

### 天气 API

#### 获取实时天气
```
GET /api/weather/now?location=101010100
```

**参数：**
- `location`: 城市 ID（和风天气 Location ID）

**响应示例：**
```json
{
  "code": "200",
  "updateTime": "2024-01-01T12:00+08:00",
  "fxLink": "https://www.qweather.com",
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

#### 获取3天天气预报
```
GET /api/weather/3d?location=101010100
```

**参数：**
- `location`: 城市 ID

**响应示例：**
```json
{
  "code": "200",
  "daily": [
    {
      "fxDate": "2024-01-01",
      "tempMax": "28",
      "tempMin": "18",
      "textDay": "晴"
    }
  ]
}
```

#### 获取空气质量
```
GET /api/weather/air?location=101010100
```

### LLM API

#### 对话接口
```
POST /api/llm/chat
```

**请求体：**
```json
{
  "messages": [
    { "role": "system", "content": "You are a helpful assistant." },
    { "role": "user", "content": "你好" }
  ],
  "temperature": 0.7,
  "max_tokens": 512
}
```

### 健康检查
```
GET /health
```

**响应：**
```json
{
  "ok": true,
  "service": "backend-proxy"
}
```

## 4) 前端调用示例

```javascript
import axios from 'axios'

const apiClient = axios.create({
  baseURL: 'http://localhost:3001/api',
  timeout: 15000
})

// 获取天气数据
const weatherData = await apiClient.get('/weather/now', {
  params: { location: '101010100' }
})

// 获取天气预报
const forecastData = await apiClient.get('/weather/3d', {
  params: { location: '101010100' }
})
```

## 5) 架构说明

```
前端 (localhost:5173)
  ↓ 请求 /api/weather/now
后端代理 (localhost:3001)
  ↓ 转发到和风天气 API
和风天气 (devapi.qWeather.com)
  ↓ 返回数据
后端代理 (添加 CORS)
  ↓ 返回数据
前端 (成功获取)
```

**优势：**
- ✅ 解决跨域问题（CORS）
- ✅ 隐藏 API Key（安全性）
- ✅ 统一错误处理
- ✅ 可以添加缓存、限流等功能
