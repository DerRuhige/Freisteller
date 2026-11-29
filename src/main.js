import { removeBackground } from '@imgly/background-removal';
import './style.css';

const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const workspace = document.getElementById('workspace');
const originalImg = document.getElementById('original-img');
const resultImg = document.getElementById('result-img');
const resultPlaceholder = document.getElementById('result-placeholder');
const progressBar = document.getElementById('progress-bar');
const progressLabel = document.getElementById('progress-label');
const progressSection = document.getElementById('progress-section');
const downloadBtn = document.getElementById('download-btn');
const resetBtn = document.getElementById('reset-btn');
const modelSelect = document.getElementById('model-select');
const transparentToggle = document.getElementById('transparent-toggle');
const colorPicker = document.getElementById('color-picker');
const errorBox = document.getElementById('error-box');

let originalUrl = null;
let resultBlob = null;
let resultUrl = null;
let fileName = 'bild';
let processing = false;

dropZone.addEventListener('click', () => {
  if (!processing) fileInput.click();
});

fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) processFile(fileInput.files[0]);
});

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragging');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragging');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragging');
  const file = e.dataTransfer.files[0];
  if (file && !processing) processFile(file);
});

resetBtn.addEventListener('click', reset);

downloadBtn.addEventListener('click', () => {
  if (!resultBlob) return;
  const blob = transparentToggle.checked ? resultBlob : compositeOnColor(resultBlob, colorPicker.value);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}-ohne-hintergrund.png`;
  link.click();
  URL.revokeObjectURL(url);
});

transparentToggle.addEventListener('change', () => {
  colorPicker.disabled = !transparentToggle.checked;
});

function reset() {
  if (processing) return;
  if (originalUrl) URL.revokeObjectURL(originalUrl);
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  originalUrl = null;
  resultBlob = null;
  resultUrl = null;
  fileInput.value = '';
  workspace.hidden = true;
  dropZone.hidden = false;
  errorBox.hidden = true;
  downloadBtn.disabled = true;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function compositeOnColor(blob, color) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = resultImg.naturalWidth;
  canvas.height = resultImg.naturalHeight;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(resultImg, 0, 0);
  const dataUrl = canvas.toDataURL('image/png');
  const binary = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: 'image/png' });
}

async function processFile(file) {
  if (!file.type.startsWith('image/')) {
    showError('Bitte wähle eine Bilddatei (PNG, JPG, WebP …).');
    return;
  }
  processing = true;
  errorBox.hidden = true;
  fileName = file.name.replace(/\.[^.]+$/, '');

  if (originalUrl) URL.revokeObjectURL(originalUrl);
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  originalUrl = URL.createObjectURL(file);
  originalImg.src = originalUrl;
  resultImg.removeAttribute('src');
  resultImg.hidden = true;
  resultPlaceholder.hidden = false;

  dropZone.hidden = true;
  workspace.hidden = false;
  downloadBtn.disabled = true;
  progressSection.hidden = false;
  setProgress(0, 'Modell wird geladen …');

  try {
    resultBlob = await removeBackground(file, {
      model: modelSelect.value,
      output: { format: 'image/png' },
      progress: (key, current, total) => {
        const percent = total > 0 ? Math.round((current / total) * 100) : 0;
        const stage = key.startsWith('fetch') ? 'Modell wird geladen' : 'Bild wird verarbeitet';
        setProgress(percent, `${stage} … ${percent} %`);
      },
    });

    resultUrl = URL.createObjectURL(resultBlob);
    resultImg.src = resultUrl;
    resultImg.hidden = false;
    resultPlaceholder.hidden = true;
    progressSection.hidden = true;
    downloadBtn.disabled = false;
  } catch (error) {
    console.error(error);
    showError(`Verarbeitung fehlgeschlagen: ${error.message}. Bei stark eingeschränktem Netzwerk kann das Laden des Modells (~40 MB) fehlschlagen.`);
  } finally {
    processing = false;
  }
}

function setProgress(percent, label) {
  progressBar.style.width = `${percent}%`;
  progressLabel.textContent = label;
}
