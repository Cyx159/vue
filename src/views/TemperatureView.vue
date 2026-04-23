<template>
  <div class="page">
    <header class="bar">
      <RouterLink class="back" to="/">← 返回导航</RouterLink>
      <RouterLink class="to-monitor" to="/monitor">全球碳中和监测大屏 →</RouterLink>
    </header>

    <main class="main">
      <h1>全球气温异常 (相对 1951–1980 均值)</h1>
      <p class="sub">数据：Our World In Data · 全球序列</p>

      <div v-if="error" class="err">{{ error }}</div>
      <div v-else ref="chartEl" class="chart"></div>

      <!-- 中国各省极端天气预报模块 -->
      <section class="weather-section">
        <h2>中国各省高温/极端天气预报</h2>
        <p class="sub">实时天气数据与高温预警</p>

        <div v-if="weatherLoading" class="loading">正在获取天气数据...</div>
        <div v-else-if="weatherError" class="err">{{ weatherError }}</div>
        <div v-else>
          <!-- 省份选择器 -->
          <div class="province-selector">
            <label for="province-select">选择省份：</label>
            <select id="province-select" v-model="selectedProvince" @change="fetchProvinceWeather">
              <option value="">请选择省份</option>
              <option v-for="province in provinces" :key="province.code" :value="province.code">
                {{ province.name }}
              </option>
            </select>
            <button @click="fetchProvinceWeather" :disabled="!selectedProvince || weatherLoading">查询天气</button>
          </div>

          <!-- 天气信息展示 -->
          <div v-if="currentWeather" class="weather-card">
            <h3>{{ currentWeather.provinceName }} - 实时天气</h3>
            <div class="weather-info">
              <div class="weather-item">
                <span class="label">温度：</span>
                <span class="value" :class="getTemperatureClass(currentWeather.temperature)">
                  {{ currentWeather.temperature }}°C
                </span>
              </div>
              <div class="weather-item">
                <span class="label">体感温度：</span>
                <span class="value">{{ currentWeather.feelsLike }}°C</span>
              </div>
              <div class="weather-item">
                <span class="label">湿度：</span>
                <span class="value">{{ currentWeather.humidity }}%</span>
              </div>
              <div class="weather-item">
                <span class="label">风力：</span>
                <span class="value">{{ currentWeather.windPower }}级 {{ currentWeather.windDirection }}</span>
              </div>
              <div class="weather-item">
                <span class="label">天气状况：</span>
                <span class="value">{{ currentWeather.weather }}</span>
              </div>
            </div>

            <!-- 高温预警 -->
            <div v-if="currentWeather.isHighTemp" class="warning-box high-temp">
              <h4>🔥 高温预警</h4>
              <p>当前温度 ≥ 35°C，请注意防暑降温！</p>
            </div>

            <!-- 极端天气预警 -->
            <div v-if="currentWeather.isExtreme" class="warning-box extreme">
              <h4>⚠️ 极端天气预警</h4>
              <p>{{ currentWeather.extremeMessage }}</p>
            </div>
          </div>

          <!-- 预报列表 -->
          <div v-if="forecastList.length > 0" class="forecast-section">
            <h3>未来几天天气预报</h3>
            <div class="forecast-list">
              <div v-for="(forecast, index) in forecastList" :key="index" class="forecast-item">
                <div class="forecast-date">{{ forecast.date }}</div>
                <div class="forecast-weather">{{ forecast.weather }}</div>
                <div class="forecast-temp">
                  <span class="high" :class="getTemperatureClass(forecast.high)">{{ forecast.high }}°C</span> /
                  <span class="low" :class="getTemperatureClass(forecast.low)">{{ forecast.low }}°C</span>
                </div>
                <div v-if="forecast.isHighTemp" class="forecast-warning">高温预警</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'
import * as echarts from 'echarts'

const CSV_URL = `${import.meta.env.BASE_URL}temperature-anomaly/temperature-anomaly.csv`

const chartEl = ref(null)
const error = ref('')
let chart = null

// 天气相关变量
const provinces = ref([
  { code: '110000', name: '北京市' },
  { code: '120000', name: '天津市' },
  { code: '310000', name: '上海市' },
  { code: '500000', name: '重庆市' },
  { code: '130000', name: '河北省' },
  { code: '140000', name: '山西省' },
  { code: '210000', name: '辽宁省' },
  { code: '220000', name: '吉林省' },
  { code: '230000', name: '黑龙江省' },
  { code: '320000', name: '江苏省' },
  { code: '330000', name: '浙江省' },
  { code: '340000', name: '安徽省' },
  { code: '350000', name: '福建省' },
  { code: '360000', name: '江西省' },
  { code: '370000', name: '山东省' },
  { code: '410000', name: '河南省' },
  { code: '420000', name: '湖北省' },
  { code: '430000', name: '湖南省' },
  { code: '440000', name: '广东省' },
  { code: '450000', name: '广西壮族自治区' },
  { code: '460000', name: '海南省' },
  { code: '510000', name: '四川省' },
  { code: '520000', name: '贵州省' },
  { code: '530000', name: '云南省' },
  { code: '540000', name: '西藏自治区' },
  { code: '610000', name: '陕西省' },
  { code: '620000', name: '甘肃省' },
  { code: '630000', name: '青海省' },
  { code: '640000', name: '宁夏回族自治区' },
  { code: '650000', name: '新疆维吾尔自治区' },
  { code: '710000', name: '台湾省' },
  { code: '810000', name: '香港特别行政区' },
  { code: '820000', name: '澳门特别行政区' }
])

const selectedProvince = ref('')
const weatherLoading = ref(false)
const weatherError = ref('')
const currentWeather = ref(null)
const forecastList = ref([])

// 和风天气API配置
const QWEATHER_KEY = 'YOUR_QWEATHER_KEY' // 需要替换为实际的和风天气API密钥
const QWEATHER_HOST = 'https://devapi.qweather.com/v7' // 免费版使用devapi

// 中国各省对应的和风天气Location ID
const provinceLocationMap = {
  '110000': '101010100', // 北京
  '120000': '101030100', // 天津
  '310000': '101020100', // 上海
  '500000': '101040100', // 重庆
  '130000': '101090101', // 石家庄 河北
  '140000': '101100101', // 太原 山西
  '210000': '101070101', // 沈阳 辽宁
  '220000': '101060101', // 长春 吉林
  '230000': '101050101', // 哈尔滨 黑龙江
  '320000': '101190101', // 南京 江苏
  '330000': '101210101', // 杭州 浙江
  '340000': '101220101', // 合肥 安徽
  '350000': '101230101', // 福州 福建
  '360000': '101240101', // 南昌 江西
  '370000': '101120101', // 济南 山东
  '410000': '101180101', // 郑州 河南
  '420000': '101200101', // 武汉 湖北
  '430000': '101250101', // 长沙 湖南
  '440000': '101280101', // 广州 广东
  '450000': '101300101', // 南宁 广西
  '460000': '101310101', // 海口 海南
  '510000': '101270101', // 成都 四川
  '520000': '101260101', // 贵阳 贵州
  '530000': '101290101', // 昆明 云南
  '540000': '101140101', // 拉萨 西藏
  '610000': '101110101', // 西安 陕西
  '620000': '101160101', // 兰州 甘肃
  '630000': '101150101', // 西宁 青海
  '640000': '101170101', // 银川 宁夏
  '650000': '101130101', // 乌鲁木齐 新疆
  '710000': '101340101', // 台北 台湾
  '810000': '101320101', // 香港
  '820000': '101330101'  // 澳门
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/)
  const headers = lines[0].split(',').map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const values = line.split(',')
    const row = {}
    headers.forEach((header, index) => {
      row[header] = values[index] ? values[index].trim() : ''
    })
    return row
  })
}

function onResize() {
  chart?.resize()
}

// 获取省份天气数据
async function fetchProvinceWeather() {
  if (!selectedProvince.value) return
  
  weatherLoading.value = true
  weatherError.value = ''
  currentWeather.value = null
  forecastList.value = []

  try {
    const locationId = provinceLocationMap[selectedProvince.value]
    if (!locationId) {
      throw new Error('未找到该地区的天气数据')
    }

    // 获取实时天气
    const weatherResponse = await fetch(
      `${QWEATHER_HOST}/weather/now?location=${locationId}&key=${QWEATHER_KEY}`
    )
    
    if (!weatherResponse.ok) {
      throw new Error(`获取天气数据失败: ${weatherResponse.status}`)
    }
    
    const weatherData = await weatherResponse.json()
    
    if (weatherData.code !== '200') {
      throw new Error(`API错误: ${weatherData.code}`)
    }

    // 获取省份名称
    const provinceInfo = provinces.value.find(p => p.code === selectedProvince.value)
    const provinceName = provinceInfo ? provinceInfo.name : '未知地区'
    
    // 解析实时天气数据
    const now = weatherData.now
    currentWeather.value = {
      provinceName: provinceName,
      temperature: parseFloat(now.temp),
      feelsLike: parseFloat(now.feelsLike),
      humidity: parseFloat(now.humidity),
      windPower: now.windScale,
      windDirection: now.windDir,
      weather: now.text,
      isHighTemp: parseFloat(now.temp) >= 35,
      isExtreme: parseFloat(now.temp) >= 40 || 
                 now.text.includes('暴雨') || 
                 now.text.includes('大暴雨') || 
                 now.text.includes('特大暴雨') ||
                 now.text.includes('雷暴') ||
                 now.text.includes('冰雹'),
      extremeMessage: getExtremeMessage(now)
    }
    
    // 获取天气预报数据
    await fetchForecastWeather(locationId)
    
  } catch (e) {
    console.error(e)
    weatherError.value = '天气数据获取失败，请检查网络连接或API密钥'
  } finally {
    weatherLoading.value = false
  }
}

// 获取天气预报
async function fetchForecastWeather(locationId) {
  try {
    const forecastResponse = await fetch(
      `${QWEATHER_HOST}/weather/3d?location=${locationId}&key=${QWEATHER_KEY}`
    )
    
    if (!forecastResponse.ok) {
      throw new Error(`获取天气预报失败: ${forecastResponse.status}`)
    }
    
    const forecastData = await forecastResponse.json()
    
    if (forecastData.code !== '200') {
      throw new Error(`API错误: ${forecastData.code}`)
    }

    // 处理预报数据
    const dailyForecasts = forecastData.daily.map(day => ({
      date: day.fxDate,
      weather: day.textDay,
      high: parseFloat(day.tempMax),
      low: parseFloat(day.tempMin),
      isHighTemp: parseFloat(day.tempMax) >= 35
    }))
    
    forecastList.value = dailyForecasts.slice(0, 3) // 显示未来3天预报
    
  } catch (e) {
    console.error('预报数据获取失败', e)
  }
}



function getExtremeMessage(now) {
  const temp = parseFloat(now.temp)
  if (temp >= 40) return '极端高温天气，请避免外出，注意防暑降温！'
  if (now.text.includes('暴雨') || now.text.includes('大暴雨') || now.text.includes('特大暴雨')) 
    return '暴雨预警，请注意防范城市内涝和地质灾害！'
  if (now.text.includes('雷暴')) return '雷暴天气，请注意安全，避免户外活动！'
  if (now.text.includes('冰雹')) return '冰雹预警，请注意保护车辆和人身安全！'
  if (now.text.includes('台风')) return '台风预警，请做好防风准备！'
  if (now.text.includes('沙尘暴')) return '沙尘暴预警，请减少外出，注意防护！'
  return ''
}

function getTemperatureClass(temp) {
  if (temp >= 40) return 'temp-extreme'
  if (temp >= 35) return 'temp-high'
  if (temp >= 30) return 'temp-warm'
  if (temp <= 0) return 'temp-freezing'
  if (temp <= 10) return 'temp-cold'
  return 'temp-normal'
}

onMounted(async () => {
  try {
    const res = await fetch(CSV_URL)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rows = parseCsv(await res.text()).filter((r) => r.Entity === 'World')
    rows.sort((a, b) => Number(a.Year) - Number(b.Year))

    const years = rows.map((r) => String(r.Year))
    const avg = rows.map((r) => parseFloat(r.Average) || 0)
    const lower = rows.map((r) => parseFloat(r['Lower bound']) || 0)
    const upper = rows.map((r) => parseFloat(r['Upper bound']) || 0)

    chart = echarts.init(chartEl.value)
    chart.setOption({
      backgroundColor: 'transparent',
      textStyle: { color: '#cbd6f1' },
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['全球平均', '上界 (95%)', '下界 (95%)'],
        textStyle: { color: '#9bb0d5' },
        bottom: 0
      },
      grid: { left: 48, right: 24, top: 48, bottom: 56 },
      xAxis: {
        type: 'category',
        data: years,
        axisLabel: { color: '#9bb0d5', interval: Math.floor(years.length / 12) },
        axisLine: { lineStyle: { color: '#475c8a' } }
      },
      yAxis: {
        type: 'value',
        name: '℃',
        axisLabel: { color: '#9bb0d5' },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
        axisLine: { lineStyle: { color: '#475c8a' } }
      },
      series: [
        {
          name: '下界 (95%)',
          type: 'line',
          data: lower,
          smooth: true,
          symbol: 'none',
          lineStyle: { type: 'dashed', width: 1, color: 'rgba(124,58,237,0.55)' }
        },
        {
          name: '上界 (95%)',
          type: 'line',
          data: upper,
          smooth: true,
          symbol: 'none',
          lineStyle: { type: 'dashed', width: 1, color: 'rgba(124,58,237,0.55)' }
        },
        {
          name: '全球平均',
          type: 'line',
          data: avg,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2.5, color: '#4fd1ff' },
          areaStyle: { color: 'rgba(79,209,255,0.12)' },
          z: 2
        }
      ]
    })
    window.addEventListener('resize', onResize)
  } catch (e) {
    console.error(e)
    error.value = '气温数据加载失败，请确认 public/temperature-anomaly 下 CSV 是否存在。'
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  chart?.dispose()
  chart = null
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: linear-gradient(180deg, #061125 0%, #02070f 100%);
  color: #e7f1ff;
  font-family: 'Segoe UI', Roboto, sans-serif;
}

.bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.back {
  color: #4fd1ff;
  text-decoration: none;
}

.back:hover {
  text-decoration: underline;
}

.to-monitor {
  padding: 8px 16px;
  border-radius: 10px;
  background: rgba(63, 81, 181, 0.85);
  color: #fff;
  text-decoration: none;
  font-size: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.to-monitor:hover {
  background: rgba(63, 81, 181, 1);
}

.main {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

h1 {
  margin: 0 0 8px;
  font-size: 1.6rem;
}

.sub {
  margin: 0 0 20px;
  color: #a3b7d3;
  font-size: 0.95rem;
}

.chart {
  width: 100%;
  height: min(70vh, 520px);
  min-height: 360px;
}

.err {
  padding: 20px;
  background: rgba(180, 40, 40, 0.15);
  border-radius: 12px;
  color: #ffb4b4;
}

/* 天气模块样式 */
.weather-section {
  margin-top: 40px;
  padding: 24px;
  background: rgba(15, 25, 50, 0.7);
  border-radius: 16px;
  border: 1px solid rgba(79, 209, 255, 0.2);
}

.weather-section h2 {
  margin: 0 0 8px;
  font-size: 1.4rem;
  color: #4fd1ff;
}

.province-selector {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.province-selector label {
  font-weight: 500;
  color: #a3b7d3;
}

.province-selector select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(79, 209, 255, 0.3);
  background: rgba(10, 20, 40, 0.8);
  color: #e7f1ff;
  font-size: 0.95rem;
  min-width: 150px;
}

.province-selector button {
  padding: 8px 16px;
  border-radius: 8px;
  border: none;
  background: rgba(79, 209, 255, 0.8);
  color: #02070f;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.province-selector button:hover:not(:disabled) {
  background: rgba(79, 209, 255, 1);
}

.province-selector button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.loading {
  text-align: center;
  padding: 30px;
  color: #a3b7d3;
  font-size: 1.1rem;
}

.weather-card {
  background: rgba(20, 35, 70, 0.6);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
  border: 1px solid rgba(79, 209, 255, 0.15);
}

.weather-card h3 {
  margin: 0 0 16px;
  color: #4fd1ff;
  font-size: 1.2rem;
}

.weather-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.weather-item {
  display: flex;
  flex-direction: column;
}

.weather-item .label {
  color: #a3b7d3;
  font-size: 0.85rem;
  margin-bottom: 4px;
}

.weather-item .value {
  font-size: 1.1rem;
  font-weight: 500;
}

/* 温度颜色分类 */
.temp-extreme {
  color: #ff4444;
  font-weight: bold;
}

.temp-high {
  color: #ff8800;
}

.temp-warm {
  color: #ffcc00;
}

.temp-normal {
  color: #4fd1ff;
}

.temp-cold {
  color: #88ccff;
}

.temp-freezing {
  color: #8888ff;
}

.warning-box {
  padding: 16px;
  border-radius: 10px;
  margin-top: 16px;
}

.warning-box h4 {
  margin: 0 0 8px;
  font-size: 1.1rem;
}

.warning-box p {
  margin: 0;
  line-height: 1.5;
}

.warning-box.high-temp {
  background: rgba(255, 136, 0, 0.2);
  border: 1px solid rgba(255, 136, 0, 0.4);
  color: #ffcc66;
}

.warning-box.extreme {
  background: rgba(255, 68, 68, 0.2);
  border: 1px solid rgba(255, 68, 68, 0.4);
  color: #ff9999;
}

.forecast-section h3 {
  margin: 0 0 16px;
  color: #4fd1ff;
  font-size: 1.2rem;
}

.forecast-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.forecast-item {
  background: rgba(20, 35, 70, 0.5);
  border-radius: 10px;
  padding: 16px;
  text-align: center;
  border: 1px solid rgba(79, 209, 255, 0.1);
}

.forecast-date {
  font-weight: 500;
  margin-bottom: 8px;
  color: #e7f1ff;
}

.forecast-weather {
  color: #a3b7d3;
  margin-bottom: 8px;
  font-size: 0.9rem;
}

.forecast-temp {
  font-size: 1.1rem;
  font-weight: 500;
  margin-bottom: 8px;
}

.forecast-temp .high {
  color: #ff8800;
}

.forecast-temp .low {
  color: #4fd1ff;
}

.forecast-warning {
  display: inline-block;
  padding: 4px 8px;
  background: rgba(255, 136, 0, 0.3);
  border-radius: 6px;
  color: #ffcc66;
  font-size: 0.8rem;
  font-weight: 500;
}

@media (max-width: 768px) {
  .province-selector {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .weather-info {
    grid-template-columns: 1fr;
  }
  
  .forecast-list {
    grid-template-columns: 1fr;
  }
}
</style>
