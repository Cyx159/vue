import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getWeatherNow, getWeather3D } from '@/api/weather'

// 省份列表（使用省份代码，后端会自动转换为城市代码）
const provinces = [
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
]

export const useWeatherStore = defineStore('weather', () => {
  // State
  const selectedProvince = ref('')
  const currentWeather = ref(null)
  const forecastList = ref([])
  const loading = ref(false)
  const error = ref('')

  // Getters
  const isHighTemperature = ref(false)
  const isExtremeWeather = ref(false)

  // Actions
  async function fetchWeather(provinceCode) {
    if (!provinceCode) return

    selectedProvince.value = provinceCode
    loading.value = true
    error.value = ''
    currentWeather.value = null
    forecastList.value = []

    try {
      // 直接传递省份代码，后端会自动转换为城市代码
      const location = provinceCode

      // 并行获取实时天气和预报
      const [weatherData, forecastData] = await Promise.all([
        getWeatherNow(location),
        getWeather3D(location)
      ])

      // 处理实时天气数据
      const now = weatherData.now
      currentWeather.value = {
        provinceName: getProvinceName(provinceCode),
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

      // 处理预报数据
      forecastList.value = forecastData.daily.map(day => ({
        date: day.fxDate,
        weather: day.textDay,
        high: parseFloat(day.tempMax),
        low: parseFloat(day.tempMin),
        isHighTemp: parseFloat(day.tempMax) >= 35
      })).slice(0, 3)

    } catch (e) {
      console.error(e)
      error.value = '天气数据获取失败，请检查网络连接或API密钥'
    } finally {
      loading.value = false
    }
  }

  function getProvinceName(code) {
    const provinces = [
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
    ]
    const province = provinces.find(p => p.code === code)
    return province ? province.name : '未知地区'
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

  function clearWeather() {
    selectedProvince.value = ''
    currentWeather.value = null
    forecastList.value = []
    error.value = ''
  }

  return {
    selectedProvince,
    currentWeather,
    forecastList,
    loading,
    error,
    fetchWeather,
    clearWeather
  }
})
