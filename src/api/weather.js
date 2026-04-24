import apiClient from './request'

/**
 * 获取实时天气（通过后端代理）
 * @param {string} locationId - 城市ID
 * @returns {Promise<Object>} 实时天气数据
 */
export function getWeatherNow(locationId) {
  // 使用后端代理，避免跨域问题
  return apiClient.get('/weather/now', {
    params: {
      location: locationId
    }
  })
}

/**
 * 获取3天天气预报（通过后端代理）
 * @param {string} locationId - 城市ID
 * @returns {Promise<Object>} 天气预报数据
 */
export function getWeather3D(locationId) {
  // 使用后端代理，避免跨域问题
  return apiClient.get('/weather/3d', {
    params: {
      location: locationId
    }
  })
}

/**
 * 获取空气质量（通过后端代理）
 * @param {string} locationId - 城市ID
 * @returns {Promise<Object>} 空气质量数据
 */
export function getAirQuality(locationId) {
  // 使用后端代理，避免跨域问题
  return apiClient.get('/weather/air', {
    params: {
      location: locationId
    }
  })
}

/**
 * 获取生活指数
 * @param {string} locationId - 城市ID
 * @param {string} type - 指数类型（可选：1,2,3,5,6,8,9,10）
 * @returns {Promise<Object>} 生活指数数据
 */
export function getLifeStyle(locationId, type = '1,2,3,5,6,8,9,10') {
  return apiClient.get('/indices/1d', {
    params: {
      location: locationId,
      key: API_KEY,
      type: type
    }
  })
}
