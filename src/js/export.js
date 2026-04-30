/**
 * Export Module — CSV, Excel, JSON export + clipboard copy
 */

import { getCurrentData } from './table-renderer.js';

/**
 * Export all tables as CSV
 */
export function exportCSV(filename) {
  const data = getCurrentData();
  if (!data?.tables?.length) return;

  let csvContent = '';

  data.tables.forEach((table, i) => {
    if (i > 0) csvContent += '\n\n';
    csvContent += `"${table.title || `Table ${i + 1}`}"\n`;

    // Headers
    if (table.headers?.length) {
      csvContent += table.headers.map(h => csvEscape(String(h))).join(',') + '\n';
    }

    // Rows
    (table.rows || []).forEach(row => {
      const cells = Array.isArray(row) ? row : Object.values(row);
      csvContent += cells.map(c => csvEscape(String(c ?? ''))).join(',') + '\n';
    });
  });

  downloadFile(csvContent, `${sanitizeFilename(filename)}_tables.csv`, 'text/csv;charset=utf-8;');
}

/**
 * Export all tables as Excel (XLSX)
 */
export async function exportExcel(filename) {
  const data = getCurrentData();
  if (!data?.tables?.length) return;

  // Dynamic import for xlsx
  const XLSX = await import('xlsx');

  const wb = XLSX.utils.book_new();

  data.tables.forEach((table, i) => {
    const sheetName = sanitizeSheetName(table.title || `Table ${i + 1}`);
    const wsData = [];

    if (table.headers?.length) {
      wsData.push(table.headers);
    }

    (table.rows || []).forEach(row => {
      const cells = Array.isArray(row) ? row : Object.values(row);
      wsData.push(cells);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Auto-width columns
    const colWidths = [];
    wsData.forEach(row => {
      row.forEach((cell, ci) => {
        const len = String(cell ?? '').length;
        colWidths[ci] = Math.max(colWidths[ci] || 8, Math.min(len + 2, 40));
      });
    });
    ws['!cols'] = colWidths.map(w => ({ wch: w }));

    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  const xlsxBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([xlsxBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  downloadBlob(blob, `${sanitizeFilename(filename)}_tables.xlsx`);
}

/**
 * Export all tables as JSON
 */
export function exportJSON(filename) {
  const data = getCurrentData();
  if (!data?.tables?.length) return;

  const jsonStr = JSON.stringify(data, null, 2);
  downloadFile(jsonStr, `${sanitizeFilename(filename)}_tables.json`, 'application/json;charset=utf-8;');
}

/**
 * Copy all tables to clipboard as tab-separated text
 */
export async function copyToClipboard() {
  const data = getCurrentData();
  if (!data?.tables?.length) return false;

  let text = '';

  data.tables.forEach((table, i) => {
    if (i > 0) text += '\n\n';
    text += `${table.title || `Table ${i + 1}`}\n`;

    if (table.headers?.length) {
      text += table.headers.join('\t') + '\n';
    }

    (table.rows || []).forEach(row => {
      const cells = Array.isArray(row) ? row : Object.values(row);
      text += cells.map(c => String(c ?? '')).join('\t') + '\n';
    });
  });

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  }
}

/* ── Helpers ── */

function csvEscape(str) {
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function sanitizeFilename(name) {
  return (name || 'document').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
}

function sanitizeSheetName(name) {
  return name.replace(/[\\/*?[\]]/g, '').substring(0, 31) || 'Sheet';
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(blob, filename);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
