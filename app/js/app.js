// Main portal controller for ChinaStat Atlas (中数观象).
// Handles hash routing, navigation bar state, mobile drawer toggle,
// global indicator search, and literal dynamic imports for sub-views.

import { TOPICS, INDICATOR_CATALOG } from './overview-data.js';
import { renderHomeView } from './views/home.js';

const mainEl = document.getElementById('app-main');
const navListEl = document.getElementById('nav-list');
const navBarEl = document.getElementById('primary-nav');
const menuToggleEl = document.getElementById('menu-toggle');
const searchInputEl = document.getElementById('global-search-input');
const searchResultsEl = document.getElementById('global-search-results');

const NAV_ITEMS = [
  { route: '#/', label: '首页总览', key: 'home', iconPath: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  ...TOPICS.map((t) => ({ route: `#/topic/${t.slug}`, label: t.shortName, key: `topic:${t.slug}`, iconPath: t.iconPath })),
  { route: '#/regions', label: '地区对比', key: 'regions', iconPath: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15' },
];

// Literal dynamic imports keep initial load minimal while exposing every module
// cleanly to static analysis.
function loadTopicDataset(slug) {
  switch (slug) {
    case 'economy':
      return import('./data/economy.js');
    case 'population':
      return import('./data/population.js');
    case 'labor':
      return import('./data/labor.js');
    case 'prices':
      return import('./data/prices.js');
    case 'trade':
      return import('./data/trade.js');
    case 'fiscal':
      return import('./data/fiscal.js');
    case 'energy':
      return import('./data/energy.js');
    case 'social':
      return import('./data/social.js');
    default:
      return null;
  }
}

function buildNavIconSvg(pathData) {
  return `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${pathData}"/></svg>`;
}

function renderNavigation() {
  navListEl.innerHTML = NAV_ITEMS.map(
    (item) => `<li><a class="nav-link" href="${item.route}" data-nav-key="${item.key}">${buildNavIconSvg(item.iconPath)}<span>${item.label}</span></a></li>`
  ).join('');
}

function updateActiveNav(activeKey) {
  const links = navListEl.querySelectorAll('.nav-link');
  for (const link of links) {
    const isMatch = link.dataset.navKey === activeKey;
    link.classList.toggle('active', isMatch);
    if (isMatch) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function closeMobileNav() {
  navBarEl.classList.remove('mobile-open');
  menuToggleEl.setAttribute('aria-expanded', 'false');
}

function setupMobileDrawer() {
  menuToggleEl.addEventListener('click', () => {
    const isOpen = navBarEl.classList.toggle('mobile-open');
    menuToggleEl.setAttribute('aria-expanded', String(isOpen));
  });

  navListEl.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      closeMobileNav();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMobileNav();
      searchResultsEl.classList.remove('open');
    }
  });
}

function buildSearchIndex() {
  const items = [];
  for (const ind of INDICATOR_CATALOG) {
    items.push({
      title: ind.name,
      meta: `${ind.topicLabel} · ${ind.source}`,
      value: `${ind.v2024} ${ind.unit}`,
      route: `#/indicator/${ind.id}`,
      keywords: `${ind.name} ${ind.topicLabel} ${ind.id} ${ind.source}`.toLowerCase(),
    });
  }
  for (const topic of TOPICS) {
    items.push({
      title: `${topic.name}专题`,
      meta: topic.description,
      value: topic.leadStat,
      route: `#/topic/${topic.slug}`,
      keywords: `${topic.name} ${topic.description} ${topic.slug}`.toLowerCase(),
    });
  }
  items.push({
    title: '省级区域统计对比（14 个主要省市）',
    meta: 'GDP、增速、常住人口与人均可支配收入横向对比',
    value: '2024 年',
    route: '#/regions',
    keywords: '地区 区域 省份 广东 江苏 山东 浙江 河南 湖北 福建 上海 湖南 安徽 北京 辽宁 陕西 重庆 regions'.toLowerCase(),
  });
  return items;
}

function setupGlobalSearch() {
  const searchIndex = buildSearchIndex();

  const renderMatches = (query) => {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      searchResultsEl.classList.remove('open');
      searchResultsEl.innerHTML = '';
      return;
    }

    const matches = searchIndex.filter((item) => item.keywords.includes(clean)).slice(0, 8);
    if (matches.length === 0) {
      searchResultsEl.innerHTML = `<div class="search-result-item"><div><div class="search-result-title">未找到与“${escapeHtml(query)}”匹配的指标</div><div class="search-result-meta">可尝试输入 GDP、人口、收入、CPI、贸易、财政、能源或省份名称</div></div></div>`;
      searchResultsEl.classList.add('open');
      return;
    }

    searchResultsEl.innerHTML = matches
      .map(
        (m) => `
        <a class="search-result-item" role="option" href="${m.route}">
          <div>
            <div class="search-result-title">${escapeHtml(m.title)}</div>
            <div class="search-result-meta">${escapeHtml(m.meta)}</div>
          </div>
          <span class="search-result-val num">${escapeHtml(m.value)}</span>
        </a>`
      )
      .join('');
    searchResultsEl.classList.add('open');
  };

  searchInputEl.addEventListener('input', () => renderMatches(searchInputEl.value));
  searchInputEl.addEventListener('focus', () => {
    if (searchInputEl.value.trim()) renderMatches(searchInputEl.value);
  });
  searchInputEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const firstLink = searchResultsEl.querySelector('a.search-result-item');
      if (firstLink) {
        event.preventDefault();
        window.location.hash = firstLink.getAttribute('href');
        searchResultsEl.classList.remove('open');
        searchInputEl.value = '';
      }
    }
  });

  searchResultsEl.addEventListener('click', (event) => {
    const anchor = event.target.closest('a');
    if (anchor) {
      searchResultsEl.classList.remove('open');
      searchInputEl.value = '';
    }
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('#global-search-box')) {
      searchResultsEl.classList.remove('open');
    }
  });
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseRoute() {
  const raw = (window.location.hash || '#/').replace(/^#/, '');
  const cleaned = raw.startsWith('/') ? raw : `/${raw}`;
  const segments = cleaned.split('/').filter(Boolean);

  if (segments.length === 0) return { view: 'home' };
  if (segments[0] === 'topic' && segments[1]) return { view: 'topic', slug: segments[1] };
  if (segments[0] === 'regions') return { view: 'regions' };
  if (segments[0] === 'indicator' && segments[1]) return { view: 'indicator', id: segments[1] };
  return { view: 'home' };
}

let renderSequence = 0;

async function handleRouteChange() {
  const currentSeq = ++renderSequence;
  const route = parseRoute();
  closeMobileNav();

  if (route.view === 'home') {
    updateActiveNav('home');
    document.title = '中数观象 · 中国国民经济与社会发展统计门户';
    renderHomeView(mainEl);
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  if (route.view === 'topic') {
    const loader = loadTopicDataset(route.slug);
    if (!loader) {
      window.location.hash = '#/';
      return;
    }
    updateActiveNav(`topic:${route.slug}`);
    const [topicViewMod, datasetMod, tableMod] = await Promise.all([
      import('./views/topic.js'),
      loader,
      import('./table.js'),
    ]);
    if (currentSeq !== renderSequence) return;
    document.title = `${datasetMod.TOPIC_DATA.title} · 中数观象`;
    topicViewMod.renderTopicView(mainEl, datasetMod.TOPIC_DATA, tableMod.renderDataTable);
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  if (route.view === 'regions') {
    updateActiveNav('regions');
    const [regionsViewMod, regionsDataMod, tableMod] = await Promise.all([
      import('./views/regions.js'),
      import('./data/regions.js'),
      import('./table.js'),
    ]);
    if (currentSeq !== renderSequence) return;
    document.title = '省级区域统计对比 · 中数观象';
    regionsViewMod.renderRegionsView(mainEl, regionsDataMod.REGIONS_DATA, tableMod.renderDataTable);
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  if (route.view === 'indicator') {
    const meta = INDICATOR_CATALOG.find((item) => item.id === route.id);
    const topicSlug = meta ? meta.topic : 'economy';
    const loader = loadTopicDataset(topicSlug);
    updateActiveNav(`topic:${topicSlug}`);
    const [indicatorViewMod, datasetMod, tableMod] = await Promise.all([
      import('./views/indicator.js'),
      loader,
      import('./table.js'),
    ]);
    if (currentSeq !== renderSequence) return;
    document.title = `${meta ? meta.name : '指标详情'} · 中数观象`;
    indicatorViewMod.renderIndicatorView(mainEl, route.id, datasetMod.TOPIC_DATA, tableMod.renderDataTable);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

renderNavigation();
setupMobileDrawer();
setupGlobalSearch();
window.addEventListener('hashchange', handleRouteChange);
handleRouteChange();
