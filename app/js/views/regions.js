// Regional comparison view for ChinaStat Atlas (中数观象).
// Allows metric switching, regional filtering (East/Central/West/Northeast),
// interactive ranking bar chart, side-by-side province comparison, and table export.

import { renderHorizontalBarChart } from '../charts.js';

const METRICS = [
  { key: 'gdp', label: 'GDP 总量', unit: '亿元', format: (v) => `${v.toLocaleString('zh-CN')} 亿元` },
  { key: 'growth', label: 'GDP 实际增速', unit: '%', format: (v) => `${v.toFixed(1)}%` },
  { key: 'income', label: '人均可支配收入', unit: '元', format: (v) => `${v.toLocaleString('zh-CN')} 元` },
  { key: 'population', label: '年末常住人口', unit: '万人', format: (v) => `${v.toLocaleString('zh-CN')} 万人` },
  { key: 'gdpPerCapita', label: '人均 GDP (推算)', unit: '元', format: (v) => `${v.toLocaleString('zh-CN')} 元` },
];

const REGION_GROUPS = ['全部地区', '东部', '中部', '西部', '东北'];

export function renderRegionsView(container, regionsData, renderDataTable) {
  const enriched = regionsData.provinces.map((p) => ({
    ...p,
    gdpPerCapita: Math.round((p.gdp / p.population) * 10000),
  }));

  const state = {
    metricKey: 'gdp',
    regionGroup: '全部地区',
    selectedIds: new Set(['guangdong', 'jiangsu', 'shanghai']),
  };

  container.innerHTML = `
    <nav class="breadcrumb" aria-label="页面路径">
      <a href="#/">首页总览</a>
      <span aria-hidden="true">/</span>
      <span>省级区域统计对比</span>
    </nav>

    <section class="hero-banner" aria-labelledby="regions-heading">
      <div>
        <div class="hero-eyebrow">REGIONAL BENCHMARKING · 省级区域横向观测</div>
        <h1 id="regions-heading" class="hero-title">全国 14 个主要省市核心经济与民生统计对比（2024 年）</h1>
        <p class="hero-desc">覆盖东、中、西及东北四大板块 14 个重点省市，支持指标切换、板块筛选、点击柱条实时增删横向对比卡片与全表排序导出。</p>
      </div>
      <div class="hero-meta">
        <span>数据来源：各省市统计局 2024 年统计公报</span>
        <span>人均 GDP 推算值 = 地区生产总值 / 年末常住人口</span>
      </div>
    </section>

    <section class="regions-workbench" aria-label="省级排名与多省对比工作台">
      <article class="panel" aria-labelledby="rank-chart-title">
        <div class="panel-header">
          <div>
            <h2 id="rank-chart-title" class="panel-title">省级指标排名分布（点击柱条增删对比）</h2>
            <p id="rank-chart-subtitle" class="panel-subtitle">橙色柱条为右侧已选省市，支持按四大板块筛选</p>
          </div>
          <div class="control-bar" id="region-group-filters" role="group" aria-label="按地理板块筛选">
            ${REGION_GROUPS.map(
              (grp, idx) =>
                `<button type="button" class="chip-btn${idx === 0 ? ' active' : ''}" data-group="${grp}" aria-pressed="${idx === 0 ? 'true' : 'false'}" style="min-height:32px;padding:4px 10px">${grp}</button>`
            ).join('')}
          </div>
        </div>

        <div class="control-bar" style="margin-bottom:10px">
          <div class="tab-group" id="region-metric-tabs" role="group" aria-label="切换排名指标">
            ${METRICS.map(
              (m, idx) =>
                `<button type="button" class="tab-btn${idx === 0 ? ' active' : ''}" data-metric="${m.key}" aria-pressed="${idx === 0 ? 'true' : 'false'}" style="min-height:32px;padding:4px 10px">${m.label}</button>`
            ).join('')}
          </div>
        </div>

        <div id="regions-bar-chart"></div>
        <div class="chart-caption">
          <span>数据来源：各省市统计局《2024 年统计公报》</span>
          <span id="regions-selected-hint">已选对比：广东、江苏、上海</span>
        </div>
      </article>

      <aside class="panel" aria-labelledby="compare-heading">
        <div class="panel-header">
          <div>
            <h2 id="compare-heading" class="panel-title">多省横向对比工作台</h2>
            <p class="panel-subtitle">同屏比对 3 个省市核心经济与民生指标</p>
          </div>
          <button type="button" class="action-btn" id="reset-compare-btn" style="min-height:32px;padding:4px 10px">重置默认</button>
        </div>
        <div class="compare-stack" id="compare-cards-host"></div>
      </aside>
    </section>

    <section class="panel" aria-labelledby="regions-table-heading">
      <div class="panel-header">
        <div>
          <h2 id="regions-table-heading" class="panel-title">14 省市 2024 年核心统计明细表</h2>
          <p class="panel-subtitle">支持按板块筛选、按任意数值列排序、加入对比及导出 CSV</p>
        </div>
      </div>
      <div id="regions-table-host"></div>
    </section>`;

  const chartHost = container.querySelector('#regions-bar-chart');
  const compareHost = container.querySelector('#compare-cards-host');
  const selectedHintEl = container.querySelector('#regions-selected-hint');
  const metricTabsEl = container.querySelector('#region-metric-tabs');
  const groupFiltersEl = container.querySelector('#region-group-filters');
  const tableHost = container.querySelector('#regions-table-host');
  let tableHandle = null;

  function toggleProvince(id) {
    if (state.selectedIds.has(id)) {
      if (state.selectedIds.size > 1) {
        state.selectedIds.delete(id);
      }
    } else {
      if (state.selectedIds.size >= 3) {
        const first = state.selectedIds.values().next().value;
        state.selectedIds.delete(first);
      }
      state.selectedIds.add(id);
    }
    syncAll();
  }

  function renderCompareCards() {
    const chosen = enriched.filter((p) => state.selectedIds.has(p.id));
    selectedHintEl.textContent = `已选对比（${chosen.length}/3）：${chosen.map((c) => c.name).join('、')}`;

    compareHost.innerHTML = chosen
      .map(
        (p) => `
        <article class="compare-card">
          <div class="compare-card-head">
            <div>
              <span class="compare-card-name">${p.name}</span>
              <span class="tag-pill" style="margin-left:6px">${p.region}</span>
            </div>
            <button type="button" class="chip-btn" data-remove-id="${p.id}" aria-label="从对比移出${p.name}" style="min-height:30px;padding:2px 10px;font-size:0.74rem">移出</button>
          </div>
          <div class="compare-metrics">
            <div class="compare-metric-row"><span>2024 年 GDP 总量</span><strong class="num">${p.gdp.toLocaleString('zh-CN')} 亿元</strong></div>
            <div class="compare-metric-row"><span>GDP 实际增速</span><strong class="num">${p.growth.toFixed(1)}%</strong></div>
            <div class="compare-metric-row"><span>居民人均可支配收入</span><strong class="num">${p.income.toLocaleString('zh-CN')} 元</strong></div>
            <div class="compare-metric-row"><span>年末常住人口</span><strong class="num">${p.population.toLocaleString('zh-CN')} 万人</strong></div>
            <div class="compare-metric-row"><span>人均 GDP (推算)</span><strong class="num">${p.gdpPerCapita.toLocaleString('zh-CN')} 元</strong></div>
            <div class="compare-metric-row"><span>统计来源</span><span class="source-note">${p.source}</span></div>
          </div>
        </article>`
      )
      .join('');

    for (const btn of compareHost.querySelectorAll('button[data-remove-id]')) {
      btn.addEventListener('click', () => toggleProvince(btn.dataset.removeId));
    }
  }

  function renderRankingChart() {
    const metric = METRICS.find((m) => m.key === state.metricKey) || METRICS[0];
    const filtered = enriched
      .filter((p) => state.regionGroup === '全部地区' || p.region === state.regionGroup)
      .sort((a, b) => b[metric.key] - a[metric.key]);

    renderHorizontalBarChart(chartHost, {
      title: `2024 年各省市${metric.label}排名`,
      unit: metric.unit,
      selectedIds: state.selectedIds,
      onBarClick: toggleProvince,
      items: filtered.map((p) => ({
        id: p.id,
        label: p.name,
        group: p.region,
        value: p[metric.key],
        formatted: metric.format(p[metric.key]),
        color: '#1b3a63',
      })),
    });
  }

  function syncAll() {
    renderRankingChart();
    renderCompareCards();
    if (tableHandle) tableHandle.refresh();
  }

  metricTabsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-metric]');
    if (!btn) return;
    state.metricKey = btn.dataset.metric;
    for (const b of metricTabsEl.querySelectorAll('button[data-metric]')) {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }
    renderRankingChart();
  });

  groupFiltersEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-group]');
    if (!btn) return;
    state.regionGroup = btn.dataset.group;
    for (const b of groupFiltersEl.querySelectorAll('button[data-group]')) {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }
    renderRankingChart();
  });

  container.querySelector('#reset-compare-btn').addEventListener('click', () => {
    state.selectedIds = new Set(['guangdong', 'jiangsu', 'shanghai']);
    syncAll();
  });

  tableHandle = renderDataTable(tableHost, {
    columns: [
      {
        key: 'name',
        label: '省市',
        sortable: true,
        render: (r) => `<span class="cell-primary">${r.name}</span>`,
      },
      {
        key: 'region',
        label: '板块',
        sortable: true,
        render: (r) => `<span class="tag-pill">${r.region}</span>`,
      },
      {
        key: 'gdp',
        label: '2024 GDP (亿元)',
        numeric: true,
        sortable: true,
        render: (r) => `<strong class="num">${r.gdp.toLocaleString('zh-CN')}</strong>`,
      },
      {
        key: 'growth',
        label: '实际增速 (%)',
        numeric: true,
        sortable: true,
        render: (r) => `<span class="num">${r.growth.toFixed(1)}%</span>`,
      },
      {
        key: 'population',
        label: '常住人口 (万人)',
        numeric: true,
        sortable: true,
        render: (r) => `<span class="num">${r.population.toLocaleString('zh-CN')}</span>`,
      },
      {
        key: 'gdpPerCapita',
        label: '人均 GDP 推算 (元)',
        numeric: true,
        sortable: true,
        render: (r) => `<span class="num">${r.gdpPerCapita.toLocaleString('zh-CN')}</span>`,
      },
      {
        key: 'income',
        label: '人均可支配收入 (元)',
        numeric: true,
        sortable: true,
        render: (r) => `<span class="num">${r.income.toLocaleString('zh-CN')}</span>`,
      },
      {
        key: 'source',
        label: '来源与年份',
        render: (r) => `<span class="source-note">${r.source}</span>`,
      },
      {
        key: 'id',
        label: '对比操作',
        render: (r) => {
          const picked = state.selectedIds.has(r.id);
          return `<button type="button" class="chip-btn${picked ? ' active' : ''}" data-row-action="toggle-compare" data-row-id="${r.id}" style="min-height:30px;padding:2px 10px;font-size:0.74rem">${picked ? '已选对比' : '加入对比'}</button>`;
        },
      },
    ],
    rows: enriched,
    defaultSortKey: 'gdp',
    defaultSortDir: 'desc',
    searchPlaceholder: '搜索省市名称（如 广东、浙江、湖北、陕西）…',
    filterKey: 'region',
    filterLabel: '全部四大板块',
    filterOptions: ['东部', '中部', '西部', '东北'].map((r) => ({ value: r, label: r })),
    exportFilename: 'chinastat-provinces-2024.csv',
    sourceSummary: '数据来源：各省市统计局《2024 年国民经济和社会发展统计公报》',
    rowClass: (r) => (state.selectedIds.has(r.id) ? 'is-selected' : ''),
    onRowAction: (action, rowId) => {
      if (action === 'toggle-compare') toggleProvince(rowId);
    },
  });

  syncAll();
}
