<template>
  <div class="home">
    <div class="bg-grid" aria-hidden="true"></div>
    <div class="bg-particles" aria-hidden="true"></div>
    <div class="bg-orb bg-orb--left" aria-hidden="true"></div>
    <div class="bg-orb bg-orb--right" aria-hidden="true"></div>

    <header class="hero">
      <p class="eyebrow">Climate Intelligence Platform</p>
      <h1 class="hero-title">
        <span>碳排放与气候</span>
        <span>数据可视化中心</span>
      </h1>
      <p class="hero-desc">
        聚合人均碳排放、温度异常与全球监测大屏，快速进入关键视角，观察能源转型与气候变化的联动趋势。
      </p>
    </header>

    <nav class="cards" aria-label="页面导航">
      <RouterLink class="card" to="/co2-per-capita">
        <span class="card-tag">CO2</span>
        <h2>人均 CO₂ 排放分析</h2>
        <p>按国家对比排放变化、结构差异与长期趋势。</p>
        <span class="cta">进入分析 →</span>
      </RouterLink>

      <RouterLink class="card" to="/temperature">
        <span class="card-tag">TEMP</span>
        <h2>全球气温异常</h2>
        <p>查看全球平均温度异常及其不确定区间变化。</p>
        <span class="cta">进入分析 →</span>
      </RouterLink>

      <RouterLink class="card card-main" to="/monitor">
        <span class="card-tag">LIVE</span>
        <h2>全球碳中和与新能源监测大屏</h2>
        <p>以地图、发电结构和时间轴构建动态总览，面向演示与监测场景。</p>
        <span class="cta">进入监测大屏 →</span>
      </RouterLink>

      <RouterLink class="card" to="/weather-ai">
        <span class="card-tag">AI</span>
        <h2>城市天气预警 + 百炼助手</h2>
        <p>输入城市获取实时天气、模拟预警，并调用 qwen3.6-plus 获取建议。</p>
        <span class="cta">进入页面 →</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700&family=Noto+Sans+SC:wght@400;500;700&display=swap');

.home {
  --bg-0: #07131d;
  --bg-1: #03080d;
  --panel: rgba(8, 22, 36, 0.78);
  --panel-strong: rgba(9, 28, 46, 0.9);
  --line: rgba(86, 194, 255, 0.25);
  --line-strong: rgba(86, 194, 255, 0.6);
  --text-main: #e9f7ff;
  --text-soft: #9fbbcb;
  --accent: #56c2ff;
  --accent-2: #7dffd3;

  position: relative;
  isolation: isolate;
  min-height: 100vh;
  padding: clamp(24px, 5vw, 64px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: clamp(22px, 4vh, 42px);
  background:
    radial-gradient(circle at 20% 10%, rgba(46, 178, 255, 0.14), transparent 36%),
    radial-gradient(circle at 82% 88%, rgba(83, 255, 206, 0.12), transparent 34%),
    linear-gradient(160deg, var(--bg-0) 0%, var(--bg-1) 70%);
  color: var(--text-main);
  font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
  overflow: hidden;
}

.bg-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-size: 36px 36px;
  mask-image: radial-gradient(circle at 50% 48%, black 30%, transparent 82%);
  z-index: -3;
}

.bg-particles {
  position: absolute;
  inset: 0;
  z-index: -2;
  opacity: 0.55;
  background-image:
    radial-gradient(circle at 12% 28%, rgba(104, 216, 255, 0.7) 1px, transparent 2px),
    radial-gradient(circle at 70% 22%, rgba(125, 255, 211, 0.7) 1px, transparent 2px),
    radial-gradient(circle at 35% 72%, rgba(104, 216, 255, 0.6) 1px, transparent 2px),
    radial-gradient(circle at 82% 64%, rgba(125, 255, 211, 0.65) 1px, transparent 2px),
    radial-gradient(circle at 52% 46%, rgba(171, 233, 255, 0.6) 1px, transparent 2px);
  animation: particlesDrift 18s linear infinite;
}

.bg-orb {
  position: absolute;
  width: 380px;
  aspect-ratio: 1;
  border-radius: 50%;
  filter: blur(70px);
  z-index: -2;
  animation: orbFloat 8s ease-in-out infinite;
}

.bg-orb--left {
  left: -120px;
  top: -140px;
  background: rgba(80, 182, 255, 0.28);
}

.bg-orb--right {
  right: -130px;
  bottom: -160px;
  background: rgba(80, 255, 214, 0.2);
  animation-delay: -3s;
}

.hero {
  max-width: 780px;
  animation: riseIn 0.7s ease-out both;
}

.eyebrow {
  margin: 0 0 12px;
  display: inline-block;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: rgba(0, 0, 0, 0.2);
  color: #bde9ff;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-family: 'Orbitron', sans-serif;
  font-size: 0.75rem;
}

.hero h1 {
  margin: 0 0 14px;
  font-size: clamp(2rem, 4.4vw, 3.5rem);
  line-height: 1.15;
  letter-spacing: 0.03em;
}

.hero-title {
  display: grid;
  gap: 4px;
}

.hero-title span {
  display: block;
}

.hero-title span:last-child {
  color: #d8f4ff;
  text-shadow: 0 0 18px rgba(86, 194, 255, 0.25);
}

.hero-desc {
  margin: 0;
  font-size: clamp(0.98rem, 1.3vw, 1.1rem);
  color: var(--text-soft);
  line-height: 1.7;
  max-width: 70ch;
}

.cards {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: clamp(14px, 2vw, 22px);
  width: min(1200px, 100%);
}

.card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  padding: clamp(18px, 2.2vw, 28px);
  min-height: 230px;
  text-decoration: none;
  color: inherit;
  background: linear-gradient(165deg, var(--panel), rgba(5, 13, 22, 0.86));
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.09), 0 20px 60px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(5px);
  overflow: hidden;
  opacity: 0;
  animation: cardEnter 0.75s cubic-bezier(0.2, 0.9, 0.2, 1) forwards;
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}

.card::before {
  content: '';
  position: absolute;
  width: 160%;
  height: 2px;
  top: 0;
  left: -170%;
  background: linear-gradient(90deg, transparent, var(--accent), var(--accent-2), transparent);
  opacity: 0.75;
}

.card:hover::before {
  animation: scanLine 1.3s ease-out;
}

.card:nth-child(1) {
  grid-column: 1 / span 4;
  animation-delay: 0.12s;
}

.card:nth-child(2) {
  grid-column: 5 / span 4;
  animation-delay: 0.24s;
}

.card-main {
  grid-column: 9 / span 4;
  background: linear-gradient(165deg, var(--panel-strong), rgba(7, 18, 31, 0.95));
  min-height: 320px;
  animation-delay: 0.36s;
}

.card:nth-child(4) {
  grid-column: 1 / span 4;
  animation-delay: 0.48s;
}

.card:hover {
  transform: translateY(-6px);
  border-color: var(--line-strong);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 26px 80px rgba(0, 0, 0, 0.42);
}

.card-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 54px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(86, 194, 255, 0.16);
  border: 1px solid rgba(86, 194, 255, 0.5);
  color: #b4ebff;
  font-family: 'Orbitron', sans-serif;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
}

.card h2 {
  margin: 0;
  font-size: clamp(1.08rem, 1.35vw, 1.35rem);
  line-height: 1.45;
  color: #f6fbff;
}

.card p {
  margin: 0;
  flex: 1;
  font-size: 0.95rem;
  color: var(--text-soft);
  line-height: 1.6;
}

.cta {
  margin-top: 2px;
  font-weight: 700;
  color: var(--accent);
  letter-spacing: 0.02em;
}

@keyframes riseIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes orbFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(16px);
  }
}

@keyframes scanLine {
  from {
    left: -170%;
  }
  to {
    left: 130%;
  }
}

@keyframes particlesDrift {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-10px, 8px, 0);
  }
}

@keyframes cardEnter {
  from {
    opacity: 0;
    transform: translateY(22px) scale(0.985);
    filter: blur(2px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}

@media (max-width: 980px) {
  .cards {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .card:nth-child(1),
  .card:nth-child(2),
  .card:nth-child(4),
  .card-main {
    grid-column: span 3;
  }

  .card-main {
    min-height: 260px;
  }
}

@media (max-width: 680px) {
  .home {
    justify-content: flex-start;
    padding-top: 22px;
  }

  .hero h1 {
    font-size: clamp(1.6rem, 8vw, 2.2rem);
  }

  .hero-title {
    gap: 2px;
  }

  .cards {
    grid-template-columns: 1fr;
  }

  .card:nth-child(1),
  .card:nth-child(2),
  .card:nth-child(4),
  .card-main {
    grid-column: auto;
    min-height: 200px;
  }
}
</style>
