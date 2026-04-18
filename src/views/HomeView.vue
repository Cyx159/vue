<template>
  <div class="home">
    <header class="home-header">
      <h1>碳排放与气候数据可视化</h1>
      <p>选择下方入口进入对应分析页面；全球监测大屏为此前搭建的交互式总览。</p>
    </header>

    <nav class="cards" aria-label="页面导航">
      <RouterLink class="card" to="/co2-per-capita">
        <h2>人均 CO₂ 排放分析</h2>
        <p>基于本地 CSV：全球趋势、重点国家对比与占比（ECharts）。</p>
        <span class="cta">进入 →</span>
      </RouterLink>

      <RouterLink class="card" to="/temperature">
        <h2>全球气温异常</h2>
        <p>基于 OWID 气温异常序列，查看全球平均及不确定区间。</p>
        <span class="cta">进入 →</span>
      </RouterLink>

      <RouterLink class="card card-accent" to="/monitor">
        <h2>全球碳中和与新能源监测大屏</h2>
        <p>地图、发电量构成、区域 CO₂ 趋势与时间轴（此前对话中完善的页面）。</p>
        <span class="cta">进入监测大屏 →</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>

<style scoped>
.home {
  min-height: 100vh;
  padding: clamp(24px, 4vw, 48px);
  background: radial-gradient(circle at top, rgba(79, 209, 255, 0.12), transparent 28%),
    linear-gradient(180deg, #061125 0%, #02070f 100%);
  color: #e7f1ff;
  font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.home-header {
  max-width: 720px;
  margin-bottom: 40px;
}

.home-header h1 {
  margin: 0 0 12px;
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  letter-spacing: 0.03em;
}

.home-header p {
  margin: 0;
  color: #a3b7d3;
  line-height: 1.65;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 24px;
  max-width: 1100px;
}

.card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 28px 24px;
  text-decoration: none;
  color: inherit;
  background: rgba(15, 28, 53, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.card:hover {
  transform: translateY(-4px);
  border-color: rgba(79, 209, 255, 0.35);
  box-shadow: 0 28px 90px rgba(0, 0, 0, 0.35);
}

.card-accent {
  border-color: rgba(124, 58, 237, 0.35);
  background: linear-gradient(145deg, rgba(20, 36, 68, 0.98), rgba(15, 28, 53, 0.94));
}

.card h2 {
  margin: 0;
  font-size: 1.25rem;
  color: #fff;
}

.card p {
  margin: 0;
  flex: 1;
  font-size: 0.95rem;
  color: #a3b7d3;
  line-height: 1.6;
}

.cta {
  font-weight: 600;
  font-size: 0.95rem;
  color: #4fd1ff;
}

.card-accent .cta {
  color: #c4b5fd;
}
</style>
