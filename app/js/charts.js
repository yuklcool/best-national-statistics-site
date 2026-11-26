// Pure JavaScript + SVG statistical charting engine for ChinaStat Atlas.
// Renders sparklines, combo bar+line charts, multi-series line charts,
// zero-baseline vertical bar charts, and interactive horizontal ranking bars
// with human-rounded axis ticks, collision-free labels, and keyboard tooltips.

function escapeAttr(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function niceScale(values, tickCount = 4, includeZero = true) {
  let rawMin = Math.min(...values);
  let rawMax = Math.max(...values);
  if (includeZero) {
    rawMin = Math.min(0, rawMin);
    rawMax = Math.max(0, rawMax);
  }
  if (rawMin === rawMax) {
    rawMax = rawMin + 1;
  }
  const range = rawMax - rawMin;
  const roughStep = range / tickCount;
  const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / mag;
  let niceNorm = 1;
  if (norm <= 1) niceNorm = 1;
  else if (norm <= 2) niceNorm = 2;
  else if (norm <= 2.5) niceNorm = 2.5;
  else if (norm <= 5) niceNorm = 5;
  else niceNorm = 10;

  const step = niceNorm * mag;
  const min = Math.floor(rawMin / step) * step;
  const max = Math.ceil(rawMax / step) * step;
  const ticks = [];
  for (let v = min; v <= max + step * 0.001; v += step) {
    ticks.push(Number(v.toFixed(6)));
  }
  return { min, max, step, ticks };
}

function formatTick(val) {
  const abs = Math.abs(val);
  if (abs >= 100000) return `${Number((val / 10000).toFixed(1))}万`;
  if (abs >= 10000) return `${Number((val / 10000).toFixed(1))}万`;
  if (Number.isInteger(val)) return String(val);
  return abs >= 10 ? Number(val.toFixed(1)).toString() : Number(val.toFixed(2)).toString();
}

function bindChartTooltips(stageEl) {
  const tooltipEl = stageEl.querySelector('.chart-tooltip');
  if (!tooltipEl) return;

  const showTip = (target, clientX, clientY) => {
    const title = target.dataset.tipTitle || '';
    const detail = target.dataset.tipDetail || '';
    if (!title && !detail) return;
    tooltipEl.innerHTML = `<strong>${escapeAttr(title)}</strong><br>${escapeAttr(detail)}`;
    tooltipEl.classList.add('visible');

    const stageRect = stageEl.getBoundingClientRect();
    let left = clientX - stageRect.left + 12;
    let top = clientY - stageRect.top - 48;
    const tipWidth = tooltipEl.offsetWidth || 180;
    if (left + tipWidth > stageRect.width - 8) {
      left = Math.max(8, clientX - stageRect.left - tipWidth - 12);
    }
    if (top < 6) top = 12;
    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
  };

  const hideTip = () => tooltipEl.classList.remove('visible');

  const targets = stageEl.querySelectorAll('[data-tip-title]');
  for (const el of targets) {
    el.addEventListener('mouseenter', (ev) => showTip(el, ev.clientX, ev.clientY));
    el.addEventListener('mousemove', (ev) => showTip(el, ev.clientX, ev.clientY));
    el.addEventListener('mouseleave', hideTip);
    el.addEventListener('focus', () => {
      const box = el.getBoundingClientRect();
      showTip(el, box.left + box.width / 2, box.top);
    });
    el.addEventListener('blur', hideTip);
  }
}

export function renderSparklineSvg(values, color = '#1b3a63') {
  const w = 96;
  const h = 32;
  const padX = 4;
  const padY = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const pts = values.map((v, i) => {
    const x = padX + (i / Math.max(1, values.length - 1)) * (w - padX * 2);
    const y = h - padY - ((v - min) / span) * (h - padY * 2);
    return [x, y];
  });

  const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1][0].toFixed(1)},${h - 2} L${pts[0][0].toFixed(1)},${h - 2} Z`;
  const [lastX, lastY] = pts[pts.length - 1];

  return `<svg class="kpi-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${areaPath}" fill="${color}" fill-opacity="0.12" />
    <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3" fill="${color}" />
  </svg>`;
}

export function renderComboChart(container, config) {
  const { categories, barSeries, lineSeries, width = 660, height = 224 } = config;
  const pad = { top: 26, right: 54, bottom: 26, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const barScale = niceScale(barSeries.values, 4, true);
  const intervals = Math.max(1, barScale.ticks.length - 1);
  const rawLineMin = Math.min(0, ...lineSeries.values);
  const rawLineMax = Math.max(...lineSeries.values);
  const rawLineSpan = rawLineMax - rawLineMin || 1;
  const lineStepRaw = rawLineSpan / intervals;
  const lineMag = Math.pow(10, Math.floor(Math.log10(lineStepRaw)));
  const lineNorm = lineStepRaw / lineMag;
  const lineNiceNorm = lineNorm <= 1 ? 1 : lineNorm <= 2 ? 2 : lineNorm <= 3 ? 3 : lineNorm <= 5 ? 5 : 10;
  const lineStep = lineNiceNorm * lineMag;
  const lineMin = Math.floor(rawLineMin / lineStep) * lineStep;
  const lineMax = lineMin + lineStep * intervals;

  const yLeft = (v) => pad.top + plotH - ((v - barScale.min) / (barScale.max - barScale.min)) * plotH;
  const yRight = (v) => pad.top + plotH - ((v - lineMin) / (lineMax - lineMin)) * plotH;

  const step = plotW / categories.length;
  const barW = Math.min(54, step * 0.46);

  let gridMarkup = '';
  barScale.ticks.forEach((leftVal, idx) => {
    const ratio = idx / intervals;
    const y = pad.top + plotH * (1 - ratio);
    const rightVal = Number((lineMin + lineStep * idx).toFixed(4));
    gridMarkup += `<line class="chart-grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" />`;
    gridMarkup += `<text class="chart-axis-text" x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${formatTick(leftVal)}</text>`;
    gridMarkup += `<text class="chart-axis-text" x="${width - pad.right + 8}" y="${(y + 4).toFixed(1)}" text-anchor="start">${formatTick(rightVal)}${lineSeries.unit}</text>`;
  });

  let barsMarkup = '';
  const linePoints = [];
  let dotsMarkup = '';
  let lineLabelsMarkup = '';
  let xLabelsMarkup = '';

  categories.forEach((cat, idx) => {
    const cx = pad.left + step * idx + step / 2;
    const bVal = barSeries.values[idx];
    const lVal = lineSeries.values[idx];
    const by = yLeft(bVal);
    const bh = Math.max(2, pad.top + plotH - by);
    const ly = yRight(lVal);
    linePoints.push([cx, ly]);

    const tipTitle = `${cat} 年`;
    const tipDetail = `${barSeries.name}: ${bVal} ${barSeries.unit} ｜ ${lineSeries.name}: ${lVal}${lineSeries.unit}`;

    barsMarkup += `<rect class="chart-interactive-target" tabindex="0" role="img" aria-label="${escapeAttr(tipTitle + ' ' + tipDetail)}" data-tip-title="${escapeAttr(tipTitle)}" data-tip-detail="${escapeAttr(tipDetail)}" x="${(cx - barW / 2).toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${barSeries.color}" fill-opacity="0.88" />`;

    // Keep line percentage label consistently above its point (never flipping down onto bar top).
    const lineLabelY = Math.max(13, ly - 10);
    const lineLabelMid = lineLabelY - 4;

    // Maximize vertical clearance between the bar value label and both the line dot and line percentage label.
    if (bh >= 34) {
      const topPos = by + 15;
      const botPos = pad.top + plotH - 7;
      const clearance = (baselineY) => {
        const mid = baselineY - 4;
        return Math.min(Math.abs(mid - ly), Math.abs(mid - lineLabelMid));
      };
      const textY = clearance(topPos) > clearance(botPos) ? topPos : botPos;
      barsMarkup += `<text class="chart-bar-val" x="${cx.toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="middle" style="fill:#ffffff;font-size:11px;font-weight:700;pointer-events:none">${bVal}</text>`;
    } else {
      barsMarkup += `<text class="chart-value-label chart-bar-val" x="${cx.toFixed(1)}" y="${Math.max(pad.top + 10, by - 5).toFixed(1)}" text-anchor="middle">${bVal}</text>`;
    }

    dotsMarkup += `<circle class="chart-interactive-target chart-line-dot" tabindex="0" data-tip-title="${escapeAttr(tipTitle)}" data-tip-detail="${escapeAttr(tipDetail)}" cx="${cx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4.3" fill="#ffffff" stroke="${lineSeries.color}" stroke-width="2.5" />`;

    lineLabelsMarkup += `<text class="chart-line-val" x="${cx.toFixed(1)}" y="${lineLabelY.toFixed(1)}" text-anchor="middle" style="fill:${lineSeries.color};font-size:11px;font-weight:700;paint-order:stroke;stroke:#ffffff;stroke-width:3.5px;pointer-events:none">${lVal}${lineSeries.unit}</text>`;

    xLabelsMarkup += `<text class="chart-axis-text chart-x-label" x="${cx.toFixed(1)}" y="${height - 6}" text-anchor="middle">${escapeAttr(cat)}</text>`;
  });

  const pathD = linePoints.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  container.innerHTML = `
    <div class="chart-legend" aria-label="图例">
      <span class="legend-item"><span class="legend-swatch" style="background:${barSeries.color}"></span>${escapeAttr(barSeries.name)}</span>
      <span class="legend-item"><span class="legend-line" style="background:${lineSeries.color}"></span>${escapeAttr(lineSeries.name)}</span>
    </div>
    <div class="chart-stage">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeAttr(config.title || '统计组合图')}">
        ${gridMarkup}
        <line class="chart-axis-line" x1="${pad.left}" y1="${pad.top + plotH}" x2="${width - pad.right}" y2="${pad.top + plotH}" />
        ${barsMarkup}
        <path d="${pathD}" fill="none" stroke="${lineSeries.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        ${dotsMarkup}
        ${lineLabelsMarkup}
        ${xLabelsMarkup}
      </svg>
      <div class="chart-tooltip" aria-live="polite"></div>
    </div>`;
  bindChartTooltips(container.querySelector('.chart-stage'));
}

export function renderLineChart(container, config) {
  const { categories, series, unit = '', width = 660, height = 224, includeZero = false } = config;
  const pad = { top: 22, right: 32, bottom: 28, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = series.flatMap((s) => s.values);
  const scale = niceScale(allVals, 4, includeZero);
  const yScale = (v) => pad.top + plotH - ((v - scale.min) / (scale.max - scale.min)) * plotH;

  let gridMarkup = '';
  scale.ticks.forEach((val) => {
    const y = yScale(val);
    gridMarkup += `<line class="chart-grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" />`;
    gridMarkup += `<text class="chart-axis-text" x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${formatTick(val)}</text>`;
  });

  if (scale.min < 0 && scale.max > 0) {
    const zeroY = yScale(0);
    gridMarkup += `<line x1="${pad.left}" y1="${zeroY.toFixed(1)}" x2="${width - pad.right}" y2="${zeroY.toFixed(1)}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 3" />`;
  }

  const xPos = (idx) => pad.left + (idx / Math.max(1, categories.length - 1)) * plotW;

  let xLabels = '';
  categories.forEach((cat, idx) => {
    xLabels += `<text class="chart-axis-text" x="${xPos(idx).toFixed(1)}" y="${height - 8}" text-anchor="middle">${escapeAttr(cat)}</text>`;
  });

  let pathsMarkup = '';
  let pointsMarkup = '';

  series.forEach((s, sIdx) => {
    const pts = s.values.map((v, i) => [xPos(i), yScale(v), v]);
    const pathD = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const dashAttr = s.dash ? ` stroke-dasharray="${s.dash}"` : '';
    pathsMarkup += `<path d="${pathD}" fill="none" stroke="${s.color}" stroke-width="2.6"${dashAttr} stroke-linecap="round" stroke-linejoin="round" />`;

    pts.forEach(([x, y, val], i) => {
      const tipTitle = `${categories[i]} 年 · ${s.name}`;
      const tipDetail = `${val.toLocaleString('zh-CN')} ${unit}`;
      if (sIdx % 3 === 1) {
        pointsMarkup += `<rect class="chart-interactive-target" tabindex="0" data-tip-title="${escapeAttr(tipTitle)}" data-tip-detail="${escapeAttr(tipDetail)}" x="${(x - 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="8" height="8" fill="#ffffff" stroke="${s.color}" stroke-width="2.2" />`;
      } else {
        pointsMarkup += `<circle class="chart-interactive-target" tabindex="0" data-tip-title="${escapeAttr(tipTitle)}" data-tip-detail="${escapeAttr(tipDetail)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="#ffffff" stroke="${s.color}" stroke-width="2.3" />`;
      }
      if (series.length === 1 || i === pts.length - 1) {
        pointsMarkup += `<text x="${x.toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="${i === pts.length - 1 ? 'end' : 'middle'}" style="fill:${s.color};font-size:11px;font-weight:700;paint-order:stroke;stroke:#ffffff;stroke-width:3px;pointer-events:none">${val.toLocaleString('zh-CN')}</text>`;
      }
    });
  });

  const legendMarkup = series
    .map(
      (s) =>
        `<span class="legend-item"><span class="legend-line" style="background:${s.color}${s.dash ? ';border-top:2px dashed ' + s.color + ';background:transparent;height:0' : ''}"></span>${escapeAttr(s.name)}</span>`
    )
    .join('');

  container.innerHTML = `
    <div class="chart-legend" aria-label="图例">${legendMarkup}</div>
    <div class="chart-stage">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeAttr(config.title || '统计折线图')}">
        ${gridMarkup}
        <line class="chart-axis-line" x1="${pad.left}" y1="${pad.top + plotH}" x2="${width - pad.right}" y2="${pad.top + plotH}" />
        ${pathsMarkup}
        ${pointsMarkup}
        ${xLabels}
      </svg>
      <div class="chart-tooltip" aria-live="polite"></div>
    </div>`;
  bindChartTooltips(container.querySelector('.chart-stage'));
}

export function renderBarChart(container, config) {
  const { categories, series, unit = '', width = 920, height = 264 } = config;
  const pad = { top: 24, right: 24, bottom: 30, left: 60 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = series.flatMap((s) => s.values);
  const scale = niceScale(allVals, 4, true);
  const yScale = (v) => pad.top + plotH - ((v - scale.min) / (scale.max - scale.min)) * plotH;
  const zeroY = yScale(0);

  let gridMarkup = '';
  scale.ticks.forEach((val) => {
    const y = yScale(val);
    gridMarkup += `<line class="chart-grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" />`;
    gridMarkup += `<text class="chart-axis-text" x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${formatTick(val)}</text>`;
  });

  const groupW = plotW / categories.length;
  const subW = Math.min(48, (groupW * 0.68) / series.length);
  const totalBarsW = subW * series.length + (series.length - 1) * 5;

  let barsMarkup = '';
  let xLabels = '';

  categories.forEach((cat, idx) => {
    const groupCenter = pad.left + groupW * idx + groupW / 2;
    const startX = groupCenter - totalBarsW / 2;

    series.forEach((s, sIdx) => {
      const val = s.values[idx];
      const bx = startX + sIdx * (subW + 5);
      const yTop = val >= 0 ? yScale(val) : zeroY;
      const yBot = val >= 0 ? zeroY : yScale(val);
      const bh = Math.max(2, yBot - yTop);
      const tipTitle = `${cat} · ${s.name}`;
      const tipDetail = `${val > 0 && unit === '%' && scale.min < 0 ? '+' : ''}${val.toLocaleString('zh-CN')} ${unit}`;
      barsMarkup += `<rect class="chart-interactive-target" tabindex="0" data-tip-title="${escapeAttr(tipTitle)}" data-tip-detail="${escapeAttr(tipDetail)}" x="${bx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${subW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${s.color}" />`;
      const labelY = val >= 0 ? yTop - 6 : yBot + 13;
      barsMarkup += `<text class="chart-value-label" x="${(bx + subW / 2).toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle">${val.toLocaleString('zh-CN')}</text>`;
    });

    xLabels += `<text class="chart-axis-text" x="${groupCenter.toFixed(1)}" y="${height - 8}" text-anchor="middle">${escapeAttr(cat)}</text>`;
  });

  const legendMarkup = series
    .map((s) => `<span class="legend-item"><span class="legend-swatch" style="background:${s.color}"></span>${escapeAttr(s.name)}</span>`)
    .join('');

  container.innerHTML = `
    <div class="chart-legend" aria-label="图例">${legendMarkup}</div>
    <div class="chart-stage">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeAttr(config.title || '统计柱状图')}">
        ${gridMarkup}
        <line class="chart-axis-line" x1="${pad.left}" y1="${zeroY.toFixed(1)}" x2="${width - pad.right}" y2="${zeroY.toFixed(1)}" />
        ${barsMarkup}
        ${xLabels}
      </svg>
      <div class="chart-tooltip" aria-live="polite"></div>
    </div>`;
  bindChartTooltips(container.querySelector('.chart-stage'));
}

export function renderHorizontalBarChart(container, config) {
  const { items, unit = '', width = 580, rowH = 26, selectedIds = new Set(), onBarClick = null } = config;
  const pad = { top: 8, right: 98, bottom: 10, left: 56 };
  const height = pad.top + pad.bottom + items.length * rowH;
  const plotW = width - pad.left - pad.right;
  const maxVal = Math.max(...items.map((it) => it.value), 1);

  let rowsMarkup = '';
  items.forEach((item, idx) => {
    const y = pad.top + idx * rowH;
    const barW = Math.max(4, (item.value / maxVal) * plotW);
    const isSelected = selectedIds.has(item.id);
    const fill = isSelected ? '#b45309' : item.color || '#1b3a63';
    const formatted = item.formatted || `${item.value.toLocaleString('zh-CN')} ${unit}`;
    const tipTitle = `${item.label}（${item.group || ''}）`;
    const tipDetail = `${formatted}${onBarClick ? ' · 点击加入或移出对比' : ''}`;

    rowsMarkup += `
      <g class="chart-interactive-target" tabindex="0" role="button" data-bar-id="${escapeAttr(item.id)}" data-tip-title="${escapeAttr(tipTitle)}" data-tip-detail="${escapeAttr(tipDetail)}">
        <text class="chart-axis-text" x="${pad.left - 8}" y="${y + 16}" text-anchor="end" style="font-size:12px;font-weight:${isSelected ? '700' : '500'};fill:${isSelected ? '#b45309' : '#0f1c2e'}">${escapeAttr(item.label)}</text>
        <rect x="${pad.left}" y="${y + 4}" width="${plotW}" height="16" rx="3" fill="#edf1f7" />
        <rect x="${pad.left}" y="${y + 4}" width="${barW.toFixed(1)}" height="16" rx="3" fill="${fill}" />
        <text class="chart-value-label" x="${(pad.left + barW + 7).toFixed(1)}" y="${y + 16}" text-anchor="start" style="font-size:11.5px">${escapeAttr(formatted)}</text>
      </g>`;
  });

  container.innerHTML = `
    <div class="chart-stage">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeAttr(config.title || '横向排名柱图')}">
        ${rowsMarkup}
      </svg>
      <div class="chart-tooltip" aria-live="polite"></div>
    </div>`;

  const stage = container.querySelector('.chart-stage');
  bindChartTooltips(stage);

  if (typeof onBarClick === 'function') {
    const groups = stage.querySelectorAll('[data-bar-id]');
    for (const g of groups) {
      g.addEventListener('click', () => onBarClick(g.dataset.barId));
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onBarClick(g.dataset.barId);
        }
      });
    }
  }
}
