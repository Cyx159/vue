// 合成数据生成器 - 全球碳排放与能源数据
// 数据灵感来自 Ember & OWID (Our World in Data)

const years = []
for (let y = 1990; y <= 2022; y++) {
  years.push(y)
}

// 主要国家/地区列表
const countries = ['China', 'United States', 'India', 'Russia', 'Japan', 'Germany', 'Brazil', 'Canada', 'United Kingdom', 'France']

// 生成平滑的增长曲线
function generateGrowthCurve(startValue, endValue, growthType = 'linear') {
  const data = []
  for (let i = 0; i < years.length; i++) {
    const t = i / (years.length - 1)
    let value
    if (growthType === 'exponential') {
      value = startValue * Math.pow(endValue / startValue, t)
    } else if (growthType === 'logistic') {
      const L = endValue
      const k = 0.15
      const t0 = years.length / 2
      value = L / (1 + Math.exp(-k * (i - t0)))
    } else {
      value = startValue + (endValue - startValue) * t
    }
    data.push(Math.round(value))
  }
  return data
}

// 地图数据 - 各国碳排放 (Mt CO2)
const mapDataByYear = {}
years.forEach((year, idx) => {
  const t = idx / (years.length - 1)
  
  mapDataByYear[year] = [
    { name: 'China', value: Math.round(2420 + 9050 * Math.pow(t, 1.5)) },
    { name: 'United States', value: Math.round(5130 - 800 * t + 700 * Math.sin(t * Math.PI)) },
    { name: 'India', value: Math.round(590 + 2500 * Math.pow(t, 1.3)) },
    { name: 'Russia', value: Math.round(2520 - 600 * t + 200 * Math.sin(t * Math.PI * 2)) },
    { name: 'Japan', value: Math.round(1150 - 100 * t) },
    { name: 'Germany', value: Math.round(1030 - 350 * t) },
    { name: 'Brazil', value: Math.round(300 + 200 * t) },
    { name: 'Canada', value: Math.round(450 + 100 * t) },
    { name: 'United Kingdom', value: Math.round(600 - 250 * t) },
    { name: 'France', value: Math.round(400 - 100 * t) },
    { name: 'Indonesia', value: Math.round(200 + 400 * Math.pow(t, 1.2)) },
    { name: 'Australia', value: Math.round(300 + 100 * t) },
    { name: 'South Africa', value: Math.round(250 + 150 * t) },
    { name: 'Mexico', value: Math.round(350 + 100 * t) },
    { name: 'Saudi Arabia', value: Math.round(200 + 300 * Math.pow(t, 1.4)) },
    { name: 'South Korea', value: Math.round(300 + 350 * Math.pow(t, 1.2)) },
    { name: 'Italy', value: Math.round(450 - 50 * t) },
    { name: 'Iran', value: Math.round(250 + 400 * Math.pow(t, 1.3)) },
  ]
})

// 发电量数据 - 按能源类型和国家 (TWh)
const energyTypes = ['煤炭', '天然气', '太阳能', '风能', '核能', '水力发电', '其他']

const generationDataByYear = {}
years.forEach((year, idx) => {
  const t = idx / (years.length - 1)
  
  generationDataByYear[year] = {
    countries: countries.slice(0, 8), // 取前8个国家用于赛跑图
    data: countries.slice(0, 8).map((country, cIdx) => {
      let baseCoal, baseGas, baseSolar, baseWind, baseNuclear, baseHydro, baseOther
      
      // 根据不同国家设置不同的基数
      switch(cIdx) {
        case 0: // China
          baseCoal = 3000 + 4000 * t; baseGas = 50 + 300 * t; baseSolar = 0 + 300 * Math.pow(t, 2);
          baseWind = 0 + 400 * Math.pow(t, 2); baseNuclear = 20 + 80 * t; baseHydro = 500 + 400 * t;
          baseOther = 100 + 150 * t; break
        case 1: // United States
          baseCoal = 2000 - 800 * t; baseGas = 800 + 600 * t; baseSolar = 0 + 200 * Math.pow(t, 2);
          baseWind = 0 + 350 * Math.pow(t, 2); baseNuclear = 700 + 50 * t; baseHydro = 300 + 50 * t;
          baseOther = 150 + 100 * t; break
        case 2: // India
          baseCoal = 500 + 1500 * Math.pow(t, 1.3); baseGas = 30 + 200 * t; baseSolar = 0 + 150 * Math.pow(t, 2.5);
          baseWind = 0 + 150 * Math.pow(t, 2); baseNuclear = 10 + 30 * t; baseHydro = 150 + 100 * t;
          baseOther = 50 + 100 * t; break
        case 3: // Russia
          baseCoal = 300 + 100 * t; baseGas = 600 + 200 * t; baseSolar = 0 + 20 * Math.pow(t, 2);
          baseWind = 0 + 10 * Math.pow(t, 2); baseNuclear = 150 + 50 * t; baseHydro = 200 + 50 * t;
          baseOther = 50 + 30 * t; break
        case 4: // Japan
          baseCoal = 250 + 50 * t; baseGas = 200 + 150 * t; baseSolar = 0 + 100 * Math.pow(t, 2);
          baseWind = 0 + 30 * Math.pow(t, 2); baseNuclear = 250 - 150 * t + 50 * Math.sin(t * Math.PI);
          baseHydro = 80 + 20 * t; baseOther = 50 + 40 * t; break
        case 5: // Germany
          baseCoal = 400 - 150 * t; baseGas = 100 + 100 * t; baseSolar = 0 + 80 * Math.pow(t, 2);
          baseWind = 0 + 150 * Math.pow(t, 2); baseNuclear = 150 - 120 * t; baseHydro = 30 + 10 * t;
          baseOther = 40 + 30 * t; break
        case 6: // Brazil
          baseCoal = 30 + 20 * t; baseGas = 20 + 80 * t; baseSolar = 0 + 30 * Math.pow(t, 2);
          baseWind = 0 + 60 * Math.pow(t, 2); baseNuclear = 15 + 10 * t; baseHydro = 350 + 150 * t;
          baseOther = 30 + 40 * t; break
        case 7: // Canada
          baseCoal = 100 - 50 * t; baseGas = 80 + 100 * t; baseSolar = 0 + 20 * Math.pow(t, 2);
          baseWind = 0 + 60 * Math.pow(t, 2); baseNuclear = 80 + 20 * t; baseHydro = 350 + 100 * t;
          baseOther = 40 + 30 * t; break
        default:
          baseCoal = 200; baseGas = 100; baseSolar = 10; baseWind = 10;
          baseNuclear = 50; baseHydro = 100; baseOther = 50
      }
      
      return {
        country,
        '煤炭': Math.round(baseCoal),
        '天然气': Math.round(baseGas),
        '太阳能': Math.round(baseSolar),
        '风能': Math.round(baseWind),
        '核能': Math.round(baseNuclear),
        '水力发电': Math.round(baseHydro),
        '其他': Math.round(baseOther)
      }
    })
  }
})

// 排放趋势数据 - 按区域 (Mt CO2)
const emissionTrends = {
  '全球': generateGrowthCurve(22000, 37000, 'logistic'),
  '中国': generateGrowthCurve(2420, 11470, 'exponential'),
  '美国': generateGrowthCurve(5130, 4900, 'linear'),
  '欧盟': generateGrowthCurve(4150, 2800, 'linear'),
  '印度': generateGrowthCurve(590, 2700, 'exponential'),
}

// 导出数据接口
export default {
  getMapData(year) {
    return mapDataByYear[year] || mapDataByYear[2022]
  },
  
  getRaceChartYAxis() {
    return countries.slice(0, 8)
  },
  
  getRaceChartSeries(year) {
    const yearData = generationDataByYear[year] || generationDataByYear[2022]
    
    return energyTypes.map(energyType => ({
      name: energyType,
      type: 'bar',
      stack: 'total',
      emphasis: {
        focus: 'series'
      },
      data: yearData.data.map(d => d[energyType])
    }))
  },
  
  getEmissionsChartXAxis() {
    return years
  },
  
  getEmissionsChartSeries(withAnimation = false) {
    const series = Object.entries(emissionTrends).map(([name, data]) => ({
      name,
      type: 'line',
      stack: 'Total',
      areaStyle: {},
      emphasis: {
        focus: 'series'
      },
      data: withAnimation ? [] : data,
      animationDuration: withAnimation ? 2000 : 0,
      animationEasing: 'cubicOut'
    }))
    
    if (withAnimation) {
      // 返回完整数据用于动画
      return series.map((s, idx) => ({
        ...s,
        data: Object.values(emissionTrends)[idx]
      }))
    }
    
    return series
  }
}
