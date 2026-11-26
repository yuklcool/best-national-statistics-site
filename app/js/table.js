// Interactive sortable, searchable, filterable statistical table component
// with offline UTF-8 CSV export and accessible responsive scrolling.

function escapeCell(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadCsv(filename, columns, rows) {
  const header = columns.map((c) => `"${String(c.label).replace(/"/g, '""')}"`).join(',');
  const lines = rows.map((row) =>
    columns
      .map((col) => {
        const raw = col.csvValue ? col.csvValue(row) : row[col.key];
        return `"${String(raw ?? '').replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const csvContent = `\uFEFF${[header, ...lines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderDataTable(container, options) {
  const {
    columns,
    rows,
    searchPlaceholder = '筛选关键字…',
    filterOptions = null,
    filterKey = null,
    filterLabel = '全部类别',
    defaultSortKey = null,
    defaultSortDir = 'desc',
    exportFilename = 'chinastat-data.csv',
    sourceSummary = '',
    rowClass = null,
    onRowAction = null,
  } = options;

  const state = {
    query: '',
    filter: 'all',
    sortKey: defaultSortKey,
    sortDir: defaultSortDir,
  };

  container.innerHTML = `
    <div class="table-toolbar">
      <div class="table-filter-group">
        <label class="sr-only" for="tbl-search-${exportFilename}">筛选表格内容</label>
        <input id="tbl-search-${exportFilename}" class="table-search" type="search" placeholder="${escapeCell(searchPlaceholder)}">
        ${
          filterOptions
            ? `<select class="table-select" aria-label="${escapeCell(filterLabel)}">
                <option value="all">${escapeCell(filterLabel)}</option>
                ${filterOptions.map((opt) => `<option value="${escapeCell(opt.value)}">${escapeCell(opt.label)}</option>`).join('')}
              </select>`
            : ''
        }
        <button type="button" class="action-btn" data-action="reset-filter" style="display:none">清除筛选</button>
      </div>
      <button type="button" class="action-btn" data-action="export-csv">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>导出 CSV</span>
      </button>
    </div>
    <div class="table-scroll" tabindex="0" aria-label="可横向滚动的数据表">
      <table class="data-table">
        <thead><tr></tr></thead>
        <tbody></tbody>
      </table>
    </div>
    <div class="table-footer">
      <span class="table-count"></span>
      <span>${escapeCell(sourceSummary)}</span>
    </div>`;

  const searchInput = container.querySelector('.table-search');
  const filterSelect = container.querySelector('.table-select');
  const resetBtn = container.querySelector('[data-action="reset-filter"]');
  const exportBtn = container.querySelector('[data-action="export-csv"]');
  const theadRow = container.querySelector('thead tr');
  const tbody = container.querySelector('tbody');
  const countEl = container.querySelector('.table-count');

  function syncResetButton() {
    if (!resetBtn) return;
    const hasActive = state.query.trim().length > 0 || state.filter !== 'all';
    resetBtn.style.display = hasActive ? 'inline-flex' : 'none';
  }

  function getFilteredAndSorted() {
    const q = state.query.trim().toLowerCase();
    let list = rows.filter((row) => {
      if (filterKey && state.filter !== 'all' && String(row[filterKey]) !== state.filter) {
        return false;
      }
      if (!q) return true;
      return columns.some((col) => String(row[col.key] ?? '').toLowerCase().includes(q));
    });

    if (state.sortKey) {
      const colDef = columns.find((c) => c.key === state.sortKey);
      const factor = state.sortDir === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        const av = colDef && colDef.sortValue ? colDef.sortValue(a) : a[state.sortKey];
        const bv = colDef && colDef.sortValue ? colDef.sortValue(b) : b[state.sortKey];
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * factor;
        return String(av ?? '').localeCompare(String(bv ?? ''), 'zh-CN') * factor;
      });
    }
    return list;
  }

  function updateTable() {
    const visibleRows = getFilteredAndSorted();

    theadRow.innerHTML = columns
      .map((col) => {
        const isActive = state.sortKey === col.key;
        const ariaSort = col.sortable ? (isActive ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none') : null;
        const arrow = col.sortable ? (isActive ? (state.sortDir === 'asc' ? ' ▲' : ' ▼') : ' ⇅') : '';
        const cls = col.numeric ? 'is-num' : '';
        const inner = col.sortable
          ? `<button type="button" class="sort-btn" data-sort-key="${escapeCell(col.key)}">${escapeCell(col.label)}<span aria-hidden="true">${arrow}</span></button>`
          : escapeCell(col.label);
        return `<th class="${cls}"${ariaSort ? ` aria-sort="${ariaSort}"` : ''}>${inner}</th>`;
      })
      .join('');

    if (visibleRows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${columns.length}" style="text-align:center;padding:24px;color:var(--ink-muted)">当前筛选条件下无匹配统计条目，请清空关键字或切换分类。</td></tr>`;
    } else {
      tbody.innerHTML = visibleRows
        .map((row) => {
          const extraClass = rowClass ? rowClass(row) : '';
          const cells = columns
            .map((col) => {
              const cls = col.numeric ? 'is-num' : '';
              const html = col.render ? col.render(row) : escapeCell(row[col.key]);
              return `<td class="${cls}">${html}</td>`;
            })
            .join('');
          return `<tr class="${extraClass}" data-row-id="${escapeCell(row.id || '')}">${cells}</tr>`;
        })
        .join('');
    }

    countEl.textContent = `当前显示 ${visibleRows.length} / ${rows.length} 条记录`;

    const sortBtns = theadRow.querySelectorAll('.sort-btn');
    for (const btn of sortBtns) {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sortKey;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          state.sortKey = key;
          state.sortDir = 'desc';
        }
        updateTable();
      });
    }

    if (onRowAction) {
      const actionEls = tbody.querySelectorAll('[data-row-action]');
      for (const el of actionEls) {
        el.addEventListener('click', () => {
          onRowAction(el.dataset.rowAction, el.dataset.rowId);
        });
      }
    }
  }

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    syncResetButton();
    updateTable();
  });

  if (filterSelect) {
    filterSelect.addEventListener('change', () => {
      state.filter = filterSelect.value;
      syncResetButton();
      updateTable();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.query = '';
      state.filter = 'all';
      searchInput.value = '';
      if (filterSelect) filterSelect.value = 'all';
      syncResetButton();
      updateTable();
    });
  }

  exportBtn.addEventListener('click', () => {
    downloadCsv(exportFilename, columns, getFilteredAndSorted());
  });

  updateTable();
  return { refresh: updateTable };
}
