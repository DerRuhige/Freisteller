import { removeBackground } from '@imgly/background-removal';
import './style.css';

const $ = (id) => document.getElementById(id);

const dropZone = $('drop-zone');
const fileInput = $('file-input');
const errorBox = $('error-box');
const workspace = $('workspace');

const originalImg = $('original-img');
const resultImg = $('result-img');
const resultFrame = $('result-frame');
const resultPlaceholder = $('result-placeholder');

const progressSection = $('progress-section');
const progressBar = $('progress-bar');
const progressLabel = $('progress-label');

const modelSelect = $('model-select');
const deviceSelect = $('device-select');
const settingsHint = $('settings-hint');

const adjustFieldset = $('adjust-fieldset');
const bgRadios = document.querySelectorAll('input[name="bg-mode"]');
const swatches = document.querySelectorAll('.swatch');
const colorPicker = $('color-picker');
const formatSelect = $('format-select');
const qualityControl = $('quality-control');
const qualityRange = $('quality-range');
const qualityValue = $('quality-value');
const sizeSelect = $('size-select');
const outputMeta = $('output-meta');

const downloadBtn = $('download-btn');
const resetBtn = $('reset-btn');

let originalUrl = null;
let rawCutoutBlob = null;
let rawCutoutUrl = null;
const cutoutImage = new Image();
let cutoutReady = false;

let renderUrl = null;
let exportBlob = null;
let pickedColor = colorPicker.value;
let fileName = 'bild';
let processing = false;
let renderTimer = null;

const MIME = { png: 'image/png', webp: 'image/webp', jpeg: 'image/jpeg' };
const EXT = { png: 'png', webp: 'webp', jpeg: 'jpg' };

dropZone.addEventListener('click', () => {
  if (!processing) fileInput.click();
});

dropZone.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && !processing) {
    e.preventDefault();
    fileInput.click();
  }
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
  if (!exportBlob) return;
  const url = URL.createObjectURL(exportBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `freisteller-${fileName}.${EXT[formatSelect.value]}`;
  link.click();
  URL.revokeObjectURL(url);
});

modelSelect.addEventListener('change', updateSettingsHint);
deviceSelect.addEventListener('change', updateSettingsHint);
updateSettingsHint();

bgRadios.forEach((radio) => {
  radio.addEventListener('change', () => {
    updateSwatchActive();
    scheduleRender();
  });
});

swatches.forEach((swatch) => {
  swatch.addEventListener('click', () => {
    pickedColor = swatch.dataset.color;
    setBgMode('color');
    updateSwatchActive();
    scheduleRender();
  });
});

colorPicker.addEventListener('input', () => {
  pickedColor = colorPicker.value;
  setBgMode('color');
  updateSwatchActive();
  scheduleRender();
});

formatSelect.addEventListener('change', () => {
  qualityControl.hidden = formatSelect.value === 'png';
  updateSwatchActive();
  scheduleRender();
});

qualityRange.addEventListener('input', () => {
  qualityValue.textContent = `${Math.round(qualityRange.value * 100)} %`;
  scheduleRender();
});

sizeSelect.addEventListener('change', scheduleRender);

function updateSettingsHint() {
  const model = modelSelect.value === 'small' ? 'Klein' : 'Mittel';
  const device = deviceSelect.value === 'gpu' ? 'GPU' : 'CPU';
  settingsHint.textContent = `${model} · ${device}`;
}

function setBgMode(mode) {
  document.querySelector(`input[name="bg-mode"][value="${mode}"]`).checked = true;
}

function bgMode() {
  return document.querySelector('input[name="bg-mode"]:checked').value;
}

function updateSwatchActive() {
  swatches.forEach((swatch) => {
    swatch.classList.toggle('active', bgMode() === 'color' && swatch.dataset.color === pickedColor);
  });
}

function scheduleRender() {
  if (processing || !cutoutReady) return;
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 120);
}

async function render() {
  if (!cutoutReady) return;
  const format = formatSelect.value;
  const fillBackground = bgMode() === 'color' || format === 'jpeg';

  let width = cutoutImage.naturalWidth;
  let height = cutoutImage.naturalHeight;
  const maxDim = sizeSelect.value;
  if (maxDim !== 'original') {
    const scale = Math.min(1, Number(maxDim) / Math.max(width, height));
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (fillBackground) {
    ctx.fillStyle = bgMode() === 'color' ? pickedColor : '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(cutoutImage, 0, 0, width, height);

  const quality = format === 'png' ? undefined : Number(qualityRange.value);
  exportBlob = await new Promise((resolve) => canvas.toBlob(resolve, MIME[format], quality));

  if (renderUrl) URL.revokeObjectURL(renderUrl);
  renderUrl = URL.createObjectURL(exportBlob);
  resultImg.src = renderUrl;
  resultFrame.classList.toggle('checkered', !fillBackground);

  const sizeKb = exportBlob.size > 1024 * 1024
    ? `${(exportBlob.size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.round(exportBlob.size / 1024)} KB`;
  outputMeta.textContent = `${width} × ${height} px · ${format.toUpperCase()} · ${sizeKb}`;
}

async function processFile(file) {
  if (!file.type.startsWith('image/')) {
    showError('Bitte wähle eine Bilddatei (PNG, JPG oder WebP).');
    return;
  }
  processing = true;
  errorBox.hidden = true;
  cutoutReady = false;
  exportBlob = null;
  fileName = file.name.replace(/\.[^.]+$/, '');

  if (originalUrl) URL.revokeObjectURL(originalUrl);
  originalUrl = URL.createObjectURL(file);
  originalImg.src = originalUrl;

  resultImg.hidden = true;
  resultImg.removeAttribute('src');
  resultPlaceholder.hidden = false;
  adjustFieldset.disabled = true;
  downloadBtn.disabled = true;
  progressSection.hidden = false;
  setProgress(0, 'KI-Modell wird geladen …');

  workspace.hidden = false;
  workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });

  try {
    rawCutoutBlob = await removeBackground(file, {
      model: modelSelect.value,
      device: deviceSelect.value,
      output: { format: 'image/png' },
      progress: (key, current, total) => {
        const percent = total > 0 ? Math.round((current / total) * 100) : 0;
        const stage = key.startsWith('fetch') ? 'Modell wird geladen' : 'Motiv wird freigestellt';
        setProgress(percent, `${stage} … ${percent} %`);
      },
    });

    if (rawCutoutUrl) URL.revokeObjectURL(rawCutoutUrl);
    rawCutoutUrl = URL.createObjectURL(rawCutoutBlob);
    await new Promise((resolve, reject) => {
      cutoutImage.onload = resolve;
      cutoutImage.onerror = () => reject(new Error('Ergebnis konnte nicht geladen werden.'));
      cutoutImage.src = rawCutoutUrl;
    });
    cutoutReady = true;

    resultPlaceholder.hidden = true;
    resultImg.hidden = false;
    adjustFieldset.disabled = false;
    qualityControl.hidden = formatSelect.value === 'png';
    updateSwatchActive();

    await render();
    progressSection.hidden = true;
    downloadBtn.disabled = false;
  } catch (error) {
    console.error(error);
    showError(`Freistellen fehlgeschlagen: ${error.message}. Beim ersten Einsatz muss das Modell (~45–90 MB) geladen werden – prüfe bei Problemen deine Verbindung oder wechsle auf CPU.`);
  } finally {
    processing = false;
  }
}

function reset() {
  if (processing) return;
  if (originalUrl) URL.revokeObjectURL(originalUrl);
  if (rawCutoutUrl) URL.revokeObjectURL(rawCutoutUrl);
  if (renderUrl) URL.revokeObjectURL(renderUrl);
  originalUrl = null;
  rawCutoutBlob = null;
  rawCutoutUrl = null;
  renderUrl = null;
  exportBlob = null;
  cutoutReady = false;
  fileInput.value = '';
  workspace.hidden = true;
  errorBox.hidden = true;
  downloadBtn.disabled = true;
}
