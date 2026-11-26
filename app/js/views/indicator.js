// Single-indicator deep-dive view for ChinaStat Atlas (中数观象).
// Supports switching between line & bar charts, absolute value vs YoY change,
// copying standardized citations, exporting CSV, and navigating related metrics.

import { renderLineChart, renderBarChart } from '../charts.js';

function computeAnnualChanges(values) {
  return values.map((v, idx) => {
    if (idx === 0) return 0;
    const prev = values[idx - 1];
    if (!prev) return 0;
    return Number((((v - prev) / Math.abs(prev)) * 100).toFixed(2));
  });
}

export function renderIndicatorView(container, indicatorId, topicData, renderDataTable) {
  const indicator = topicData.indicators.find((item) => item.id === indicatorId) || topicData.indicators[0];
  const related = topicData.indicators.filter((item) => item.id !== indicator.id);
  const yoyDerived = indicator.yoyValues || computeAnnualChanges(indicator.values);

  const latestVal = indicator.values[indicator.values.length - 1];
  const firstVal = indicator.values[0];
  const maxVal = Math.max(...indicator.values);
  const minVal = Math.min(...indicator.values);
  const citationText = `${indicator.name}（2019–2024 年）：2024 年为 ${latestVal.toLocaleString('zh-CN')} ${indicator.unit}。来源：${indicator.source}；整理自中数观象（ChinaStat Atlas）。`;

  container.innerHTML = `
    <nav class="breadcrumb" aria-label="页面路径">
      <a href="#/">首页总览</a>
      <span aria-hidden="true">/</span>
      <a href="#/topic/${topicData.slug}">${topicData.title}</a>
      <span aria-hidden="true">/</span>
      <span>${indicator.name}</span>
    </nav>

    <section class="hero-banner" aria-labelledby="indicator-heading">
      <div>
        <div class="hero-eyebrow">${topicData.title} · 单项指标历史档案</div>
        <h1 id="indicator-heading" class="hero-title">${indicator.name}</h1>
        <p class="hero-desc">${indicator.methodology}</p>
      </div>
      <div class="hero-meta">
        <span>数据来源：${indicator.source}</span>
        <span>计量单位：${indicator.unit}</span>
      </div>
    </section>

    <section class="summary-strip" aria-label="指标统计摘要">
      <div class="stat-tile">
        <div class="stat-tile-label">2024 年最新值</div>
        <div class="stat-tile-val num">${latestVal.toLocaleString('zh-CN')} <span class="kpi-unit">${indicator.unit}</span></div>
        <div class="stat-tile-sub">${indicator.yoyText} · ${indicator.source}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">2019 年基期值</div>
        <div class="stat-tile-val num">${firstVal.toLocaleString('zh-CN')} <span class="kpi-unit">${indicator.unit}</span></div>
        <div class="stat-tile-sub">6 年跨度起点（2019 年）</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">区间最高值</div>
        <div class="stat-tile-val num">${maxVal.toLocaleString('zh-CN')} <span class="kpi-unit">${indicator.unit}</span></div>
        <div class="stat-tile-sub">2019–2024 年峰值</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">区间最低值</div>
        <div class="stat-tile-val num">${minVal.toLocaleString('zh-CN')} <span class="kpi-unit">${indicator.unit}</span></div>
        <div class="stat-tile-sub">2019–2024 年谷值</div>
      </div>
    </section>

    <section class="panel panel-spaced" aria-labelledby="ind-chart-title">
      <div class="panel-header">
        <div>
          <h2 id="ind-chart-title" class="panel-title">${indicator.name}年度演进（2019–2024）</h2>
          <p id="ind-chart-sub" class="panel-subtitle">单位：${indicator.unit}</p>
        </div>
        <div class="control-bar">
          <div class="tab-group" id="ind-mode-tabs" role="group" aria-label="数值模式切换">
            <button type="button" class="tab-btn active" data-mode="value" aria-pressed="true">原始数值</button>
            <button type="button" class="tab-btn" data-mode="yoy" aria-pressed="false">${indicator.yoyValues ? '官方同比增速 (%)' : '年度名义变动 (%)'}</button>
          </div>
          <div class="tab-group" id="ind-chart-type" role="group" aria-label="图表形态切换">
            <button type="button" class="tab-btn active" data-type="line" aria-pressed="true">折线图</button>
            <button type="button" class="tab-btn" data-type="bar" aria-pressed="false">柱状图</button>
          </div>
        </div>
      </div>
      <div id="indicator-chart-host"></div>
      <div class="chart-caption">
        <span>数据来源：${indicator.source}</span>
        <span>点击右侧按钮可切换折线/柱状图或查看年度增幅</span>
      </div>
    </section>

    <section class="panel panel-spaced" aria-labelledby="ind-table-title">
      <div class="panel-header">
        <div>
          <h2 id="ind-table-title" class="panel-title">分年度观测记录与标准引用</h2>
          <p class="panel-subtitle">每条记录均可排序检索并导出为 CSV</p>
        </div>
        <a class="action-btn" href="#/topic/${topicData.slug}">返回${topicData.title}专题 →</a>
      </div>
      <div id="indicator-table-host"></div>
      <div class="citation-box" style="margin-top:16px">
        <span id="citation-text">${citationText}</span>
        <button type="button" class="action-btn" id="copy-citation-btn">复制标准引用</button>
      </div>
    </section>

    ${
      related.length
        ? `<section class="panel" aria-labelledby="related-heading">
            <div class="panel-header">
              <div>
                <h2 id="related-heading" class="panel-title">同专题关联指标</h2>
                <p class="panel-subtitle">继续探索「${topicData.title}」栏目下的其他公开统计序列</p>
              </div>
            </div>
            <div class="topic-list">
              ${related
                .map(
                  (rel) => `
                  <a class="topic-card" href="#/indicator/${rel.id}">
                    <div class="topic-card-top">
                      <span class="topic-card-name">${rel.name}</span>
                      <span class="tag-pill">${rel.yoyText}</span>
                    </div>
                    <div class="topic-card-stat num">${rel.values[rel.values.length - 1].toLocaleString('zh-CN')} ${rel.unit}</div>
                    <div class="topic-card-meta">${rel.source}</div>
                  </a>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }`;

  const state = {
    mode: 'value',
    chartType: 'line',
  };

  const chartHost = container.querySelector('#indicator-chart-host');
  const chartSubEl = container.querySelector('#ind-chart-sub');
  const modeTabsEl = container.querySelector('#ind-mode-tabs');
  const typeTabsEl = container.querySelector('#ind-chart-type');

  function redraw() {
    const isYoy = state.mode === 'yoy';
    const categories = isYoy && !indicator.yoyValues ? indicator.years.slice(1) : indicator.years;
    const values = isYoy && !indicator.yoyValues ? yoyDerived.slice(1) : isYoy ? yoyDerived : indicator.values;
    const unit = isYoy ? '%' : indicator.unit;
    const seriesName = isYoy ? (indicator.yoyValues ? '官方同比变化 (%)' : '较上年名义变动 (%)') : `${indicator.name} (${indicator.unit})`;

    chartSubEl.textContent = isYoy
      ? `指标年度变动率（单位：%）· ${indicator.source}`
      : `原始年度统计值（单位：${indicator.unit}）· ${indicator.source}`;

    const spec = {
      title: `${indicator.name}（${isYoy ? '同比变化' : '年度值'}）`,
      categories,
      unit,
      width: 960,
      height: 258,
      includeZero: state.chartType === 'bar' || isYoy,
      series: [{ name: seriesName, color: isYoy ? '#b45309' : '#1b3a63', values }],
    };

    if (state.chartType === 'bar') {
      renderBarChart(chartHost, spec);
    } else {
      renderLineChart(chartHost, spec);
    }
  }

  modeTabsEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-mode]');
    if (!btn) return;
    state.mode = btn.dataset.mode;
    for (const b of modeTabsEl.querySelectorAll('button[data-mode]')) {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }
    redraw();
  });

  typeTabsEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-type]');
    if (!btn) return;
    state.chartType = btn.dataset.type;
    for (const b of typeTabsEl.querySelectorAll('button[data-type]')) {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }
    redraw();
  });

  redraw();

  const yearlyRows = indicator.years.map((year, idx) => ({
    id: `${indicator.id}-${year}`,
    year: Number(year),
    value: indicator.values[idx],
    yoy: idx === 0 && !indicator.yoyValues ? '基期' : `${yoyDerived[idx] > 0 ? '+' : ''}${yoyDerived[idx]}%`,
    unit: indicator.unit,
    source: indicator.source.replace(/2024\s*年/, `${year} 年`),
  }));

  renderDataTable(container.querySelector('#indicator-table-host'), {
    columns: [
      { key: 'year', label: '统计年份', sortable: true, render: (r) => `<strong class="num">${r.year} 年</strong>` },
      {
        key: 'value',
        label: `指标值 (${indicator.unit})`,
        numeric: true,
        sortable: true,
        render: (r) => `<strong class="num">${r.value.toLocaleString('zh-CN')}</strong>`,
      },
      { key: 'yoy', label: indicator.yoyValues ? '官方同比' : '较上年名义变动', numeric: true },
      { key: 'source', label: '来源与年份', render: (r) => `<span class="source-note">${r.source}</span>` },
    ],
    rows: yearlyRows,
    defaultSortKey: 'year',
    defaultSortDir: 'desc',
    searchPlaceholder: '输入年份筛选（如 2024）…',
    exportFilename: `chinastat-${indicator.id}.csv`,
    sourceSummary: `指标来源：${indicator.source}`,
  });

  const copyBtn = container.querySelector('#copy-citation-btn');
  copyBtn.addEventListener('click', () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(citationText).catch(() => {});
    }
    copyBtn.textContent = '已复制引用文本';
    window.setTimeout(() => {
      copyBtn.textContent = '复制标准引用';
    }, 1800);
  });
}
