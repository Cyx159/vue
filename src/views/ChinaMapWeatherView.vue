<template>
  <div class="china-weather-page">
    <header class="page-header">
      <RouterLink class="back-link" to="/">← 返回导航</RouterLink>
      <h1>城市天气预警与运动建议</h1>
      <p class="subtitle">基于中国天气网数据 + 阿里云百炼 AI 助手</p>
    </header>

    <main class="main-content">
      <!-- 顶部控制栏 -->
      <section class="control-bar">
        <div class="city-search">
          <input 
            v-model="cityInput" 
            placeholder="输入城市名称（如：成都、广州）" 
            @keyup.enter="fetchWeatherByCity"
          />
          <button 
            @click="fetchWeatherByCity" 
            :disabled="loadingWeather || !cityInput.trim()"
            class="btn-primary"
          >
            {{ loadingWeather ? '查询中...' : '查询天气' }}
          </button>
        </div>
      </section>

      <div class="content-grid">
        <!-- 左侧：中国地图 -->
        <section class="map-section">
          <h2>中国地图 - 点击省份查询天气</h2>
          <div v-if="mapError" class="map-error">
            <p>⚠️ 地图加载失败</p>
            <p>{{ mapError }}</p>
            <p>提示：您仍可使用上方输入框查询城市天气</p>
          </div>
          <div v-else-if="loadingMap" class="map-loading">
            <div class="spinner"></div>
            <p>地图加载中...</p>
          </div>
          <div v-else id="china-map" class="map-container"></div>
        </section>

        <!-- 右侧：天气信息 + AI 建议 -->
        <section class="info-section">
          <!-- 天气信息卡片 -->
          <div v-if="weatherData" class="weather-card">
            <h2>🌤️ 实时天气</h2>
            <div class="weather-grid">
              <div class="weather-item">
                <span class="label">城市</span>
                <span class="value">{{ weatherData.cityName }}</span>
              </div>
              <div class="weather-item">
                <span class="label">温度</span>
                <span class="value" :class="getTempClass(weatherData.temperature)">
                  {{ weatherData.temperature }}°C
                </span>
              </div>
              <div class="weather-item">
                <span class="label">体感温度</span>
                <span class="value">{{ weatherData.feelsLike }}°C</span>
              </div>
              <div class="weather-item">
                <span class="label">湿度</span>
                <span class="value">{{ weatherData.humidity }}%</span>
              </div>
              <div class="weather-item">
                <span class="label">风向风力</span>
                <span class="value">{{ weatherData.windDirection }} {{ weatherData.windPower }}级</span>
              </div>
              <div class="weather-item">
                <span class="label">天气状况</span>
                <span class="value">{{ weatherData.weather }}</span>
              </div>
            </div>

            <!-- 预警信息 -->
            <div v-if="weatherWarning" class="warning-box" :class="weatherWarning.level">
              <h3>⚠️ 天气预警</h3>
              <p><strong>{{ weatherWarning.levelText }}</strong></p>
              <p>{{ weatherWarning.message }}</p>
            </div>

            <!-- 未来3天预报 -->
            <div v-if="forecastList.length > 0" class="forecast-section">
              <h3>📅 未来3天预报</h3>
              <div class="forecast-list">
                <div v-for="(day, index) in forecastList" :key="index" class="forecast-item">
                  <div class="forecast-date">{{ formatDate(day.date) }}</div>
                  <div class="forecast-weather">{{ day.weather }}</div>
                  <div class="forecast-temp">
                    <span class="high">{{ day.high }}°C</span> / 
                    <span class="low">{{ day.low }}°C</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- AI 运动建议 -->
          <div v-if="weatherData" class="ai-suggestion-card">
            <h2>🤖 AI 运动建议</h2>
            <div v-if="loadingAI" class="ai-loading">
              <div class="spinner"></div>
              <p>AI 正在分析天气数据，生成运动建议...</p>
            </div>
            <div v-else-if="aiError" class="ai-error">
              <p>⚠️ AI 建议获取失败</p>
              <p>{{ aiError }}</p>
              <button @click="fetchAISuggestion" class="btn-retry">重试</button>
            </div>
            <div v-else-if="aiSuggestion" class="ai-content" v-html="formatAIContent(aiSuggestion)"></div>
          </div>

          <!-- 初始状态提示 -->
          <div v-if="!weatherData && !loadingWeather" class="empty-state">
            <p>👆 点击地图上的省份，或输入城市名称查询天气</p>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getWeatherNow, getWeather3D } from '../api/weather'
import { chatWithModel } from '../api/llm'

// 状态管理
const cityInput = ref('')
const weatherData = ref(null)
const forecastList = ref([])
const weatherWarning = ref(null)
const loadingWeather = ref(false)
const weatherError = ref('')
const aiSuggestion = ref('')
const loadingAI = ref(false)
const aiError = ref('')

// 地图相关
const map = ref(null)
const geoJsonLayer = ref(null)
const loadingMap = ref(true)
const mapError = ref('')

// 省份名称到城市名称的映射
const provinceToCityMap = {
  '北京市': '北京',
  '天津市': '天津',
  '上海市': '上海',
  '重庆市': '重庆',
  '河北省': '石家庄',
  '山西省': '太原',
  '辽宁省': '沈阳',
  '吉林省': '长春',
  '黑龙江省': '哈尔滨',
  '江苏省': '南京',
  '浙江省': '杭州',
  '安徽省': '合肥',
  '福建省': '福州',
  '江西省': '南昌',
  '山东省': '济南',
  '河南省': '郑州',
  '湖北省': '武汉',
  '湖南省': '长沙',
  '广东省': '广州',
  '广西壮族自治区': '南宁',
  '海南省': '海口',
  '四川省': '成都',
  '贵州省': '贵阳',
  '云南省': '昆明',
  '西藏自治区': '拉萨',
  '陕西省': '西安',
  '甘肃省': '兰州',
  '青海省': '西宁',
  '宁夏回族自治区': '银川',
  '新疆维吾尔自治区': '乌鲁木齐',
  '台湾省': '台北',
  '香港特别行政区': '香港',
  '澳门特别行政区': '澳门'
}

// 初始化地图
onMounted(async () => {
  await initMap()
})

onBeforeUnmount(() => {
  if (map.value) {
    map.value.remove()
  }
})

async function initMap() {
  try {
    loadingMap.value = true
    mapError.value = ''

    console.log('开始初始化地图...')

    // 初始化 Leaflet 地图
    map.value = L.map('china-map', {
      center: [35.8617, 104.1954], // 中国中心点
      zoom: 4,
      minZoom: 3,
      maxZoom: 7,
      zoomControl: true
    })
    
    console.log('Leaflet 地图实例创建成功')

    // 添加基础地图图层（使用 OpenStreetMap）
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map.value)
    
    console.log('基础地图图层添加成功')

    // 加载中国 GeoJSON 数据（优先使用本地文件）
    const geoJsonUrls = [
      '/china-provinces.json', // 本地文件（优先）
      'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json' // 远程备用
    ]
    
    let chinaGeoJSON = null
    let loadError = null
    
    // 尝试从多个源加载
    for (const url of geoJsonUrls) {
      try {
        console.log(`尝试加载 GeoJSON: ${url}`)
        const response = await fetch(url)
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }
        chinaGeoJSON = await response.json()
        console.log(`成功加载 GeoJSON: ${url}`)
        console.log(`GeoJSON 数据类型: ${chinaGeoJSON.type}`)
        console.log(`Features 数量: ${chinaGeoJSON.features?.length || 0}`)
        
        // 验证数据有效性
        if (!chinaGeoJSON.type || !chinaGeoJSON.features) {
          throw new Error('无效的 GeoJSON 数据结构')
        }
        
        break
      } catch (err) {
        console.warn(`加载失败 ${url}:`, err.message)
        loadError = err
      }
    }
    
    if (!chinaGeoJSON) {
      throw new Error('所有 GeoJSON 数据源均加载失败')
    }
    
    console.log('开始创建 GeoJSON 图层...')
    
    // 添加 GeoJSON 图层
    geoJsonLayer.value = L.geoJSON(chinaGeoJSON, {
      style: feature => ({
        fillColor: '#409EFF',
        weight: 2,
        opacity: 1,
        color: '#fff',
        fillOpacity: 0.6
      }),
      onEachFeature: (feature, layer) => {
        // 鼠标悬停效果
        layer.on({
          mouseover: e => {
            const layer = e.target
            layer.setStyle({
              weight: 3,
              color: '#666',
              fillOpacity: 0.8
            })
            layer.bringToFront()
          },
          mouseout: e => {
            geoJsonLayer.value.resetStyle(e.target)
          },
          click: e => {
            const provinceName = feature.properties.name
            console.log('点击省份:', provinceName)
            if (provinceName) {
              handleProvinceClick(provinceName)
            }
          }
        })
        
        // 添加省份名称标签
        if (feature.properties.name) {
          layer.bindTooltip(feature.properties.name, {
            permanent: false,
            direction: 'center',
            className: 'province-tooltip'
          })
        }
      }
    }).addTo(map.value)
    
    console.log('GeoJSON 图层创建成功')
    
    // 调整地图视图以适应中国边界
    map.value.fitBounds(geoJsonLayer.value.getBounds())
    
    console.log('地图视图调整完成')

    loadingMap.value = false
    } catch (geoError) {
      console.error('GeoJSON 加载失败:', geoError)
      mapError.value = '地图数据加载失败，可能是网络问题或数据源不可用。请使用城市搜索功能。'
      loadingMap.value = false
    }

  } catch (error) {
    console.error('地图初始化失败:', error)
    mapError.value = '地图初始化失败，请刷新页面重试。'
    loadingMap.value = false
  }
}

// 处理省份点击
async function handleProvinceClick(provinceName) {
  const cityName = provinceToCityMap[provinceName]
  if (cityName) {
    cityInput.value = cityName
    await fetchWeatherByCity()
  } else {
    alert(`暂未配置 ${provinceName} 的天气数据`)
  }
}

// 查询城市天气
async function fetchWeatherByCity() {
  if (!cityInput.value.trim()) return

  loadingWeather.value = true
  weatherError.value = ''
  weatherData.value = null
  forecastList.value = []
  weatherWarning.value = null
  aiSuggestion.value = ''
  aiError.value = ''

  try {
    // 获取实时天气
    const weatherResponse = await getWeatherNow(cityInput.value.trim())
    
    if (weatherResponse.code !== '200') {
      throw new Error(weatherResponse.error || '天气数据获取失败')
    }

    const now = weatherResponse.now
    weatherData.value = {
      cityName: cityInput.value.trim(),
      temperature: parseFloat(now.temp),
      feelsLike: parseFloat(now.feelsLike),
      humidity: parseFloat(now.humidity),
      windPower: now.windScale,
      windDirection: now.windDir,
      weather: now.text
    }

    // 计算天气预警
    weatherWarning.value = calculateWeatherWarning(weatherData.value)

    // 获取天气预报
    const forecastResponse = await getWeather3D(cityInput.value.trim())
    if (forecastResponse.code === '200' && forecastResponse.daily) {
      forecastList.value = forecastResponse.daily.slice(0, 3).map(day => ({
        date: day.fxDate,
        weather: day.textDay,
        high: parseFloat(day.tempMax),
        low: parseFloat(day.tempMin)
      }))
    }

    // 获取 AI 运动建议
    await fetchAISuggestion()

  } catch (error) {
    console.error('天气查询失败:', error)
    weatherError.value = error.message || '天气数据获取失败，请检查网络连接'
  } finally {
    loadingWeather.value = false
  }
  
}

// 计算天气预警
function calculateWeatherWarning(data) {
  const temp = data.temperature
  const windSpeed = parseInt(data.windPower) || 0
  const weatherText = data.weather || ''

  // 极端天气
  if (temp >= 40 || 
      weatherText.includes('暴雨') || 
      weatherText.includes('大暴雨') || 
      weatherText.includes('特大暴雨') ||
      weatherText.includes('雷暴') ||
      weatherText.includes('冰雹') ||
      windSpeed >= 10) {
    return {
      level: 'red',
      levelText: '红色预警',
      message: '极端天气！请尽量避免户外活动，注意安全防护。'
    }
  }

  // 高温预警
  if (temp >= 35 || weatherText.includes('高温')) {
    return {
      level: 'orange',
      levelText: '橙色预警',
      message: '高温天气，注意防暑降温，避免长时间户外活动。'
    }
  }

  // 一般预警
  if (temp > 30 || windSpeed > 7) {
    return {
      level: 'yellow',
      levelText: '黄色预警',
      message: '天气有一定波动，建议留意实时变化。'
    }
  }

  return {
    level: 'blue',
    levelText: '蓝色',
    message: '天气总体平稳。'
  }
}

// 获取 AI 运动建议
async function fetchAISuggestion() {
  if (!weatherData.value) return

  loadingAI.value = true
  aiError.value = ''
  aiSuggestion.value = ''

  try {
    const weatherContext = `
城市：${weatherData.value.cityName}
温度：${weatherData.value.temperature}°C
体感温度：${weatherData.value.feelsLike}°C
湿度：${weatherData.value.humidity}%
天气状况：${weatherData.value.weather}
风力：${weatherData.value.windDirection} ${weatherData.value.windPower}级
${weatherWarning.value ? `预警：${weatherWarning.value.levelText} - ${weatherWarning.value.message}` : ''}
    `.trim()

    const prompt = `你是一位专业的运动顾问。根据以下天气数据，为用户提供运动建议。

天气数据：
${weatherContext}

请按照以下格式输出建议：

✅ 推荐的运动（2~3项）
- 具体运动项目 + 简要说明

❌ 不推荐的运动（2~3项）
- 具体运动项目 + 简要说明

⚠️ 安全注意事项
- 注意事项1
- 注意事项2
- 注意事项3

请确保建议实用、安全，并考虑当前天气条件。`

    const response = await chatWithModel([
      { role: 'system', content: '你是一位专业的运动顾问，擅长根据天气条件为用户提供安全、合理的运动建议。' },
      { role: 'user', content: prompt }
    ], {
      model: 'qwen3.6-plus',
      temperature: 0.7,
      maxTokens: 800
    })

    aiSuggestion.value = response.content

  } catch (error) {
    console.error('AI 建议获取失败:', error)
    aiError.value = error.message || 'AI 建议获取失败，请稍后重试'
  } finally {
    loadingAI.value = false
  }
}

// 工具函数
function getTempClass(temp) {
  if (temp >= 35) return 'temp-extreme-high'
  if (temp >= 30) return 'temp-high'
  if (temp >= 20) return 'temp-normal'
  if (temp >= 10) return 'temp-low'
  return 'temp-extreme-low'
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

function formatAIContent(content) {
  // 简单的 Markdown 格式化
  return content
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
    .replace(/- /g, '&bull; ')
}
</script>

<style scoped>
.china-weather-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.page-header {
  text-align: center;
  color: white;
  margin-bottom: 30px;
}

.back-link {
  display: inline-block;
  color: white;
  text-decoration: none;
  margin-bottom: 10px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  transition: background 0.3s;
}

.back-link:hover {
  background: rgba(255, 255, 255, 0.3);
}

.page-header h1 {
  font-size: 2.5rem;
  margin: 10px 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
}

.subtitle {
  font-size: 1.1rem;
  opacity: 0.9;
}

.control-bar {
  background: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.city-search {
  display: flex;
  gap: 10px;
  max-width: 600px;
  margin: 0 auto;
}

.city-search input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.3s;
}

.city-search input:focus {
  outline: none;
  border-color: #409EFF;
}

.btn-primary {
  padding: 12px 24px;
  background: #409EFF;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.3s;
}

.btn-primary:hover:not(:disabled) {
  background: #66b1ff;
}

.btn-primary:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
}

.content-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.map-section,
.info-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.map-section h2,
.info-section h2 {
  margin-bottom: 15px;
  color: #333;
}

.map-container {
  height: 600px;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #e0e0e0;
}

/* Leaflet 提示框样式 */
:global(.province-tooltip) {
  background: rgba(0, 0, 0, 0.8);
  color: white;
  border: none;
  border-radius: 4px;
  padding: 4px 8px;
  font-size: 12px;
  font-weight: bold;
}

:global(.province-tooltip::before) {
  border-top-color: rgba(0, 0, 0, 0.8);
}

.map-loading,
.map-error {
  height: 600px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #666;
}

.map-error {
  color: #f56c6c;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #409EFF;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 10px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.weather-card {
  margin-bottom: 20px;
}

.weather-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
  margin-bottom: 20px;
}

.weather-item {
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
}

.weather-item .label {
  font-size: 0.9rem;
  color: #666;
  margin-bottom: 5px;
}

.weather-item .value {
  font-size: 1.2rem;
  font-weight: bold;
  color: #333;
}

.temp-extreme-high { color: #f56c6c; }
.temp-high { color: #e6a23c; }
.temp-normal { color: #67c23a; }
.temp-low { color: #409EFF; }
.temp-extreme-low { color: #909399; }

.warning-box {
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 20px;
  border-left: 4px solid;
}

.warning-box.red {
  background: #fef0f0;
  border-color: #f56c6c;
  color: #f56c6c;
}

.warning-box.orange {
  background: #fdf6ec;
  border-color: #e6a23c;
  color: #e6a23c;
}

.warning-box.yellow {
  background: #fcf8e3;
  border-color: #e6a23c;
  color: #d4a337;
}

.warning-box.blue {
  background: #ecf5ff;
  border-color: #409EFF;
  color: #409EFF;
}

.forecast-section h3 {
  margin-bottom: 10px;
  color: #333;
}

.forecast-list {
  display: flex;
  gap: 10px;
}

.forecast-item {
  flex: 1;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  text-align: center;
}

.forecast-date {
  font-weight: bold;
  margin-bottom: 5px;
}

.forecast-weather {
  color: #666;
  margin-bottom: 5px;
}

.forecast-temp .high {
  color: #f56c6c;
}

.forecast-temp .low {
  color: #409EFF;
}

.ai-suggestion-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  border-radius: 12px;
}

.ai-suggestion-card h2 {
  color: white;
  margin-bottom: 15px;
}

.ai-loading,
.ai-error {
  text-align: center;
  padding: 20px;
}

.ai-error {
  color: #ffd7d7;
}

.btn-retry {
  margin-top: 10px;
  padding: 8px 16px;
  background: white;
  color: #764ba2;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.ai-content {
  line-height: 1.6;
}

.empty-state {
  text-align: center;
  padding: 40px;
  color: #999;
  font-size: 1.1rem;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr;
  }

  .map-container {
    height: 400px;
  }

  .map-loading,
  .map-error {
    height: 400px;
  }
}

@media (max-width: 768px) {
  .page-header h1 {
    font-size: 1.8rem;
  }

  .city-search {
    flex-direction: column;
  }

  .weather-grid {
    grid-template-columns: 1fr;
  }

  .forecast-list {
    flex-direction: column;
  }
}
</style>
