import axios from 'axios'

// 创建 axios 实例
// 开发环境：通过 Vite 代理到后端服务器
// 生产环境：使用相对路径（同一域名）
const apiClient = axios.create({
  baseURL: import.meta.env.DEV ? 'http://localhost:3001/api' : '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
apiClient.interceptors.request.use(
  (config) => {
    // 可以在这里添加认证信息等
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => {
    const { data } = response
    // 后端代理返回的数据格式：{ code: '200', ... }
    // 如果是错误响应，抛出异常
    if (data.error) {
      console.error('API Error:', data.error)
      return Promise.reject(new Error(data.error))
    }
    return data
  },
  (error) => {
    console.error('Request Error:', error)
    const message = error.response?.data?.error || error.message || '请求失败'
    return Promise.reject(new Error(message))
  }
)

export default apiClient
