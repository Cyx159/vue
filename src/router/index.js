import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/co2-per-capita',
      name: 'co2-per-capita',
      component: () => import('../views/Co2PerCapitaView.vue')
    },
    {
      path: '/temperature',
      name: 'temperature',
      component: () => import('../views/TemperatureView.vue')
    },
    {
      path: '/monitor',
      name: 'monitor',
      component: () => import('../Index.vue')
    },
    {
      path: '/weather-ai',
      name: 'weather-ai',
      component: () => import('../views/WeatherAiView.vue')
    },
    {
      path: '/china-weather',
      name: 'china-weather',
      component: () => import('../views/ChinaMapWeatherView.vue')
    }
  ]
})
