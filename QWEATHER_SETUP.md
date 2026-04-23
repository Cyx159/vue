# 和风天气API配置指南

## 获取API密钥

1. 访问 [和风天气官网](https://www.qweather.com/)
2. 注册并登录账号
3. 进入控制台，创建新项目
4. 获取API Key（免费版支持每日1000次调用）

## 配置API密钥

在 `src/views/TemperatureView.vue` 文件中找到以下代码：

```javascript
const QWEATHER_KEY = 'YOUR_QWEATHER_KEY' // 需要替换为实际的和风天气API密钥
```

将 `YOUR_QWEATHER_KEY` 替换为你从和风天气获取的实际API密钥。

## API说明

本项目使用的是和风天气的以下API接口：

1. **实时天气API**: `/v7/weather/now`
   - 获取当前温度、体感温度、湿度、风力风向、天气状况等

2. **3天天气预报API**: `/v7/weather/3d`
   - 获取未来3天的最高/最低温度和天气状况

## 功能特性

- ✅ 中国各省/直辖市/自治区天气查询
- ✅ 实时温度、体感温度、湿度、风力信息
- ✅ 高温预警（≥35°C）
- ✅ 极端天气预警（≥40°C、暴雨、雷暴、冰雹等）
- ✅ 未来3天天气预报
- ✅ 温度等级颜色标识
- ✅ 响应式设计，支持移动端

## 注意事项

1. 免费版API使用 `devapi.qweather.com` 域名
2. 付费版使用 `api.qweather.com` 域名
3. 请妥善保管API密钥，不要提交到公共代码库
4. 建议在生产环境中使用环境变量管理API密钥

## 环境变量配置（可选）

为了更好的安全性，建议使用环境变量：

1. 在项目根目录创建 `.env` 文件：
```
VITE_QWEATHER_KEY=your_actual_api_key_here
```

2. 修改代码中的配置：
```javascript
const QWEATHER_KEY = import.meta.env.VITE_QWEATHER_KEY
```

3. 确保 `.env` 文件已添加到 `.gitignore`

## 省份Location ID映射

项目已内置中国各省会城市的Location ID映射，包括：
- 34个省级行政区（省、直辖市、自治区、特别行政区）
- 每个省份使用省会城市作为代表

如需更精确的城市数据，可以在 `provinceLocationMap` 中添加更多城市ID。
