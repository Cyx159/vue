import countries from "i18n-iso-countries";
import zhLocale from "i18n-iso-countries/langs/zh.json";

countries.registerLocale(zhLocale);

const manualMap = {
  World: "全球",
  China: "中国",
  "United States": "美国",
  India: "印度",
  Russia: "俄罗斯",
  Japan: "日本",
  Germany: "德国",
  Brazil: "巴西",
  Canada: "加拿大",
  "United Kingdom": "英国",
  France: "法国",
  Indonesia: "印度尼西亚",
  Australia: "澳大利亚",
  "South Africa": "南非",
  Mexico: "墨西哥",
  "Saudi Arabia": "沙特阿拉伯",
  "South Korea": "韩国",
  Italy: "意大利",
  Iran: "伊朗",
  "European Union": "欧盟",
  "European Union (27)": "欧盟",
  "European Union (28)": "欧盟",
  Africa: "非洲",
  Asia: "亚洲",
  "Asia (excl. China and India)": "亚洲（不含中国和印度）",
  Europe: "欧洲",
  "Europe (excl. EU-27)": "欧洲（不含欧盟27国）",
  "Europe (excl. EU-28)": "欧洲（不含欧盟28国）",
  "High-income countries": "高收入国家",
  "Low-income countries": "低收入国家",
  "Lower-middle-income countries": "中低收入国家",
  "Upper-middle-income countries": "中高收入国家",
  "North America": "北美洲",
  "North America (excl. USA)": "北美洲（不含美国）",
  Oceania: "大洋洲",
  "South America": "南美洲",
  "W. Sahara": "西撒哈拉",
  Aland: "奥兰群岛",
  "Fr. S. Antarctic Lands": "法属南部和南极领地",
  "Antigua and Barb.": "安提瓜和巴布达",
  "Bosnia and Herz.": "波黑",
  Brunei: "文莱",
  "Central African Rep.": "中非共和国",
  "Dem. Rep. Congo": "刚果（金）",
  "Cayman Is.": "开曼群岛",
  "N. Cyprus": "北塞浦路斯",
  "Czech Rep.": "捷克",
  "Dominican Rep.": "多米尼加共和国",
  "Falkland Is.": "福克兰群岛",
  "Faeroe Is.": "法罗群岛",
  Micronesia: "密克罗尼西亚",
  "Eq. Guinea": "赤道几内亚",
  "Heard I. and McDonald Is.": "赫德岛和麦克唐纳群岛",
  "Br. Indian Ocean Ter.": "英属印度洋领地",
  "Siachen Glacier": "锡亚琴冰川",
  Korea: "韩国",
  "Lao PDR": "老挝",
  Moldova: "摩尔多瓦",
  Macedonia: "北马其顿",
  "N. Mariana Is.": "北马里亚纳群岛",
  "Dem. Rep. Korea": "朝鲜",
  "Fr. Polynesia": "法属波利尼西亚",
  "S. Sudan": "南苏丹",
  "S. Geo. and S. Sandw. Is.": "南乔治亚和南桑威奇群岛",
  "Solomon Is.": "所罗门群岛",
  "St. Pierre and Miquelon": "圣皮埃尔和密克隆",
  "São Tomé and Principe": "圣多美和普林西比",
  Swaziland: "斯威士兰",
  Syria: "叙利亚",
  "Turks and Caicos Is.": "特克斯和凯科斯群岛",
  "St. Vin. and Gren.": "圣文森特和格林纳丁斯",
  "U.S. Virgin Is.": "美属维尔京群岛",
};

export function toZhCountryName(englishName, isoCode) {
  if (!englishName) return "";

  if (manualMap[englishName]) {
    return manualMap[englishName];
  }

  if (isoCode) {
    const alpha2 = countries.alpha3ToAlpha2(String(isoCode).toUpperCase());
    if (alpha2) {
      const name = countries.getName(alpha2, "zh");
      if (name) return name;
    }
  }

  const alpha2 = countries.getAlpha2Code(englishName, "en");
  if (alpha2) {
    const name = countries.getName(alpha2, "zh");
    if (name) return name;
  }

  return englishName;
}

export function buildMapNameMap(names = []) {
  const nameMap = {};
  names.forEach((name) => {
    nameMap[name] = toZhCountryName(name);
  });
  return nameMap;
}
