<template>
  <div class="page">
    <header class="bar">
      <RouterLink class="back" to="/">← 返回导航</RouterLink>
    </header>

    <main class="main">
      <h1>AI 天气助手</h1>
      <p class="sub">基于实时天气数据与大语言模型</p>

      <section class="card control-card">
        <h2>城市查询</h2>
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
        <p v-if="weatherError" class="err">{{ weatherError }}</p>
      </section>

      <div class="content-grid">
        <section class="card map-section">
          <h2>中国地图 - 点击省份查询天气</h2>
          <div class="map-wrapper">
            <!-- 地图容器始终存在，避免初始化时尺寸为 0 -->
            <div ref="mapContainer" class="map-container"></div>
            <!-- 加载状态浮层 -->
            <div v-if="loadingMap" class="map-overlay">
              <div class="spinner"></div>
              <p>地图加载中...</p>
            </div>
            <!-- 错误状态浮层 -->
            <div v-if="mapError" class="map-overlay map-error-overlay">
              <p>⚠️ 地图加载失败</p>
              <p>{{ mapError }}</p>
            </div>
          </div>
        </section>

        <section class="info-section">
          <section v-if="weatherData" class="card weather-card">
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
                <span class="value">{{ weatherData.windDirection }} {{ weatherData.windPower }}</span>
              </div>
              <div class="weather-item">
                <span class="label">天气状况</span>
                <span class="value">{{ weatherData.weather }}</span>
              </div>
            </div>

            <div v-if="weatherWarning" class="warning-box" :class="weatherWarning.level">
              <h3>⚠️ 天气预警</h3>
              <p><strong>{{ weatherWarning.levelText }}</strong></p>
              <p>{{ weatherWarning.message }}</p>
            </div>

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
          </section>

          <section v-if="weatherData" class="card ai-suggestion-card">
            <h2>🤖 AI 运动建议</h2>
            <div v-if="loadingAI" class="ai-loading">
              <div class="spinner"></div>
              <p>AI 正在分析数据...</p>
            </div>
            <div v-else-if="aiSuggestion" class="ai-content" v-html="formatAIContent(aiSuggestion)"></div>
          </section>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, shallowRef, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { RouterLink } from 'vue-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getWeatherNow, getWeather3D } from '../api/weather'
import { chatWithModel } from '../api/llm'

// ===================== 响应式数据 =====================
const cityInput = ref('')
const weatherData = ref(null)
const forecastList = ref([])
const weatherWarning = ref(null)
const loadingWeather = ref(false)
const weatherError = ref('')
const aiSuggestion = ref('')
const loadingAI = ref(false)

// 地图相关：使用 shallowRef 避免 Vue 深度代理破坏 Leaflet 对象
const map = shallowRef(null)
const geoJsonLayer = shallowRef(null)
const loadingMap = ref(true)
const mapError = ref('')
// 模板引用，用于获取地图容器 DOM
const mapContainer = ref(null)

// 省份到省会/主要城市的映射（用于点击省份查询天气）
const provinceToCityMap = {
  '北京市': '北京', '天津市': '天津', '上海市': '上海', '重庆市': '重庆',
  '河北省': '石家庄', '山西省': '太原', '辽宁省': '沈阳', '吉林省': '长春',
  '黑龙江省': '哈尔滨', '江苏省': '南京', '浙江省': '杭州', '安徽省': '合肥',
  '福建省': '福州', '江西省': '南昌', '山东省': '济南', '河南省': '郑州',
  '湖北省': '武汉', '湖南省': '长沙', '广东省': '广州', '广西壮族自治区': '南宁',
  '海南省': '海口', '四川省': '成都', '贵州省': '贵阳', '云南省': '昆明',
  '西藏自治区': '拉萨', '陕西省': '西安', '甘肃省': '兰州', '青海省': '西宁',
  '宁夏回族自治区': '银川', '新疆维吾尔自治区': '乌鲁木齐', '台湾省': '台北',
  '香港特别行政区': '香港', '澳门特别行政区': '澳门', '内蒙古自治区': '呼和浩特'
}

// ===================== 地图初始化 =====================
onMounted(async () => {
  await nextTick()
  // 确保 DOM 渲染完成且容器可见，延迟一小段时间保证容器尺寸稳定
  setTimeout(initMap, 100)
})

onBeforeUnmount(() => {
  if (map.value) {
    map.value.remove()
    map.value = null
  }
})

async function initMap() {
  try {
    loadingMap.value = true
    mapError.value = ''

    // 防御性检查：容器必须存在
    if (!mapContainer.value) {
      throw new Error('未找到地图容器 DOM 元素')
    }

    // 如果已存在地图实例，先销毁避免重复初始化
    if (map.value) {
      map.value.remove()
      map.value = null
    }

    // 创建地图实例（使用容器 DOM）
    map.value = L.map(mapContainer.value, {
      center: [35.8, 104.2],
      zoom: 4,
      zoomControl: true
    })

    // 添加瓦片图层（使用标准 OSM 瓦片，兼容性好）
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
    }).addTo(map.value)

    // 加载中国 GeoJSON 边界数据（阿里云 DataV 数据源）
    const response = await fetch('/china.json')
    if (!response.ok) {
      throw new Error(`GeoJSON 数据请求失败: ${response.status}`)
    }
    const chinaGeoJSON = await response.json()

    // 添加 GeoJSON 图层并绑定交互事件
    geoJsonLayer.value = L.geoJSON(chinaGeoJSON, {
      style: {
        fillColor: '#409EFF',
        weight: 1,
        color: '#333',
        fillOpacity: 0.5
      },
      onEachFeature: (feature, layer) => {
        layer.on({
          mouseover: (e) => {
            e.target.setStyle({ fillOpacity: 0.8 })
          },
          mouseout: (e) => {
            // 重置样式
            if (geoJsonLayer.value) {
              geoJsonLayer.value.resetStyle(e.target)
            }
          },
          click: () => {
            const provinceName = feature.properties.name
            const cityName = provinceToCityMap[provinceName]
            if (cityName) {
              cityInput.value = cityName
              fetchWeatherByCity()
            } else {
              console.warn(`未找到省份 ${provinceName} 对应的城市映射`)
            }
          }
        })
      }
    }).addTo(map.value)

    loadingMap.value = false

    // 强制刷新地图容器尺寸（防止容器尺寸变化后瓦片偏移）
    await nextTick()
    if (map.value) {
      map.value.invalidateSize()
    }
  } catch (err) {
    console.error('地图初始化失败:', err)
    mapError.value = err.message || '地图数据加载失败，请检查网络后刷新页面'
    loadingMap.value = false
  }
}

// ===================== 天气数据查询 =====================
async function fetchWeatherByCity() {
  const city = cityInput.value.trim()
  if (!city) return

  loadingWeather.value = true
  weatherError.value = ''
  weatherData.value = null
  forecastList.value = []
  aiSuggestion.value = ''

  try {
    // 获取实时天气
    const nowRes = await getWeatherNow(city)
    if (nowRes.code !== '200') {
      throw new Error(nowRes.message || '查询天气失败')
    }

    weatherData.value = {
      cityName: city,
      temperature: parseFloat(nowRes.now.temp),
      feelsLike: parseFloat(nowRes.now.feelsLike),
      humidity: parseFloat(nowRes.now.humidity),
      windPower: nowRes.now.windScale,
      windDirection: nowRes.now.windDir,
      weather: nowRes.now.text
    }

    // 获取未来3天预报
    const forecastRes = await getWeather3D(city)
    if (forecastRes.code === '200' && forecastRes.daily) {
      forecastList.value = forecastRes.daily.slice(0, 3).map(day => ({
        date: day.fxDate,
        weather: day.textDay,
        high: parseFloat(day.tempMax),
        low: parseFloat(day.tempMin)
      }))
    }

    // 调用 AI 获取运动建议
    await fetchAISuggestion()
  } catch (err) {
    console.error('天气查询错误:', err)
    weatherError.value = err.message || '查询失败，请检查城市名称或网络'
  } finally {
    loadingWeather.value = false
  }
}

async function fetchAISuggestion() {
  if (!weatherData.value) return

  loadingAI.value = true
  try {
    const prompt = `请根据${weatherData.value.cityName}当前天气（${weatherData.value.weather}，${weatherData.value.temperature}°C，湿度${weatherData.value.humidity}%），提供户外运动建议。格式要求：✅推荐的活动，❌不推荐的活动，⚠️注意事项。`
    const response = await chatWithModel([{ role: 'user', content: prompt }])
    aiSuggestion.value = response.content
  } catch (err) {
    console.error('AI 请求失败:', err)
    aiSuggestion.value = '⚠️ AI 服务暂时不可用，请稍后重试。'
  } finally {
    loadingAI.value = false
  }
}

// ===================== 辅助函数 =====================
const getTempClass = (temp) => {
  if (temp >= 30) return 'temp-high'
  if (temp <= 10) return 'temp-low'
  return 'temp-normal'
}

const formatDate = (dateStr) => {
  return dateStr.split('-').slice(1).join('/')
}

const formatAIContent = (content) => {
  return content.replace(/\n/g, '<br>').replace(/✅|❌|⚠️/g, match => `<strong>${match}</strong>`)
}
</script>

<style scoped>
/* ========== 全局黑色主题 ========== */
.page {
  min-height: 100vh;
  background: linear-gradient(135deg, #0f0f13 0%, #1a1a20 100%);
  padding: 20px;
  color: #e0e0e0;
}

.bar {
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.back {
  color: #eee;
  text-decoration: none;
  padding: 8px 16px;
  background: #2a2a35;
  border-radius: 8px;
  transition: background 0.2s;
}

.back:hover {
  background: #3a3a4a;
}

h1 {
  text-align: center;
  color: #fff;
  font-size: 2.5rem;
  text-shadow: 0 0 15px rgba(64, 158, 255, 0.4);
  margin-bottom: 0;
}

.sub {
  text-align: center;
  color: #888;
  margin-bottom: 30px;
}

.card {
  background: #1e1e26;
  border-radius: 16px;
  padding: 24px;
  border: 1px solid #2d2d3a;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  margin-bottom: 20px;
}

/* 查询区域 */
.city-search {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.city-search input {
  background: #14141a;
  border: 1px solid #333;
  color: #fff;
  padding: 12px;
  border-radius: 8px;
  width: 280px;
  transition: border 0.2s;
}

.city-search input:focus {
  outline: none;
  border-color: #409eff;
}

.btn-primary {
  background: #409eff;
  color: #fff;
  border: none;
  padding: 12px 24px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-primary:hover:not(:disabled) {
  background: #66b1ff;
}

.btn-primary:disabled {
  background: #5a5a6e;
  cursor: not-allowed;
}

.err {
  color: #f56c6c;
  text-align: center;
  margin-top: 12px;
}

/* 地图区域 */
.map-section {
  position: relative;
}

.map-wrapper {
  position: relative;
  width: 100%;
  height: 500px;
  border-radius: 12px;
  overflow: hidden;
  background: #0a0a0f;
}

.map-container {
  width: 100%;
  height: 100%;
  /* 反色滤镜效果（保留原有设计风格） */
  filter: invert(90%) hue-rotate(180deg) brightness(1.2);
}

.map-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(4px);
  z-index: 10;
  border-radius: 12px;
}

.map-error-overlay {
  background: rgba(0, 0, 0, 0.85);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.2);
  border-top-color: #409eff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 12px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 天气信息网格 */
.weather-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.weather-item {
  background: #16161d;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #252530;
}

.weather-item .label {
  color: #666;
  font-size: 0.9rem;
  display: block;
  margin-bottom: 6px;
}

.weather-item .value {
  color: #fff;
  font-size: 1.3rem;
  font-weight: bold;
}

.temp-high {
  color: #ff5e57;
}

.temp-low {
  color: #0fbcf9;
}

.temp-normal {
  color: #05c46b;
}

/* 天气预报 */
.forecast-section {
  margin-top: 24px;
}

.forecast-list {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.forecast-item {
  flex: 1;
  min-width: 90px;
  background: #16161d;
  padding: 12px;
  border-radius: 10px;
  text-align: center;
  border: 1px solid #2a2a35;
}

.forecast-date {
  font-weight: bold;
  margin-bottom: 6px;
  color: #aaa;
}

.forecast-weather {
  margin: 6px 0;
}

.forecast-temp .high {
  color: #ff8c5a;
}

.forecast-temp .low {
  color: #7cb8ff;
}

/* AI 建议样式 */
.ai-suggestion-card {
  background: linear-gradient(145deg, #1e1e2d, #14141f);
  border: 1px solid #3a3a5a;
}

.ai-loading {
  text-align: center;
  padding: 20px;
}

.ai-content {
  line-height: 1.6;
  white-space: normal;
  word-break: break-word;
}

/* 响应式布局 */
.content-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 24px;
}

@media (max-width: 1000px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .city-search {
    flex-direction: column;
    align-items: center;
  }

  .city-search input {
    width: 100%;
  }

  .weather-grid {
    grid-template-columns: 1fr;
  }
}
</style>