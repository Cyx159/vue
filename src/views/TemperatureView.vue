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
</style>
