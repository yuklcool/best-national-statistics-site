// Homepage overview renderer for ChinaStat Atlas (中数观象).
// Shows headline KPI cards with sparklines, interactive macro spotlight chart,
// 9-section directory, and lazy-loaded searchable national indicator table.

import { HEADLINE_KPIS, TOPICS, SPOTLIGHT_CHARTS, INDICATOR_CATALOG } from '../overview-data.js';
import { renderSparklineSvg, renderComboChart, renderLineChart } from '../charts.js';

const SPARK_COLORS = {
  navy: '#1b3a63',
  teal: '#0f766e',
  amber: '#b45309',
};

function deltaClass(trend) {
  if (trend === 'up') return 'delta-up';
  if (trend === 'down') return 'delta-down';
  return 'delta-flat';
}

export function renderHomeView(container) {
  const kpiCardsHtml = HEADLINE_KPIS.map(
    (kpi) => `
    <a class="kpi-card tone-${kpi.tone}" href="#/indicator/${kpi.id}">
      <div class="kpi-head">
        <span class="kpi-label">${kpi.label}</span>
        <span class="delta-badge ${deltaClass(kpi.trend)}">${kpi.delta}</span>
      </div>
      <div class="kpi-body">
        <div class="kpi-value-wrap">
          <span class="kpi-value num">${kpi.value}</span>
          <span class="kpi-unit">${kpi.unit}</span>
        </div>
        ${renderSparklineSvg(kpi.series, SPARK_COLORS[kpi.tone] || '#1b3a63')}
      </div>
      <div class="kpi-foot">
        <span>${kpi.source}</span>
        <span class="kpi-detail-cue">历史序列 →</span>
      </div>
    </a>`
  ).join('');

  const spotlightKeys = Object.keys(SPOTLIGHT_CHARTS);
  const spotlightTabsHtml = spotlightKeys
    .map(
      (key, idx) =>
        `<button type="button" class="tab-btn${idx === 0 ? ' active' : ''}" data-spotlight="${key}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${SPOTLIGHT_CHARTS[key].tabLabel}</button>`
    )
    .join('');

  const topicCardsHtml = TOPICS.map(
    (topic) => `
    <a class="topic-card" href="#/topic/${topic.slug}">
      <div class="topic-card-top">
        <span class="topic-card-name">${topic.name}</span>
        <span class="tag-pill">${topic.delta}</span>
      </div>
      <div class="topic-card-stat num">${topic.leadStat}</div>
      <div class="topic-card-meta">${topic.leadLabel} · ${topic.source}</div>
    </a>`
  ).join('');

  container.innerHTML = `
    <section class="hero-banner" aria-labelledby="home-title">
      <div>
        <div class="hero-eyebrow">NATIONAL STATISTICS OBSERVATORY · 中国国民统计观测</div>
        <h1 id="home-title" class="hero-title">中国国民经济与社会发展核心统计总览</h1>
        <p class="hero-desc">汇集 2019–2024 年国家统计局及各部委公开统计公报核心指标，支持趋势交互、专题钻取与 14 省市对比。</p>
      </div>
      <div class="hero-meta">
        <span>统计覆盖：8 大国民专题 + 14 个主要省市</span>
        <span>口径说明：每项数值均标注发布机构与年份</span>
      </div>
    </section>

    <section aria-label="核心国民统计指标">
      <div class="kpi-grid">${kpiCardsHtml}</div>
    </section>

    <section class="split-grid" aria-label="趋势焦点与专题目录">
      <article class="panel spotlight-panel">
        <div class="panel-header spotlight-header">
          <div>
            <h2 id="spotlight-title" class="panel-title">${SPOTLIGHT_CHARTS.gdp.title}</h2>
            <p id="spotlight-subtitle" class="panel-subtitle">${SPOTLIGHT_CHARTS.gdp.subtitle}</p>
          </div>
          <div class="tab-group spotlight-tabs" id="spotlight-tabs" role="group" aria-label="切换核心趋势图">
            ${spotlightTabsHtml}
          </div>
        </div>
        <div id="spotlight-chart"></div>
        <div class="chart-caption">
          <span id="spotlight-source">${SPOTLIGHT_CHARTS.gdp.source}</span>
          <span>悬停或键盘聚焦图形节点可查看年度详值</span>
        </div>
      </article>

      <aside class="panel" aria-labelledby="directory-title">
        <div class="panel-header">
          <div>
            <h2 id="directory-title" class="panel-title">统计专题与地区入口</h2>
            <p class="panel-subtitle">点击进入独立栏目页查看分项图表与数据表</p>
          </div>
          <a class="action-btn primary" href="#/regions">省级对比 →</a>
        </div>
        <div class="topic-list">${topicCardsHtml}</div>
      </aside>
    </section>

    <section class="panel" aria-labelledby="catalog-title">
      <div class="panel-header">
        <div>
          <h2 id="catalog-title" class="panel-title">国民统计年鉴速查表（2022–2024）</h2>
          <p class="panel-subtitle">支持按专题筛选、关键字搜索、列排序与 CSV 导出，点击指标名称直达 2019–2024 完整序列</p>
        </div>
      </div>
      <div id="home-catalog-table"></div>
    </section>`;

  const chartHost = container.querySelector('#spotlight-chart');
  const titleEl = container.querySelector('#spotlight-title');
  const subtitleEl = container.querySelector('#spotlight-subtitle');
  const sourceEl = container.querySelector('#spotlight-source');
  const tabsWrap = container.querySelector('#spotlight-tabs');

  function drawSpotlight(key) {
    const spec = SPOTLIGHT_CHARTS[key];
    if (!spec) return;
    titleEl.textContent = spec.title;
    subtitleEl.textContent = spec.subtitle;
    sourceEl.textContent = spec.source;
    const sizedSpec = { ...spec, width: 700, height: 162 };
    if (spec.type === 'combo') {
      renderComboChart(chartHost, sizedSpec);
    } else {
      renderLineChart(chartHost, sizedSpec);
    }
  }

  tabsWrap.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-spotlight]');
    if (!btn) return;
    for (const item of tabsWrap.querySelectorAll('button[data-spotlight]')) {
      const active = item === btn;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    }
    drawSpotlight(btn.dataset.spotlight);
  });

  drawSpotlight('gdp');

  const tableHost = container.querySelector('#home-catalog-table');
  import('../table.js').then(({ renderDataTable }) => {
    if (!document.body.contains(tableHost)) return;
    renderDataTable(tableHost, {
      columns: [
        {
          key: 'name',
          label: '统计指标',
          sortable: true,
          render: (row) => `<a class="cell-primary" href="#/indicator/${row.id}">${row.name}</a>`,
        },
        {
          key: 'topicLabel',
          label: '所属专题',
          sortable: true,
          render: (row) => `<a class="tag-pill" href="#/topic/${row.topic}">${row.topicLabel}</a>`,
        },
        { key: 'v2022', label: '2022 年', numeric: true },
        { key: 'v2023', label: '2023 年', numeric: true },
        {
          key: 'v2024',
          label: '2024 年',
          numeric: true,
          sortable: true,
          sortValue: (row) => row.numeric2024,
          render: (row) => `<strong class="num">${row.v2024}</strong>`,
        },
        { key: 'unit', label: '单位' },
        { key: 'yoy', label: '2024 同比变化', numeric: true },
        {
          key: 'source',
          label: '数据来源与年份',
          render: (row) => `<span class="source-note">${row.source}</span>`,
        },
      ],
      rows: INDICATOR_CATALOG,
      searchPlaceholder: '搜索指标名称（如 GDP、人口、能源、CPI）…',
      filterKey: 'topic',
      filterLabel: '全部 8 个专题',
      filterOptions: TOPICS.map((t) => ({ value: t.slug, label: t.name })),
      exportFilename: 'chinastat-national-summary-2024.csv',
      sourceSummary: '数据口径：国家统计局、海关总署、财政部 2022–2024 年公开统计公报',
    });
  });
}
