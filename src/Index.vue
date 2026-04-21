<template>
  <div class="dashboard-container">
    <header class="header">
      <div class="title-group">
        <h1>全球碳中和与新能源监测大屏系统</h1>
        <p class="subtitle">能源结构变迁与宏观环境监测</p>
      </div>
      <div class="header-right">
        <div class="nav-buttons">
          <RouterLink class="nav-btn nav-btn-link" to="/">首页</RouterLink>
          <button type="button" @click="scrollToSection('map')" class="nav-btn">
            📍 碳排放地图
          </button>
          <button
            type="button"
            @click="scrollToSection('generation')"
            class="nav-btn"
          >
            ⚡ 发电量图
          </button>
          <button
            type="button"
            @click="scrollToSection('emissions')"
            class="nav-btn"
          >
            🌍 CO2排放图
          </button>
        </div>
        <div class="source-info">
          <span
            >数据来源：地图 {{ mapYear }} / 发电
            {{ generationYear }} (合成数据，灵感来自 Ember & OWID)</span
          >
        </div>
      </div>
    </header>

    <main class="main-content">
      <div ref="mapSection" class="map-container">
        <div ref="mapChart" class="chart chart--map"></div>
        <div class="timeline-control">
          <button type="button" @click="toggleMapPlay" class="play-pause-btn">
            {{ isMapPlaying ? "暂停" : "播放" }}
          </button>
          <div class="timeline-slider-container">
            <span class="timeline-year">{{ mapYear }}</span>
            <input
              type="range"
              :min="minYear"
              :max="maxYear"
              :value="mapYear"
              @input="onMapTimelineInput"
              @change="onMapTimelineChange"
              class="timeline-slider"
            />
            <span class="timeline-year end-year">{{ maxYear }}</span>
          </div>
        </div>
      </div>

      <div class="bottom-charts">
        <div
          ref="generationSection"
          class="chart-wrapper chart-wrapper--with-timeline"
        >
          <div ref="generationChart" class="chart chart--bottom"></div>
          <div class="timeline-control">
            <button
              type="button"
              @click="toggleGenerationPlay"
              class="play-pause-btn"
            >
              {{ isGenerationPlaying ? "暂停" : "播放" }}
            </button>
            <div class="timeline-slider-container">
              <span class="timeline-year">{{ generationYear }}</span>
              <input
                type="range"
                :min="minYear"
                :max="maxYear"
                :value="generationYear"
                @input="onGenerationTimelineInput"
                @change="onGenerationTimelineChange"
                class="timeline-slider"
              />
              <span class="timeline-year end-year">{{ maxYear }}</span>
            </div>
          </div>
        </div>
        <div ref="emissionsSection" class="chart-wrapper">
          <div ref="emissionsChart" class="chart chart--bottom"></div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import { RouterLink } from "vue-router";
import * as echarts from "echarts";
import worldJson from "./common/world.json";
import data from "./data.js";
import { toZhCountryName } from "./common/countryNameZh";

const mapYear = ref(2022);
const generationYear = ref(2022);
const minYear = 1990;
const maxYear = 2022;

let mapInstance = null;
let generationInstance = null;
let emissionsInstance = null;

const mapChart = ref(null);
const generationChart = ref(null);
const emissionsChart = ref(null);
const mapSection = ref(null);
const generationSection = ref(null);
const emissionsSection = ref(null);

const isMapPlaying = ref(false);
const isGenerationPlaying = ref(false);
let mapPlayInterval = null;
let generationPlayInterval = null;

const getSafeMapValue = (params) => {
  const rawValue = params?.data?.value ?? params?.value;
  const value = Array.isArray(rawValue)
    ? (rawValue[2] ?? rawValue[0])
    : rawValue;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const pauseMapPlay = () => {
  isMapPlaying.value = false;
  clearInterval(mapPlayInterval);
  mapPlayInterval = null;
};

const pauseGenerationPlay = () => {
  isGenerationPlaying.value = false;
  clearInterval(generationPlayInterval);
  generationPlayInterval = null;
};

const updateMapByYear = (newYear) => {
  if (!mapInstance) return;
  mapInstance.setOption({
    title: { text: `${newYear} 年全球碳排放分布 (Mt CO2)` },
    series: [{ data: data.getMapData(newYear) }],
  });
};

const updateGenerationByYear = (newYear) => {
  if (!generationInstance) return;
  generationInstance.setOption({
    title: { text: `${newYear} 年全球主要国家发电量构成 (TWh)` },
    series: data.getRaceChartSeries(newYear),
  });
};

const startMapPlay = () => {
  isMapPlaying.value = true;
  mapPlayInterval = setInterval(() => {
    let newYear = mapYear.value + 1;
    if (newYear > maxYear) {
      pauseMapPlay();
      newYear = maxYear;
    } else {
      mapYear.value = newYear;
      updateMapByYear(newYear);
    }
  }, 1000);
};

const startGenerationPlay = () => {
  isGenerationPlaying.value = true;
  generationPlayInterval = setInterval(() => {
    let newYear = generationYear.value + 1;
    if (newYear > maxYear) {
      pauseGenerationPlay();
      newYear = maxYear;
    } else {
      generationYear.value = newYear;
      updateGenerationByYear(newYear);
    }
  }, 1000);
};

const toggleMapPlay = () => {
  if (isMapPlaying.value) {
    pauseMapPlay();
  } else {
    startMapPlay();
  }
};

const toggleGenerationPlay = () => {
  if (isGenerationPlaying.value) {
    pauseGenerationPlay();
  } else {
    startGenerationPlay();
  }
};

const onMapTimelineInput = (event) => {
  const newYear = parseInt(event.target.value, 10);
  mapYear.value = newYear;
  if (isMapPlaying.value) pauseMapPlay();
};

const onMapTimelineChange = (event) => {
  const newYear = parseInt(event.target.value, 10);
  mapYear.value = newYear;
  updateMapByYear(newYear);
};

const onGenerationTimelineInput = (event) => {
  const newYear = parseInt(event.target.value, 10);
  generationYear.value = newYear;
  if (isGenerationPlaying.value) pauseGenerationPlay();
};

const onGenerationTimelineChange = (event) => {
  const newYear = parseInt(event.target.value, 10);
  generationYear.value = newYear;
  updateGenerationByYear(newYear);
};

const initMap = () => {
  echarts.registerMap("world", worldJson);
  mapInstance = echarts.init(mapChart.value, "dark");

  const option = {
    backgroundColor: "transparent",
    title: {
      text: `${mapYear.value} 年全球碳排放分布 (Mt CO2)`,
      left: "center",
      textStyle: { color: "#fff" },
    },
    tooltip: {
      trigger: "item",
      formatter: (params) => {
        const countryName = toZhCountryName(params.name);
        const value = getSafeMapValue(params);
        return `${countryName}: ${value} Mt CO2`;
      },
    },
    visualMap: {
      min: 0,
      max: 12000,
      text: ["高", "低"],
      realtime: false,
      calculable: true,
      inRange: {
        color: ["#ffcccc", "#ff3300"],
      },
      textStyle: { color: "#fff" },
    },
    series: [
      {
        name: "全球碳排放",
        type: "map",
        map: "world",
        roam: true,
        emphasis: {
          label: { show: true, color: "#fff" },
          itemStyle: { areaColor: "#ffaa00" },
        },
        data: data.getMapData(mapYear.value),
      },
    ],
  };

  mapInstance.setOption(option);
};

const initGenerationRaceChart = () => {
  generationInstance = echarts.init(generationChart.value, "dark");

  const option = {
    backgroundColor: "transparent",
    title: {
      text: `${generationYear.value} 年全球主要国家发电量构成 (TWh)`,
      left: "center",
      textStyle: { color: "#fff" },
    },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params) => {
        let html = `${toZhCountryName(params[0].name)}<br>`;
        params.forEach((param) => {
          html += `${param.seriesName}: ${param.value} TWh<br>`;
        });
        return html;
      },
    },
    legend: {
      data: ["煤炭", "天然气", "太阳能", "风能", "核能", "水力发电", "其他"],
      bottom: "5%",
      textStyle: { color: "#fff" },
    },
    grid: { left: "3%", right: "4%", bottom: "15%", containLabel: true },
    xAxis: {
      type: "value",
      name: "发电量 (TWh)",
      splitLine: { show: true, lineStyle: { color: "#333" } },
    },
    yAxis: {
      type: "category",
      data: data.getRaceChartYAxis(),
      axisLabel: {
        formatter: (value) => toZhCountryName(value),
      },
      splitLine: { show: false },
    },
    series: data.getRaceChartSeries(generationYear.value),
  };

  generationInstance.setOption(option);
};

const initEmissionsChart = () => {
  emissionsInstance = echarts.init(emissionsChart.value, "dark");

  const option = {
    backgroundColor: "transparent",
    title: {
      text: `全球主要区域 CO2 排放趋势 (1990-2022, Mt CO2)`,
      left: "center",
      textStyle: { color: "#fff" },
    },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "cross", label: { backgroundColor: "#6a7985" } },
    },
    legend: {
      data: ["全球", "中国", "美国", "欧盟", "印度"],
      bottom: "5%",
      textStyle: { color: "#fff" },
    },
    grid: { left: "3%", right: "4%", bottom: "15%", containLabel: true },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: data.getEmissionsChartXAxis(),
      splitLine: { show: false },
    },
    yAxis: {
      type: "value",
      name: "Mt CO2",
      splitLine: { show: true, lineStyle: { color: "#333" } },
    },
    series: data.getEmissionsChartSeries(),
  };

  emissionsInstance.setOption(option);
};

const scrollToSection = (section) => {
  const element =
    section === "map"
      ? mapSection.value
      : section === "generation"
        ? generationSection.value
        : section === "emissions"
          ? emissionsSection.value
          : null;

  element?.scrollIntoView({ behavior: "smooth", block: "start" });
};

onMounted(async () => {
  await nextTick();
  initMap();
  initGenerationRaceChart();
  initEmissionsChart();

  setTimeout(() => {
    emissionsInstance?.setOption({
      series: data.getEmissionsChartSeries(true),
    });
  }, 500);

  window.addEventListener("resize", onResize);
});

const onResize = () => {
  mapInstance?.resize();
  generationInstance?.resize();
  emissionsInstance?.resize();
};

onUnmounted(() => {
  pauseMapPlay();
  pauseGenerationPlay();
  window.removeEventListener("resize", onResize);
  mapInstance?.dispose();
  generationInstance?.dispose();
  emissionsInstance?.dispose();
});
</script>

<style scoped>
.dashboard-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-height: 100vh;
  background-color: #0c0d15;
  color: #fff;
  font-family: Arial, sans-serif;
  overflow: hidden;
}

.header {
  flex-shrink: 0;
  min-height: 100px;
  background-color: rgba(12, 13, 21, 0.95);
  padding: 15px 40px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 2px solid #292a39;
  z-index: 100;
  position: sticky;
  top: 0;
  backdrop-filter: blur(10px);
}

.header h1 {
  margin: 0;
  font-size: 32px;
  font-weight: bold;
}

.subtitle {
  margin: 5px 0 0;
  font-size: 16px;
  color: #888;
}

.header-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}

.nav-buttons {
  display: flex;
  gap: 10px;
}

.nav-btn {
  background-color: rgba(63, 81, 181, 0.8);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
  white-space: nowrap;
}

.nav-btn:hover {
  background-color: rgba(63, 81, 181, 1);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

.nav-btn-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  box-sizing: border-box;
}

.source-info {
  font-size: 14px;
  color: #888;
  display: flex;
  align-items: center;
  gap: 10px;
}

.main-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 20px 40px;
  gap: 20px;
  position: relative;
  z-index: 1;
  overflow-y: auto;
}

.map-container {
  flex: 0 0 600px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: linear-gradient(
    135deg,
    rgba(20, 20, 30, 0.9) 0%,
    rgba(15, 15, 25, 0.95) 100%
  );
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  padding: 15px;
  position: relative;
  z-index: 1;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.bottom-charts {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.chart-wrapper {
  flex: 1;
  min-height: 280px;
  display: flex;
  flex-direction: column;
  background: linear-gradient(
    135deg,
    rgba(20, 20, 30, 0.9) 0%,
    rgba(15, 15, 25, 0.95) 100%
  );
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  padding: 15px;
  position: relative;
  z-index: 1;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.chart-wrapper--with-timeline {
  min-height: 360px;
}

.chart {
  width: 100%;
  min-height: 0;
  flex: 1;
  position: relative;
  z-index: 1;
}

.chart--map {
  min-height: 540px;
}

.chart--bottom {
  min-height: 240px;
}

.timeline-control {
  display: flex;
  align-items: center;
  gap: 15px;
  background-color: rgba(20, 20, 30, 0.8);
  padding: 10px 20px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
  margin-top: 10px;
}

.play-pause-btn {
  background-color: #3f51b5;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 8px 16px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
  min-width: 60px;
}

.play-pause-btn:hover {
  background-color: #303f9f;
}

.timeline-slider-container {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
}

.timeline-year {
  font-size: 14px;
  color: white;
  min-width: 40px;
}

.end-year {
  color: #888;
  text-align: right;
}

.timeline-slider {
  flex: 1;
  -webkit-appearance: none;
  width: 100%;
  height: 4px;
  background: #444;
  outline: none;
  border-radius: 2px;
}

.timeline-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}

.timeline-slider::-moz-range-thumb {
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}
</style>
