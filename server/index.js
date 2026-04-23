import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

// 加载环境变量
dotenv.config()

const app = express()
const port = process.env.PORT || 3001

// 中间件配置
app.use(cors())
app.use(express.json({ limit: '1mb' }))

// LLM 配置 (阿里云百炼)
const providerBaseUrl = process.env.LLM_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const providerModel = process.env.LLM_MODEL || 'qwen3.6-plus'
const providerApiKey = process.env.LLM_API_KEY

// 中国天气网 API 基础 URL（免费接口）
const weatherBaseUrl = 'http://t.weather.itboy.net/api/weather/city'

// 城市名称 -> 中国天气网城市代码
const cityCodeMap = {
  '北京': '101010100', '天津': '101030100', '上海': '101020100', '重庆': '101040100',
  '石家庄': '101090101', '太原': '101100101', '沈阳': '101070101', '长春': '101060101',
  '哈尔滨': '101050101', '南京': '101190101', '杭州': '101210101', '合肥': '101220101',
  '福州': '101230101', '南昌': '101240101', '济南': '101120101', '郑州': '101180101',
  '武汉': '101200101', '长沙': '101250101', '广州': '101280101', '南宁': '101300101',
  '海口': '101310101', '成都': '101270101', '贵阳': '101260101', '昆明': '101290101',
  '拉萨': '101140101', '西安': '101110101', '兰州': '101160101', '西宁': '101150101',
  '银川': '101170101', '乌鲁木齐': '101130101', '香港': '101320101', '澳门': '101330101',
  '台北': '101340101', '深圳': '101280601', '苏州': '101190401', '青岛': '101120201',
  '大连': '101070201', '厦门': '101230201', '宁波': '101210401', '无锡': '101190201',
  '佛山': '101280800', '东莞': '101281601',
}

// 省份代码 -> 城市名称
const provinceToCityMap = {
  '110000': '北京', '120000': '天津', '310000': '上海', '500000': '重庆',
  '130000': '石家庄', '140000': '太原', '210000': '沈阳', '220000': '长春',
  '230000': '哈尔滨', '320000': '南京', '330000': '杭州', '340000': '合肥',
  '350000': '福州', '360000': '南昌', '370000': '济南', '410000': '郑州',
  '420000': '武汉', '430000': '长沙', '440000': '广州', '450000': '南宁',
  '460000': '海口', '510000': '成都', '520000': '贵阳', '530000': '昆明',
  '540000': '拉萨', '610000': '西安', '620000': '兰州', '630000': '西宁',
  '640000': '银川', '650000': '乌鲁木齐', '710000': '台北', '810000': '香港',
  '820000': '澳门'
}

/**
 * 辅助函数：解析位置，返回城市代码
 */
function getCityCode(location) {
  if (/^\d{6}$/.test(location)) {
    const cityName = provinceToCityMap[location]
    return cityName ? cityCodeMap[cityName] : null
  }
  return cityCodeMap[location] || null
}

/**
 * 辅助函数：从带有中文字符的字符串中提取数字 (如 "高温 25.0℃" -> "25.0")
 * 解决前端 parseFloat(NaN) 的问题
 */
function extractNumber(str) {
  if (!str) return '0';
  const match = str.match(/-?\d+(\.\d+)?/);
  return match ? match[0] : '0';
}

// ---------------------------------------------------------
// 路由定义
// ---------------------------------------------------------

// 健康检查
app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'backend-proxy' })
})

// 1. 获取实时天气路由
app.get('/api/weather/now', async (req, res) => {
  try {
    const { location } = req.query
    if (!location) {
      return res.status(400).json({ code: '400', error: 'Missing location parameter' })
    }

    const cityCode = getCityCode(location)
    if (!cityCode) {
      return res.status(400).json({ code: '400', error: `Unknown location: ${location}` })
    }

    const url = `${weatherBaseUrl}/${cityCode}`
    const response = await fetch(url)
    const data = await response.json()
    
    if (data.status !== 200) {
      return res.status(400).json({ code: String(data.status), error: data.message })
    }

    // 获取今天的天气预报作为辅助数据补充
    const today = new Date().toISOString().split('T')[0]
    let todayForecast = data.data.forecast.find(f => f.ymd === today)
    // 如果跨天没匹配到，默认取预报数组的第一个
    if (!todayForecast) {
      todayForecast = data.data.forecast[0]
    }

    // 格式化输出，解决前端的字段映射问题
    const result = {
      code: '200',
      updateTime: data.time,
      now: {
        temp: data.data.wendu || extractNumber(todayForecast.high), // 使用真实的实时温度 wendu
        feelsLike: data.data.wendu || '0', // API 不提供体感温度，用实际温度平替，避免显示"2级"
        text: todayForecast.type, // 天气状况，如"多云"
        windScale: todayForecast.fl, // 风力
        windDir: todayForecast.fx, // 修正字段名为 fx
        humidity: data.data.shidu ? data.data.shidu.replace('%', '') : '0', // 剔除百分号
        pressure: data.data.pm25 || '1013', // 后备数据
        visibility: '10' // 该免费API无能见度，给定默认值
      }
    }

    return res.json(result)
  } catch (error) {
    return res.status(500).json({
      code: '500',
      error: 'Weather proxy request failed',
      detail: error instanceof Error ? error.message : String(error)
    })
  }
})

// 2. 获取未来天气预报路由
app.get('/api/weather/3d', async (req, res) => {
  try {
    const { location } = req.query
    if (!location) {
      return res.status(400).json({ code: '400', error: 'Missing location parameter' })
    }

    const cityCode = getCityCode(location)
    if (!cityCode) {
      return res.status(400).json({ code: '400', error: `Unknown location: ${location}` })
    }

    const url = `${weatherBaseUrl}/${cityCode}`
    const response = await fetch(url)
    const data = await response.json()
    
    if (data.status !== 200) {
      return res.status(400).json({ code: String(data.status), error: data.message })
    }

    // 将预报数据清洗并标准化
    const result = {
      code: '200',
      daily: data.data.forecast.map(day => ({
        fxDate: day.ymd,
        tempMax: extractNumber(day.high), // 提纯数字："高温 15.0℃" -> 15.0
        tempMin: extractNumber(day.low),  // 提纯数字："低温 8.0℃" -> 8.0
        textDay: day.type,
        windDirectionDay: day.fx, // 修正字段名为 fx
        windScaleDay: day.fl
      }))
    }

    return res.json(result)
  } catch (error) {
    return res.status(500).json({
      code: '500',
      error: 'Weather forecast proxy request failed',
      detail: error instanceof Error ? error.message : String(error)
    })
  }
})

// 3. AI 语言模型代理路由 (解决跨域和 Key 保护)
app.post('/api/llm/chat', async (req, res) => {
  try {
    const { messages, temperature, max_tokens, apiKey, baseUrl, model } = req.body || {}

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Request body must include non-empty messages array' })
    }

    const upstreamApiKey = apiKey || providerApiKey
    const upstreamBaseUrl = (baseUrl || providerBaseUrl || '').replace(/\/$/, '')
    const upstreamModel = model || providerModel

    if (!upstreamApiKey) {
      return res.status(500).json({ error: 'Server missing API key.' })
    }

    const completionsUrl = upstreamBaseUrl.endsWith('/chat/completions')
      ? upstreamBaseUrl
      : `${upstreamBaseUrl}/chat/completions`

    const response = await fetch(completionsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${upstreamApiKey}`
      },
      body: JSON.stringify({
        model: upstreamModel,
        messages,
        temperature: typeof temperature === 'number' ? temperature : 0.7,
        max_tokens: typeof max_tokens === 'number' ? max_tokens : 512
      })
    })

    const rawText = await response.text()
    let data
    try {
      data = JSON.parse(rawText)
    } catch (_error) {
      return res.status(response.status || 502).json({
        error: 'Upstream returned non-JSON response',
        detail: rawText.slice(0, 400)
      })
    }

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Upstream model API error', detail: data })
    }

    const content = data?.choices?.[0]?.message?.content ?? ''

    return res.json({ content, raw: data })
  } catch (error) {
    return res.status(500).json({
      error: 'Proxy request failed',
      detail: error instanceof Error ? error.message : String(error)
    })
  }
})

// 启动服务
app.listen(port, () => {
  console.log(`✅ Backend proxy server running at http://localhost:${port}`)
  console.log(`   - LLM API: POST /api/llm/chat`)
  console.log(`   - Weather API: GET /api/weather/now, /api/weather/3d (中国天气网 - 免费)`)
})