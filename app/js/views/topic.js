// Topic detail page renderer for ChinaStat Atlas (中数观象).
// Renders topic KPI strip, interactive chart switcher with year-range filtering,
// analytical insights, methodology notes, and sortable/searchable series table.

import { renderComboChart, renderLineChart, renderBarChart } from '../charts.js';

function sliceChartByRange(chartSpec, rangeKey) {
  if (!chartSpec.timeSeries || rangeKey === 'all') return chartSpec;
  const count = rangeKey === '4y' ? 4 : 3;
  const total = chartSpec.categories.length;
  const start = Math.max(0, total - count);

  const sliced = {
    ...chartSpec,
    categories: chartSpec.categories.slice(start),
  };
  if (chartSpec.barSeries) {
    sliced.barSeries = { ...chartSpec.barSeries, values: chartSpec.barSeries.values.slice(start) };
  }
  if (chartSpec.lineSeries) {
    sliced.lineSeries = { ...chartSpec.lineSeries, values: chartSpec.lineSeries.values.slice(start) };
  }
  if (chartSpec.series) {
    sliced.series = chartSpec.series.map((s) => ({ ...s, values: s.values.slice(start) }));
  }
  return sliced;
}

export function renderTopicView(container, topicData, renderDataTable) {
  const tilesHtml = topicData.highlights
    .map(
      (item) => `
      <div class="stat-tile">
        <div class="stat-tile-label">${item.label}</div>
        <div class="stat-tile-val num">${item.value} <span class="kpi-unit">${item.unit}</span></div>
        <div class="stat-tile-sub">${item.detail} · ${item.source}</div>
      </div>`
    )
    .join('');

  const chartTabsHtml = topicData.charts
    .map(
      (ch, idx) =>
        `<button type="button" class="tab-btn${idx === 0 ? ' active' : ''}" data-chart-id="${ch.id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${ch.tabLabel}</button>`
    )
    .join('');

  const insightsHtml = topicData.insights.map((line) => `<li>${line}</li>`).join('');
  const notesHtml = topicData.methodologyNotes.map((line) => `<li>${line}</li>`).join('');

  container.innerHTML = `
    <nav class="breadcrumb" aria-label="页面路径">
      <a href="#/">首页总览</a>
      <span aria-hidden="true">/</span>
      <span>${topicData.title}</span>
    </nav>

    <section class="hero-banner" aria-labelledby="topic-heading">
      <div>
        <div class="hero-eyebrow">${topicData.eyebrow}</div>
        <h1 id="topic-heading" class="hero-title">${topicData.title}</h1>
        <p class="hero-desc">${topicData.summary}</p>
      </div>
      <div class="hero-meta">
        <span>${topicData.sourceBanner}</span>
        <span>包含 ${topicData.indicators.length} 项核心时间序列</span>
      </div>
    </section>

    <section class="summary-strip" aria-label="专题核心数值">${tilesHtml}</section>

    <section class="panel panel-spaced" aria-labelledby="topic-chart-title">
      <div class="panel-header">
        <div>
          <h2 id="topic-chart-title" class="panel-title">${topicData.charts[0].title}</h2>
          <p id="topic-chart-subtitle" class="panel-subtitle">${topicData.charts[0].subtitle}</p>
        </div>
        <div class="control-bar">
          <div class="tab-group" id="topic-chart-tabs" role="group" aria-label="切换图表视图">
            ${chartTabsHtml}
          </div>
          <div class="control-bar" id="topic-range-controls" role="group" aria-label="时间跨度筛选">
            <button type="button" class="chip-btn active" data-range="all" aria-pressed="true">2019–2024</button>
            <button type="button" class="chip-btn" data-range="4y" aria-pressed="false">近四年</button>
            <button type="button" class="chip-btn" data-range="3y" aria-pressed="false">近三年</button>
          </div>
        </div>
      </div>
      <div id="topic-chart-host"></div>
      <div class="chart-caption">
        <span id="topic-chart-source">${topicData.charts[0].source}</span>
        <span>支持鼠标悬停与 Tab 键聚焦读取精确数值</span>
      </div>
    </section>

    <section class="insights-grid" aria-label="核心解读与口径说明">
      <div class="insight-box">
        <h3>关键统计研判</h3>
        <ul class="insight-list">${insightsHtml}</ul>
      </div>
      <div class="insight-box">
        <h3>统计口径与指标说明</h3>
        <ul class="insight-list">${notesHtml}</ul>
      </div>
    </section>

    <section class="panel" aria-labelledby="topic-table-title">
      <div class="panel-header">
        <div>
          <h2 id="topic-table-title" class="panel-title">${topicData.title}年度序列数据表（2019–2024）</h2>
          <p class="panel-subtitle">点击任意指标名称可进入单指标深度视图（含同比折线、引用格式与数据下载）</p>
        </div>
      </div>
      <div id="topic-table-host"></div>
    </section>`;

  const state = {
    chartId: topicData.charts[0].id,
    range: 'all',
  };

  const chartHost = container.querySelector('#topic-chart-host');
  const chartTitleEl = container.querySelector('#topic-chart-title');
  const chartSubEl = container.querySelector('#topic-chart-subtitle');
  const chartSrcEl = container.querySelector('#topic-chart-source');
  const chartTabsEl = container.querySelector('#topic-chart-tabs');
  const rangeControlsEl = container.querySelector('#topic-range-controls');

  function redrawChart() {
    const baseSpec = topicData.charts.find((c) => c.id === state.chartId) || topicData.charts[0];
    const spec = { ...sliceChartByRange(baseSpec, state.range), width: 960, height: 258 };

    chartTitleEl.textContent = spec.title;
    chartSubEl.textContent = spec.subtitle;
    chartSrcEl.textContent = spec.source;
    rangeControlsEl.style.display = baseSpec.timeSeries ? 'flex' : 'none';

    if (spec.type === 'combo') {
      renderComboChart(chartHost, spec);
    } else if (spec.type === 'line') {
      renderLineChart(chartHost, spec);
    } else {
      renderBarChart(chartHost, spec);
    }
  }

  chartTabsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-chart-id]');
    if (!btn) return;
    state.chartId = btn.dataset.chartId;
    for (const item of chartTabsEl.querySelectorAll('button[data-chart-id]')) {
      const active = item === btn;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    }
    redrawChart();
  });

  rangeControlsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-range]');
    if (!btn) return;
    state.range = btn.dataset.range;
    for (const item of rangeControlsEl.querySelectorAll('button[data-range]')) {
      const active = item === btn;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    }
    redrawChart();
  });

  redrawChart();

  const tableRows = topicData.indicators.map((ind) => {
    const row = {
      id: ind.id,
      name: ind.name,
      unit: ind.unit,
      yoyText: ind.yoyText,
      source: ind.source,
      latestNumeric: ind.values[ind.values.length - 1],
    };
    ind.years.forEach((yr, idx) => {
      row[`y${yr}`] = ind.values[idx];
    });
    return row;
  });

  renderDataTable(container.querySelector('#topic-table-host'), {
    columns: [
      {
        key: 'name',
        label: '统计指标',
        sortable: true,
        render: (r) => `<a class="cell-primary" href="#/indicator/${r.id}">${r.name}</a>`,
      },
      { key: 'unit', label: '单位' },
      { key: 'y2019', label: '2019', numeric: true, sortable: true },
      { key: 'y2020', label: '2020', numeric: true, sortable: true },
      { key: 'y2021', label: '2021', numeric: true, sortable: true },
      { key: 'y2022', label: '2022', numeric: true, sortable: true },
      { key: 'y2023', label: '2023', numeric: true, sortable: true },
      {
        key: 'y2024',
        label: '2024',
        numeric: true,
        sortable: true,
        render: (r) => `<strong class="num">${r.y2024.toLocaleString('zh-CN')}</strong>`,
      },
      { key: 'yoyText', label: '2024 变化', numeric: true },
      {
        key: 'source',
        label: '来源与年份',
        render: (r) => `<span class="source-note">${r.source}</span>`,
      },
    ],
    rows: tableRows,
    searchPlaceholder: `搜索${topicData.title}指标…`,
    exportFilename: `chinastat-${topicData.slug}-2019-2024.csv`,
    sourceSummary: topicData.sourceBanner,
  });
}
