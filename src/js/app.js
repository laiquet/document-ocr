/**
 * App.js — Main application orchestrator
 * Wires together upload, extraction, rendering, and export modules.
 */

import { initUpload } from './upload.js';
import { extractTables, checkHealth } from './extractor.js';
import { renderTables, renderDocInfo } from './table-renderer.js';
import { exportCSV, exportExcel, exportJSON, copyToClipboard } from './export.js';

// ── DOM References ──
const heroSection = document.getElementById('hero-section');
const processingSection = document.getElementById('processing-section');
const resultsSection = document.getElementById('results-section');
const errorSection = document.getElementById('error-section');
const apiKeyWarning = document.getElementById('api-key-warning');
const exportBar = document.getElementById('export-bar');

const processingFilename = document.getElementById('processing-filename');
const tableCount = document.getElementById('table-count');
const processTime = document.getElementById('process-time');
const resultFilename = document.getElementById('result-filename');
const docInfoCard = document.getElementById('doc-info-card');
const tablesContainer = document.getElementById('tables-container');

const errorTitle = document.getElementById('error-title');
const errorMessage = document.getElementById('error-message');
const toast = document.getElementById('toast');

// ── State ──
let currentFilename = '';

// ── State Management ──
function showSection(section) {
  [heroSection, processingSection, resultsSection, errorSection].forEach(s => {
    s.classList.remove('active');
  });

  // Hero uses display; others use .active class
  heroSection.style.display = section === 'hero' ? 'block' : 'none';
  document.getElementById('btn-new-scan').style.display = section === 'results' ? 'inline-flex' : 'none';

  if (section === 'processing') processingSection.classList.add('active');
  if (section === 'results') resultsSection.classList.add('active');
  if (section === 'error') errorSection.classList.add('active');

  // Export bar
  if (section === 'results') {
    setTimeout(() => exportBar.classList.add('visible'), 300);
  } else {
    exportBar.classList.remove('visible');
  }
}

function showToast(message, duration = 2500) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

function resetToUpload() {
  showSection('hero');
  tablesContainer.innerHTML = '';
  docInfoCard.innerHTML = '';
  currentFilename = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── File Processing ──
async function processFile(file) {
  currentFilename = file.name;
  processingFilename.textContent = file.name;
  showSection('processing');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  try {
    const result = await extractTables(file);
    const data = result.data;

    // Update results meta
    tableCount.textContent = data.tables?.length || 0;
    processTime.textContent = result.processingTime || '?';
    resultFilename.textContent = result.filename || file.name;

    // Render document info
    renderDocInfo(data, docInfoCard);

    // Render tables
    renderTables(data, tablesContainer);

    showSection('results');

  } catch (err) {
    errorTitle.textContent = 'Extraction Failed';
    errorMessage.textContent = err.message || 'An unexpected error occurred.';
    showSection('error');
  }
}

// ── Initialize ──
async function init() {
  // Check API health
  const health = await checkHealth();
  if (!health.geminiConfigured) {
    apiKeyWarning.classList.add('active');
  }

  // Init upload
  initUpload((file, error) => {
    if (error) {
      showToast(error, 3500);
      return;
    }
    processFile(file);
  });

  // New scan buttons
  document.getElementById('btn-new-scan').addEventListener('click', resetToUpload);
  document.getElementById('btn-new-scan-bottom').addEventListener('click', resetToUpload);
  document.getElementById('btn-retry').addEventListener('click', resetToUpload);

  // Export buttons
  document.getElementById('btn-export-csv').addEventListener('click', () => {
    exportCSV(currentFilename);
    showToast('CSV downloaded!');
  });

  document.getElementById('btn-export-excel').addEventListener('click', async () => {
    await exportExcel(currentFilename);
    showToast('Excel file downloaded!');
  });

  document.getElementById('btn-export-json').addEventListener('click', () => {
    exportJSON(currentFilename);
    showToast('JSON downloaded!');
  });

  document.getElementById('btn-copy-clipboard').addEventListener('click', async () => {
    const ok = await copyToClipboard();
    showToast(ok ? 'Copied to clipboard!' : 'Failed to copy');
  });
}

// Boot
init();
