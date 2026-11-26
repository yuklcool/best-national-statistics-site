// Price indices (CPI & PPI) dataset (2019–2024).
// Figures from National Bureau of Statistics of China (NBS) Annual Statistical Communiqués.

export const TOPIC_DATA = {
  slug: 'prices',
  title: '物价水平与通胀观测',
  eyebrow: 'CONSUMER & PRODUCER PRICES · 价格总水平监测',
  summary: '监测居民消费价格指数（CPI）与工业生产者出厂价格指数（PPI）的年度波动及其剪刀差演变，反映终端消费与上游工业价格走势。',
  sourceBanner: '国家统计局历年《国民经济和社会发展统计公报》（2019–2024 年）',
  highlights: [
    { label: '2024 年 CPI 同比', value: '+0.2', unit: '%', detail: '消费物价保持温和', source: '国家统计局，2024 年' },
    { label: '2024 年核心 CPI', value: '+0.5', unit: '%', detail: '扣除食品和能源', source: '国家统计局，2024 年' },
    { label: '2024 年 PPI 同比', value: '-2.2', unit: '%', detail: '降幅较上年收窄', source: '国家统计局，2024 年' },
    { label: 'CPI–PPI 剪刀差', value: '+2.4', unit: '百分点', detail: '下游相对稳定', source: '国家统计局，2024 年' },
  ],
  charts: [
    {
      id: 'cpi-ppi-bar',
      tabLabel: 'CPI 与 PPI 对比',
      title: '居民消费价格（CPI）与工业品出厂价格（PPI）年度涨跌幅（2019–2024）',
      subtitle: '单位：%，以 0% 为基准线直观展示通胀与工业价格周期波动',
      source: '数据来源：国家统计局历年国民经济和社会发展统计公报，2019–2024 年',
      type: 'bar',
      timeSeries: true,
      categories: ['2019', '2020', '2021', '2022', '2023', '2024'],
      unit: '%',
      series: [
        { name: 'CPI 同比涨跌幅（%）', color: '#1b3a63', values: [2.9, 2.5, 0.9, 2.0, 0.2, 0.2] },
        { name: 'PPI 同比涨跌幅（%）', color: '#b45309', values: [-0.3, -1.8, 8.1, 4.1, -3.0, -2.2] },
      ],
    },
    {
      id: 'cpi-ppi-line',
      tabLabel: '剪刀差趋势线',
      title: 'CPI 与 PPI 年度涨跌幅走势曲线（2019–2024）',
      subtitle: '单位：%，虚线为 0% 零轴参考线',
      source: '数据来源：国家统计局历年国民经济和社会发展统计公报，2019–2024 年',
      type: 'line',
      timeSeries: true,
      includeZero: true,
      categories: ['2019', '2020', '2021', '2022', '2023', '2024'],
      unit: '%',
      series: [
        { name: 'CPI 同比（%）', color: '#1b3a63', dash: '', values: [2.9, 2.5, 0.9, 2.0, 0.2, 0.2] },
        { name: 'PPI 同比（%）', color: '#b45309', dash: '6 3', values: [-0.3, -1.8, 8.1, 4.1, -3.0, -2.2] },
      ],
    },
  ],
  indicators: [
    {
      id: 'cpi-annual',
      name: '居民消费价格指数 (CPI) 同比',
      unit: '%',
      latestYear: 2024,
      yoyText: '与 2023 年持平',
      source: '国家统计局，2024 年',
      methodology: '度量城乡居民购买并用于日常生活消费的一篮子商品和服务项目价格水平随时间变动的相对数（2024 年扣除食品和能源的核心 CPI 上涨 0.5%）。',
      years: ['2019', '2020', '2021', '2022', '2023', '2024'],
      values: [2.9, 2.5, 0.9, 2.0, 0.2, 0.2],
      yoyValues: [2.9, 2.5, 0.9, 2.0, 0.2, 0.2],
    },
    {
      id: 'ppi-annual',
      name: '工业生产者出厂价格 (PPI) 同比',
      unit: '%',
      latestYear: 2024,
      yoyText: '降幅收窄 0.8 百分点',
      source: '国家统计局，2024 年',
      methodology: '反映工业企业产品第一次出售时出厂价格变化趋势和变动幅度的相对数；2024 年工业生产者购进价格同步下降 2.2%。',
      years: ['2019', '2020', '2021', '2022', '2023', '2024'],
      values: [-0.3, -1.8, 8.1, 4.1, -3.0, -2.2],
      yoyValues: [-0.3, -1.8, 8.1, 4.1, -3.0, -2.2],
    },
  ],
  insights: [
    '消费端物价运行温和：2024 年全国 CPI 上涨 0.2%，与 2023 年保持一致，扣除食品和能源的核心 CPI 上涨 0.5%，生活必需品供应充足（国家统计局，2024 年）。',
    '工业品价格周期性回调后降幅收窄：2021 年大宗商品涨价推动 PPI 上涨 8.1%，2023 年回落至 -3.0%，2024 年降幅收窄至 -2.2%（国家统计局，2019–2024 年）。',
  ],
  methodologyNotes: [
    'CPI 与 PPI 均为年度平均同比涨跌幅（上年同期 = 100 换算为涨跌百分比）。',
    '核心 CPI 剔除了受气候和国际地缘因素波动较大的食品与能源分项，更贴近基础需求变化。',
  ],
};
