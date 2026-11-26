// Energy consumption and ecological environment dataset (2019–2024).
// Figures from NBS Annual Statistical Communiqués & Ministry of Ecology and Environment (MEE).

export const TOPIC_DATA = {
  slug: 'energy',
  title: '能源消费与生态转型',
  eyebrow: 'ENERGY TRANSITION & ENVIRONMENT · 绿色低碳进程',
  summary: '聚焦全国能源消费总量增长、煤炭消费比重回落、天然气与水核风光等清洁能源占比跃升以及城市空气质量改善。',
  sourceBanner: '国家统计局历年统计公报、生态环境部《2024 中国生态环境状况公报》',
  highlights: [
    { label: '2024 年能源消费总量', value: '59.6', unit: '亿吨标准煤', detail: '同比增长 4.3%', source: '国家统计局，2024 年' },
    { label: '清洁能源消费占比', value: '28.6', unit: '%', detail: '上升 2.2 个百分点', source: '国家统计局，2024 年' },
    { label: '煤炭消费占比', value: '53.2', unit: '%', detail: '下降 1.6 个百分点', source: '国家统计局，2024 年' },
    { label: '339 城 PM2.5 年均浓度', value: '29.3', unit: 'μg/m³', detail: '同比下降 2.7%', source: '生态环境部，2024 年' },
  ],
  charts: [
    {
      id: 'energy-combo',
      tabLabel: '总量与清洁能源占比',
      title: '能源消费总量与清洁能源消费比重（2019–2024）',
      subtitle: '左轴为能源消费总量（亿吨标准煤），右轴为清洁能源占比（%）',
      source: '数据来源：国家统计局历年国民经济和社会发展统计公报，2019–2024 年',
      type: 'combo',
      timeSeries: true,
      categories: ['2019', '2020', '2021', '2022', '2023', '2024'],
      barSeries: { name: '能源消费总量（亿吨标准煤）', unit: '亿吨标准煤', color: '#334155', values: [48.6, 49.8, 52.4, 54.1, 57.2, 59.6] },
      lineSeries: { name: '清洁能源占比（%）', unit: '%', color: '#0f766e', values: [23.4, 24.3, 25.5, 25.9, 26.4, 28.6] },
    },
    {
      id: 'energy-mix-2024',
      tabLabel: '2024 能源结构拆解',
      title: '2024 年一次能源消费构成占比（%）',
      subtitle: '煤炭占 53.2%，清洁能源（天然气、水电、核电、风电、太阳能）占 28.6%，石油及其他约占 18.2%',
      source: '数据来源：国家统计局《2024 年国民经济和社会发展统计公报》',
      type: 'bar',
      timeSeries: false,
      categories: ['煤炭消费占比', '清洁能源消费占比', '石油及其他能源占比'],
      unit: '%',
      series: [{ name: '2024 年占比（%）', color: '#0f766e', values: [53.2, 28.6, 18.2] }],
    },
  ],
  indicators: [
    {
      id: 'energy-total',
      name: '能源消费总量',
      unit: '亿吨标准煤',
      latestYear: 2024,
      yoyText: '+4.3%',
      source: '国家统计局，2024 年',
      methodology: '全国各行业与居民生活消费的各类一次能源按发电煤耗计算法折合为标准煤的总量。',
      years: ['2019', '2020', '2021', '2022', '2023', '2024'],
      values: [48.6, 49.8, 52.4, 54.1, 57.2, 59.6],
    },
    {
      id: 'energy-clean-share',
      name: '清洁能源消费占比',
      unit: '%',
      latestYear: 2024,
      yoyText: '+2.2 百分点',
      source: '国家统计局，2024 年',
      methodology: '天然气、水电、核电、风电、太阳能发电等清洁能源消费量占全国能源消费总量的比重。',
      years: ['2019', '2020', '2021', '2022', '2023', '2024'],
      values: [23.4, 24.3, 25.5, 25.9, 26.4, 28.6],
    },
  ],
  insights: [
    '能源结构加速向绿而行：清洁能源占能源消费总量的比重从 2019 年的 23.4% 跃升至 2024 年的 28.6%，累计提高 5.2 个百分点；同期煤炭消费占比降至 53.2%（国家统计局，2019–2024 年）。',
    '空气质量持续改善：2024 年全国 339 个地级及以上城市细颗粒物（PM2.5）年均浓度降至 29.3 微克/立方米，较 2023 年下降 2.7%（生态环境部，2024 年）。',
  ],
  methodologyNotes: [
    '标准煤（tce）按每千克低位发热量 29,307 千焦（7,000 千卡）统一折算。',
    '清洁能源口径包含天然气及水电、核电、风电、光伏等非化石一次电力。',
  ],
};
