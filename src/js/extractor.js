/**
 * Extractor Module — Sends document to backend API for table extraction
 */

export async function extractTables(file) {
  const formData = new FormData();
  formData.append('document', file);

  const response = await fetch('/api/extract', {
    method: 'POST',
    body: formData,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || result.error || 'Extraction failed');
  }

  return result;
}

/**
 * Check if API is healthy and configured
 */
export async function checkHealth() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    return data;
  } catch {
    return { status: 'error', geminiConfigured: false };
  }
}
