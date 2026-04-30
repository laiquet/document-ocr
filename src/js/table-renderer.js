/**
 * Table Renderer — Renders extracted tables as interactive, editable HTML tables
 */

// Store current data for export
let currentData = null;

export function getCurrentData() {
  return currentData;
}

/**
 * Render all extracted tables into the container
 */
export function renderTables(data, container) {
  currentData = data;
  container.innerHTML = '';

  const tables = data.tables || [];
  if (tables.length === 0) {
    container.innerHTML = `
      <div class="table-card">
        <div class="table-card-header">
          <div class="table-title-group">
            <span class="table-title">No tables found</span>
          </div>
        </div>
        <div style="padding: 2rem; text-align: center; color: var(--text-muted);">
          <p>The AI could not detect any tabular data in this document.</p>
          ${data.additional_text ? `<p style="margin-top:1rem; font-size:0.85rem;">Detected text: ${escapeHtml(data.additional_text)}</p>` : ''}
        </div>
      </div>`;
    return;
  }

  tables.forEach((table, index) => {
    const card = createTableCard(table, index);
    container.appendChild(card);
  });
}

function createTableCard(table, index) {
  const card = document.createElement('div');
  card.className = 'table-card';
  card.id = `table-card-${index}`;

  const pageInfo = table.page_number ? `<span class="page-badge">Page ${table.page_number}</span>` : '';
  const notes = table.notes ? `<span title="${escapeHtml(table.notes)}" style="cursor:help;">💡</span>` : '';

  card.innerHTML = `
    <div class="table-card-header">
      <div class="table-title-group">
        <span class="table-number">T${index + 1}</span>
        <span class="table-title">${escapeHtml(table.title || `Table ${index + 1}`)}</span>
        ${pageInfo}
        ${notes}
      </div>
      <div class="table-stats">
        <span>${table.row_count || table.rows?.length || 0} rows</span> · 
        <span>${table.column_count || table.headers?.length || 0} cols</span>
      </div>
    </div>
    <div class="table-wrapper">
      ${buildTableHTML(table, index)}
    </div>`;

  // Attach edit handlers
  setTimeout(() => attachEditHandlers(card, index), 0);

  return card;
}

function buildTableHTML(table, tableIndex) {
  const headers = table.headers || [];
  const rows = table.rows || [];

  if (headers.length === 0 && rows.length === 0) {
    return '<div style="padding:1.5rem;text-align:center;color:var(--text-muted);">Empty table</div>';
  }

  let html = '<table class="data-table">';

  // Header row
  if (headers.length > 0) {
    html += '<thead><tr><th class="row-number">#</th>';
    headers.forEach((h) => {
      html += `<th>${escapeHtml(String(h))}</th>`;
    });
    html += '</tr></thead>';
  }

  // Body rows
  html += '<tbody>';
  rows.forEach((row, rowIndex) => {
    html += `<tr>`;
    html += `<td class="row-number">${rowIndex + 1}</td>`;
    const cells = Array.isArray(row) ? row : Object.values(row);
    cells.forEach((cell, colIndex) => {
      html += `<td class="editable" data-table="${tableIndex}" data-row="${rowIndex}" data-col="${colIndex}">${escapeHtml(String(cell ?? ''))}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table>';

  return html;
}

function attachEditHandlers(card) {
  card.querySelectorAll('td.editable').forEach((td) => {
    td.addEventListener('dblclick', () => startEditing(td));
  });
}

function startEditing(td) {
  if (td.classList.contains('editing')) return;

  const originalValue = td.textContent;
  const tableIdx = parseInt(td.dataset.table);
  const rowIdx = parseInt(td.dataset.row);
  const colIdx = parseInt(td.dataset.col);

  td.classList.add('editing');
  const input = document.createElement('input');
  input.type = 'text';
  input.value = originalValue;
  td.textContent = '';
  td.appendChild(input);
  input.focus();
  input.select();

  const finish = (save) => {
    const newValue = save ? input.value : originalValue;
    td.classList.remove('editing');
    td.textContent = newValue;

    // Update stored data
    if (save && currentData?.tables?.[tableIdx]?.rows?.[rowIdx]) {
      currentData.tables[tableIdx].rows[rowIdx][colIdx] = newValue;
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') finish(false);
  });

  input.addEventListener('blur', () => finish(true));
}

/**
 * Render document info card
 */
export function renderDocInfo(data, container) {
  const items = [];
  if (data.document_type) items.push({ label: 'Document Type', value: data.document_type });
  if (data.document_summary) items.push({ label: 'Summary', value: data.document_summary });
  if (data.total_pages_analyzed) items.push({ label: 'Pages Analyzed', value: data.total_pages_analyzed });
  if (data.additional_text) items.push({ label: 'Additional Info', value: data.additional_text });

  if (items.length === 0) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'flex';
  container.innerHTML = items.map(item => `
    <div class="doc-info-item">
      <span class="doc-info-label">${item.label}</span>
      <span class="doc-info-value">${escapeHtml(String(item.value))}</span>
    </div>`).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
