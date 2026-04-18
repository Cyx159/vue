<template>
  <div class="co2-root">
    <div class="top-bar">
      <RouterLink class="back" to="/">← 返回导航</RouterLink>
    </div>
    <div class="dashboard">
      <header class="dashboard-header">
        <div>
          <h1>碳排放与绿色发展可视化大屏</h1>
          <p>在同一页面呈现全球 CO₂ 趋势、重点国家排放对比与排放占比分析。</p>
        </div>
        <RouterLink class="to-monitor" to="/monitor"
          >打开全球碳中和监测大屏 →</RouterLink
        >
      </header>

      <main class="dashboard-main">
        <aside class="dashboard-sidebar">
          <div class="card card-panel">
            <h2>筛选控制</h2>
            <div class="filter-group">
              <label for="yearStartSelect">年份范围</label>
              <div class="range-row">
                <select
                  id="yearStartSelect"
                  v-model.number="state.selectedStartYear"
                >
                  <option v-for="y in state.years" :key="'s' + y" :value="y">
                    {{ y }}
                  </option>
                </select>
                <span>—</span>
                <select
                  id="yearEndSelect"
                  v-model.number="state.selectedEndYear"
                >
                  <option v-for="y in state.years" :key="'e' + y" :value="y">
                    {{ y }}
                  </option>
                </select>
              </div>

              <label for="countrySelect">选择国家</label>
              <select id="countrySelect" v-model="state.selectedCountry">
                <option value="World">{{ displayCountryName("World") }}</option>
                <option v-for="c in state.countries" :key="c" :value="c">
                  {{ displayCountryName(c) }}
                </option>
              </select>

              <button type="button" @click="applyFilter">应用筛选</button>
            </div>
          </div>

          <div class="card card-panel">
            <h2>研究意义</h2>
            <p>帮助政策分析者更快发现碳排放趋势与绿色发展关键节点。</p>
          </div>
          <div class="card card-panel">
            <h2>数据来源</h2>
            <ul>
              <li>本地 CSV 数据</li>
              <li>Our World In Data</li>
              <li>全球人均 CO₂ 排放数据集</li>
            </ul>
          </div>
        </aside>

        <section class="dashboard-content">
          <div v-if="loadError" class="card card-panel">
            <p>{{ loadError }}</p>
          </div>
          <div v-else class="chart-grid">
            <div class="card chart-card">
              <div class="card-title"><span>全球人均 CO₂ 排放趋势</span></div>
              <div ref="lineChartEl" class="chart-panel"></div>
            </div>
            <div class="card chart-card">
              <div class="card-title"><span>重点国家人均 CO₂ 对比</span></div>
              <div ref="barChartEl" class="chart-panel"></div>
            </div>
            <div class="card chart-card">
              <div class="card-title">
                <span>TOP6人均CO₂排放 国家排放占比</span>
              </div>
              <div ref="pieChartEl" class="chart-panel"></div>
            </div>
          </div>
        </section>
      </main>

      <footer class="dashboard-footer">
        <p>
          总结：本大屏融合趋势、对比与结构三类图表，帮助直观把握碳排放与绿色发展关系。
        </p>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, onUnmounted, nextTick } from "vue";
import { RouterLink } from "vue-router";
import * as echarts from "echarts";
import { toZhCountryName } from "../common/countryNameZh";

const CSV_URL = `${import.meta.env.BASE_URL}co2-emissions-per-capita/co2-emissions-per-capita.csv`;

const state = reactive({
  co2Data: [],
  years: [],
  countries: [],
  countryCodeMap: {},
  selectedCountry: "World",
  selectedStartYear: null,
  selectedEndYear: null,
});

const loadError = ref("");
const lineChartEl = ref(null);
const barChartEl = ref(null);
const pieChartEl = ref(null);

let lineChart = null;
let barChart = null;
let pieChart = null;

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(",");
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ? values[index].trim() : "";
    });
    return row;
  });
}

function getUniqueYears(data) {
  const set = new Set();
  data.forEach((row) => {
    const year = Number(row.Year);
    if (!Number.isNaN(year)) set.add(year);
  });
  return Array.from(set).sort((a, b) => a - b);
}

function getEntityTrend(data, entity) {
  return data
    .filter((row) => row.Entity === entity)
    .map((row) => ({
      year: Number(row.Year),
      value: parseFloat(row["CO₂ emissions per capita"]) || 0,
    }))
    .filter((item) => !Number.isNaN(item.year))
    .sort((a, b) => a.year - b.year);
}

function getCountryList(data) {
  const codeMap = {};
  const set = new Set();
  data.forEach((row) => {
    if (row.Entity && row.Entity !== "World") {
      set.add(row.Entity);
      if (row.Code) codeMap[row.Entity] = row.Code;
    }
  });
  return {
    countries: Array.from(set).sort((a, b) =>
      toZhCountryName(a, codeMap[a]).localeCompare(
        toZhCountryName(b, codeMap[b]),
        "zh-Hans-u-co-pinyin",
      ),
    ),
    codeMap,
  };
}

function displayCountryName(country) {
  return toZhCountryName(country, state.countryCodeMap[country]);
}

function getTopCountries(data, count = 6) {
  return data
    .filter((row) => row.Entity && row.Entity !== "World")
    .map((row) => ({
      name: row.Entity,
      value: parseFloat(row["CO₂ emissions per capita"]) || 0,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, count);
}

function createLineChart() {
  lineChart = echarts.init(lineChartEl.value);
  lineChart.setOption({
    backgroundColor: "transparent",
    textStyle: { color: "#cbd6f1" },
    tooltip: { trigger: "axis" },
    toolbox: {
      feature: {
        dataZoom: { yAxisIndex: "none" },
        restore: {},
        saveAsImage: {},
      },
      iconStyle: { borderColor: "#8fbfff" },
    },
    dataZoom: [{ type: "slider", start: 0, end: 100 }, { type: "inside" }],
    xAxis: {
      type: "category",
      data: [],
      boundaryGap: false,
      axisLine: { lineStyle: { color: "#475c8a" } },
      axisLabel: { color: "#9bb0d5" },
    },
    yAxis: {
      type: "value",
      name: "人均CO2排放 (吨)",
      axisLine: { lineStyle: { color: "#475c8a" } },
      splitLine: { lineStyle: { color: "rgba(255,255,255,0.08)" } },
      axisLabel: { color: "#9bb0d5" },
    },
    series: [],
  });
}

function createBarChart() {
  barChart = echarts.init(barChartEl.value);
  barChart.setOption({
    backgroundColor: "transparent",
    textStyle: { color: "#cbd6f1" },
    tooltip: { trigger: "axis" },
    toolbox: {
      feature: {
        dataView: { readOnly: true },
        dataZoom: { yAxisIndex: "none" },
        restore: {},
        saveAsImage: {},
      },
    },
    dataZoom: [{ type: "slider", start: 0, end: 90 }, { type: "inside" }],
    xAxis: {
      type: "category",
      data: [],
      axisLine: { lineStyle: { color: "#4f6ca4" } },
      axisLabel: { color: "#9bb0d5" },
    },
    yAxis: {
      type: "value",
      axisLine: { lineStyle: { color: "#4f6ca4" } },
      splitLine: { lineStyle: { color: "rgba(255,255,255,0.08)" } },
      axisLabel: { color: "#9bb0d5" },
    },
    series: [
      {
        name: "人均CO2排放",
        type: "bar",
        itemStyle: { color: "#7c3aed" },
        data: [],
      },
    ],
  });
}

function createPieChart() {
  pieChart = echarts.init(pieChartEl.value);
  pieChart.setOption({
    backgroundColor: "transparent",
    textStyle: { color: "#cbd6f1" },
    tooltip: { trigger: "item" },
    legend: {
      type: "scroll",
      top: "5%",
      textStyle: { color: "#9bb0d5" },
    },
    toolbox: {
      feature: {
        restore: {},
        saveAsImage: {},
      },
    },
    series: [
      {
        name: "排放占比",
        type: "pie",
        radius: ["40%", "65%"],
        center: ["50%", "55%"],
        label: { color: "#d5e1ff" },
        itemStyle: { borderColor: "#061125", borderWidth: 2 },
        data: [],
      },
    ],
  });
}

function buildTopCountrySeries(filteredData) {
  const latestRecords = filteredData.filter(
    (row) => Number(row.Year) === state.selectedEndYear,
  );
  const top = getTopCountries(latestRecords, 6);
  if (state.selectedCountry !== "World" && state.selectedCountry) {
    const hasSelected = top.some((item) => item.name === state.selectedCountry);
    if (!hasSelected) {
      const selectedTrend = getEntityTrend(filteredData, state.selectedCountry);
      if (selectedTrend.length) {
        top.push({
          name: state.selectedCountry,
          value: selectedTrend[selectedTrend.length - 1].value,
        });
      }
    }
  }
  return top;
}

function fillSeriesData(years, trend) {
  const valueMap = new Map(trend.map((item) => [item.year, item.value]));
  return years.map((year) => valueMap.get(year) ?? 0);
}

function updateCharts() {
  if (!lineChart || !barChart || !pieChart) return;

  const filtered = state.co2Data.filter((row) => {
    const year = Number(row.Year);
    return year >= state.selectedStartYear && year <= state.selectedEndYear;
  });

  const worldTrend = getEntityTrend(filtered, "World");
  const selectedTrend =
    state.selectedCountry !== "World"
      ? getEntityTrend(filtered, state.selectedCountry)
      : [];
  const years = Array.from(
    new Set([
      ...worldTrend.map((item) => item.year),
      ...selectedTrend.map((item) => item.year),
    ]),
  ).sort((a, b) => a - b);

  const series = [];
  if (worldTrend.length) {
    series.push({
      name: displayCountryName("World"),
      type: "line",
      smooth: true,
      symbolSize: 6,
      lineStyle: { width: 3, color: "#4fd1ff" },
      areaStyle: { color: "rgba(79,209,255,0.18)" },
      data: fillSeriesData(years, worldTrend),
    });
  }
  if (selectedTrend.length) {
    series.push({
      name: displayCountryName(state.selectedCountry),
      type: "line",
      smooth: true,
      symbolSize: 6,
      lineStyle: { width: 3, color: "#7c3aed" },
      areaStyle: { color: "rgba(124,58,237,0.18)" },
      data: fillSeriesData(years, selectedTrend),
    });
  }

  lineChart.setOption({
    xAxis: { data: years.map(String) },
    series,
  });

  const topCountries = buildTopCountrySeries(filtered);
  const barNames = topCountries.map((item) => displayCountryName(item.name));
  const barValues = topCountries.map((item) => item.value);
  barChart.setOption({
    xAxis: { data: barNames },
    series: [{ data: barValues }],
  });

  pieChart.setOption({
    legend: { data: barNames },
    series: [
      {
        data: topCountries.map((item) => ({
          name: displayCountryName(item.name),
          value: item.value,
        })),
      },
    ],
  });
}

function applyFilter() {
  const start = state.selectedStartYear;
  const end = state.selectedEndYear;
  if (start > end) {
    alert("开始年份不能晚于结束年份，请重新选择。");
    return;
  }
  updateCharts();
}

function onResize() {
  lineChart?.resize();
  barChart?.resize();
  pieChart?.resize();
}

onMounted(async () => {
  try {
    const res = await fetch(CSV_URL);
    if (!res.ok) throw new Error(`无法加载数据 (${res.status})`);
    const co2Text = await res.text();
    state.co2Data = parseCsv(co2Text);
    state.years = getUniqueYears(state.co2Data);
    const { countries, codeMap } = getCountryList(state.co2Data);
    state.countries = countries;
    state.countryCodeMap = codeMap;
    state.selectedStartYear = state.years[0];
    state.selectedEndYear = state.years[state.years.length - 1];
    state.selectedCountry = "World";

    await nextTick();
    createLineChart();
    createBarChart();
    createPieChart();
    updateCharts();
    window.addEventListener("resize", onResize);
  } catch (e) {
    console.error(e);
    loadError.value =
      "数据加载失败，请确认 public/co2-emissions-per-capita 下 CSV 是否存在。";
  }
});

onUnmounted(() => {
  window.removeEventListener("resize", onResize);
  lineChart?.dispose();
  barChart?.dispose();
  pieChart?.dispose();
  lineChart = barChart = pieChart = null;
});
</script>

<style scoped>
.co2-root {
  min-height: 100vh;
}

.top-bar {
  padding: 12px 24px 0;
  background: #061125;
}

.back {
  display: inline-block;
  color: #4fd1ff;
  text-decoration: none;
  font-size: 0.95rem;
}

.back:hover {
  text-decoration: underline;
}

.dashboard-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.to-monitor {
  flex-shrink: 0;
  align-self: center;
  padding: 10px 18px;
  border-radius: 12px;
  background: linear-gradient(
    135deg,
    rgba(63, 81, 181, 0.95),
    rgba(124, 58, 237, 0.85)
  );
  color: #fff;
  text-decoration: none;
  font-size: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.15);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
}

.to-monitor:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 24px rgba(79, 209, 255, 0.2);
}

.dashboard {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding: 24px;
  background:
    radial-gradient(circle at top, rgba(79, 209, 255, 0.12), transparent 26%),
    linear-gradient(180deg, #061125 0%, #02070f 100%);
}

.dashboard-main {
  display: flex;
  gap: 32px;
  flex: 1;
  min-height: 0;
}

.dashboard-sidebar {
  width: 320px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.dashboard-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
  gap: 16px;
}

.chart-card {
  display: flex;
  flex-direction: column;
  min-height: 400px;
}

.chart-panel {
  flex: 1;
  min-height: 350px;
  width: 100%;
}

.card {
  padding: 16px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
  background: rgba(15, 28, 53, 0.94);
}

.card-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.card h2 {
  font-size: 0.95rem;
  color: #e7f1ff;
  margin: 0;
}

.card p {
  font-size: 0.9rem;
  color: #a3b7d3;
  margin: 0;
  line-height: 1.5;
}

.card ul {
  margin: 0;
  padding-left: 20px;
  font-size: 0.9rem;
  color: #a3b7d3;
}

.card li {
  margin: 4px 0;
}

.card-title {
  font-size: 0.95rem;
  font-weight: 500;
  color: #e7f1ff;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.filter-group label {
  font-size: 0.9rem;
  color: #a3b7d3;
}

.range-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.range-row select {
  flex: 1;
}

select {
  width: 100%;
  padding: 8px 12px;
  background: rgba(5, 11, 24, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  color: #e7f1ff;
  font-size: 0.9rem;
  cursor: pointer;
}

select:hover {
  border-color: rgba(79, 209, 255, 0.5);
}

select:focus {
  outline: none;
  border-color: #4fd1ff;
  box-shadow: 0 0 8px rgba(79, 209, 255, 0.2);
}

button {
  padding: 10px 16px;
  background: linear-gradient(
    135deg,
    rgba(79, 209, 255, 0.9),
    rgba(124, 58, 237, 0.9)
  );
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  color: #fff;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

button:hover {
  background: linear-gradient(
    135deg,
    rgba(79, 209, 255, 1),
    rgba(124, 58, 237, 1)
  );
  box-shadow: 0 8px 16px rgba(79, 209, 255, 0.3);
  transform: translateY(-1px);
}

.dashboard-footer {
  margin-top: 32px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  text-align: center;
  font-size: 0.9rem;
  color: #a3b7d3;
}

@media (max-width: 1200px) {
  .chart-grid {
    grid-template-columns: 1fr;
  }

  .dashboard-main {
    flex-direction: column;
  }

  .dashboard-sidebar {
    width: 100%;
  }
}
</style>
