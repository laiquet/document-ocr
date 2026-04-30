/**
 * Upload Module — Drag-and-drop & click-to-browse file upload
 */

const ALLOWED_TYPES = [
  'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/tiff',
  'application/pdf',
];
const MAX_SIZE = 20 * 1024 * 1024; // 20MB

export function initUpload(onFileSelected) {
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('file-input');

  // Click to browse
  zone.addEventListener('click', () => input.click());

  // File selected via input
  input.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFile(e.target.files[0], onFileSelected);
      input.value = ''; // reset for re-upload
    }
  });

  // Drag events
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag-over');
  });

  zone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0], onFileSelected);
    }
  });
}

function handleFile(file, callback) {
  // Validate type
  if (!ALLOWED_TYPES.includes(file.type)) {
    callback(null, `Unsupported file type: ${file.type}. Please upload a PDF or image.`);
    return;
  }

  // Validate size
  if (file.size > MAX_SIZE) {
    callback(null, `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 20MB.`);
    return;
  }

  callback(file, null);
}
