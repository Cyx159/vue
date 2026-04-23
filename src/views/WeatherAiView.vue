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
          <div v-if="mapError" class="map-error">
            <p>⚠️ 地图加载失败</p>
            <p>{{ mapError }}</p>
          </div>
          <div v-else-if="loadingMap" class="map-loading">
            <div class="spinner"></div>
            <p>地图加载中...</p>
          </div>
          <div v-show="!loadingMap && !mapError" id="china-map" class="map-container"></div>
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
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { RouterLink } from 'vue-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getWeatherNow, getWeather3D } from '../api/weather'
import { chatWithModel } from '../api/llm'

const cityInput = ref('')
const weatherData = ref(null)
const forecastList = ref([])
const weatherWarning = ref(null)
const loadingWeather = ref(false)
const weatherError = ref('')
const aiSuggestion = ref('')
const loadingAI = ref(false)

const map = ref(null)
const geoJsonLayer = ref(null)
const loadingMap = ref(true)
const mapError = ref('')

const provinceToCityMap = {
  '北京市': '北京', '天津市': '天津', '上海市': '上海', '重庆市': '重庆',
  '河北省': '石家庄', '山西省': '太原', '辽宁省': '沈阳', '吉林省': '长春',
  '黑龙江省': '哈尔滨', '江苏省': '南京', '浙江省': '杭州', '安徽省': '合肥',
  '福建省': '福州', '江西省': '南昌', '山东省': '济南', '河南省': '郑州',
  '湖北省': '武汉', '湖南省': '长沙', '广东省': '广州', '广西壮族自治区': '南宁',
  '海南省': '海口', '四川省': '成都', '贵州省': '贵阳', '云南省': '昆明',
  '西藏自治区': '拉萨', '陕西省': '西安', '甘肃省': '兰州', '青海省': '西宁',
  '宁夏回族自治区': '银川', '新疆维吾尔自治区': '乌鲁木齐', '台湾省': '台北',
  '香港特别行政区': '香港', '澳门特别行政区': '澳门'
}

onMounted(async () => {
  await nextTick()
  setTimeout(async () => { await initMap() }, 100)
})

onBeforeUnmount(() => { if (map.value) map.value.remove() })

async function initMap() {
  try {
    loadingMap.value = true
    map.value = L.map('china-map', { center: [35.8, 104.2], zoom: 4 })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map.value)

    const response = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
    const chinaGeoJSON = await response.json()
    
    geoJsonLayer.value = L.geoJSON(chinaGeoJSON, {
      style: { fillColor: '#409EFF', weight: 1, color: '#333', fillOpacity: 0.5 },
      onEachFeature: (feature, layer) => {
        layer.on({
          mouseover: (e) => e.target.setStyle({ fillOpacity: 0.8 }),
          mouseout: (e) => geoJsonLayer.value.resetStyle(e.target),
          click: () => {
            const name = feature.properties.name
            if (provinceToCityMap[name]) {
              cityInput.value = provinceToCityMap[name]
              fetchWeatherByCity()
            }
          }
        })
      }
    }).addTo(map.value)

    loadingMap.value = false
    await nextTick()
    if (map.value) map.value.invalidateSize()
  } catch (e) {
    mapError.value = '地图加载失败'
    loadingMap.value = false
  }
}

async function fetchWeatherByCity() {
  if (!cityInput.value.trim()) return
  loadingWeather.value = true
  try {
    const res = await getWeatherNow(cityInput.value.trim())
    if (res.code === '200') {
      weatherData.value = {
        cityName: cityInput.value.trim(),
        temperature: parseFloat(res.now.temp),
        feelsLike: parseFloat(res.now.feelsLike),
        humidity: parseFloat(res.now.humidity),
        windPower: res.now.windScale,
        windDirection: res.now.windDir,
        weather: res.now.text
      }
      const fRes = await getWeather3D(cityInput.value.trim())
      if (fRes.code === '200') {
        forecastList.value = fRes.daily.slice(0, 3).map(d => ({
          date: d.fxDate, weather: d.textDay, high: parseFloat(d.tempMax), low: parseFloat(d.tempMin)
        }))
      }
      fetchAISuggestion()
    }
  } catch (e) { weatherError.value = '查询失败' }
  finally { loadingWeather.value = false }
}

async function fetchAISuggestion() {
  loadingAI.value = true
  try {
    const prompt = `根据${weatherData.value.cityName}的天气（${weatherData.value.weather}，${weatherData.value.temperature}度），给出运动建议。格式：✅推荐，❌不推荐，⚠️注意。`
    const res = await chatWithModel([{ role: 'user', content: prompt }])
    aiSuggestion.value = res.content
  } finally { loadingAI.value = false }
}

const getTempClass = (t) => t >= 30 ? 'temp-high' : t <= 10 ? 'temp-low' : 'temp-normal'
const formatDate = (s) => s.split('-').slice(1).join('/')
const formatAIContent = (c) => c.replace(/\n/g, '<br>').replace(/✅|❌|⚠️/g, m => `<br><strong>${m}</strong>`)
</script>

<style scoped>
/* 🌟 全套黑色主题 UI */
.page {
  min-height: 100vh;
  background: linear-gradient(135deg, #0f0f13 0%, #1a1a20 100%);
  padding: 20px;
  color: #e0e0e0;
}

.bar { padding: 16px; border-bottom: 1px solid rgba(255,255,255,0.05); }
.back { color: #eee; text-decoration: none; padding: 8px 16px; background: #2a2a35; border-radius: 8px; }

h1 { text-align: center; color: #fff; font-size: 2.5rem; text-shadow: 0 0 15px rgba(64,158,255,0.4); margin-bottom: 0; }
.sub { text-align: center; color: #888; margin-bottom: 30px; }

.card { background: #1e1e26; border-radius: 16px; padding: 24px; border: 1px solid #2d2d3a; box-shadow: 0 10px 30px rgba(0,0,0,0.5); margin-bottom: 20px; }

.city-search { display: flex; gap: 12px; justify-content: center; }
.city-search input { background: #14141a; border: 1px solid #333; color: #fff; padding: 12px; border-radius: 8px; width: 300px; }
.btn-primary { background: #409EFF; color: #fff; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; }

.content-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 24px; }
.map-container { height: 500px; border-radius: 12px; filter: invert(90%) hue-rotate(180deg) brightness(1.2); } /* 地图反色适配黑魂 */

.weather-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.weather-item { background: #16161d; padding: 16px; border-radius: 12px; border: 1px solid #252530; }
.weather-item .label { color: #666; font-size: 0.9rem; }
.weather-item .value { color: #fff; font-size: 1.3rem; font-weight: bold; margin-top: 4px; }

.forecast-list { display: flex; gap: 12px; margin-top: 10px; }
.forecast-item { flex: 1; background: #16161d; padding: 12px; border-radius: 10px; text-align: center; }

.ai-suggestion-card { background: linear-gradient(145deg, #1e1e2d, #14141f); border: 1px solid #3a3a5a; }
.temp-high { color: #ff5e57; }
.temp-low { color: #0fbcf9; }
.temp-normal { color: #05c46b; }

@media (max-width: 1000px) { .content-grid { grid-template-columns: 1fr; } }
</style>