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
const resultWrap = $('result-wrap');
const resultPlaceholder = $('result-placeholder');

const progressSection = $('progress-section');
const progressBar = $('progress-bar');
const progressLabel = $('progress-label');

const modelSelect = $('model-select');
const deviceSelect = $('device-select');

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

const edgeRange = $('edge-range');
const edgeValue = $('edge-value');
const bokehControl = $('bokeh-control');
const bokehRange = $('bokeh-range');
const bokehValue = $('bokeh-value');
const imageControl = $('image-control');
const bgImageBtn = $('bg-image-btn');
const bgFileInput = $('bg-file-input');
const bgImageName = $('bg-image-name');

const installBtn = $('install-btn');
const installHint = $('install-hint');

const maskOverlay = $('mask-overlay');
const brushCursor = $('brush-cursor');
const resultCanvas = $('result-canvas');
const resultOriginal = $('result-original');
const scissorsEl = $('progress-scissors');
const sheetDate = $('sheet-date');
const compareRow = $('compare-row');
const compareBtn = $('compare-btn');
const compareRange = $('compare-range');
const compareImg = $('compare-img');
const zoomRow = $('zoom-row');
const zoomInBtn = $('zoom-in');
const zoomOutBtn = $('zoom-out');
const zoomResetBtn = $('zoom-reset');
const zoomValue = $('zoom-value');
const maskModeRadios = document.querySelectorAll('input[name="mask-mode"]');
const brushSize = $('brush-size');
const brushSizeValue = $('brush-size-value');
const undoBtn = $('undo-btn');
const redoBtn = $('redo-btn');
const clearMaskBtn = $('clear-mask-btn');

const downloadBtn = $('download-btn');
const copyBtn = $('copy-btn');
const resetBtn = $('reset-btn');
const shortcutDialog = $('shortcut-dialog');
const batchSection = $('batch-section');
const batchList = $('batch-list');
const batchSaveBtn = $('batch-save-btn');
const batchResetBtn = $('batch-reset-btn');

const COLORS = { remove: '#ff3b30', keep: '#2fbf5f' };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((error) => {
      console.error('Service Worker nicht registriert:', error);
    });
  });
}

/* Installation als App: Hinweis passend zum Gerät zeigen; wenn der Browser
   einen Installations-Dialog anbietet (Desktop-Chrome/Edge, Android),
   geben wir einen echten Installieren-Button frei. */
let installPromptEvent = null;
const installedStandalone =
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const uaData = navigator.userAgent || '';
const isIOSDevice =
  /iPhone|iPad|iPod/i.test(uaData) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroidDevice = /Android/i.test(uaData);

if (installHint) {
  if (installedStandalone) {
    installHint.textContent =
      'Freisteller läuft gerade als installierte App – du bist komplett eingerichtet.';
  } else if (isIOSDevice) {
    installHint.textContent =
      'Du bist am iPhone/iPad: In Safari auf den Teilen-Button tippen (Quadrat mit Pfeil nach oben) und „Zum Home-Bildschirm“ wählen.';
  } else if (isAndroidDevice) {
    installHint.textContent =
      'Du bist auf dem Android-Gerät: Im Chrome-Menü (⋮) „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen – oder den Button unten benutzen.';
  } else {
    installHint.textContent =
      'Du bist am Desktop: In Chrome oder Edge rechts in der Adressleiste auf das Install-Symbol klicken – oder den Button unten benutzen, sobald er erscheint.';
  }
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPromptEvent = event;
  if (installBtn && !installedStandalone) installBtn.hidden = false;
});

installBtn?.addEventListener('click', async () => {
  if (!installPromptEvent) return;
  installPromptEvent.prompt();
  try {
    await installPromptEvent.userChoice;
  } catch {}
  installPromptEvent = null;
  installBtn.hidden = true;
});

window.addEventListener('appinstalled', () => {
  if (installBtn) installBtn.hidden = true;
  if (installHint) {
    installHint.textContent =
      'Freisteller ist installiert – du findest die App auf dem Startbildschirm bzw. im Startmenü.';
  }
});

/* Geteiltes Bild aus dem Teilen-Menü des Betriebssystems übernehmen –
   der Service Worker legt es unter /shared-image ab und leitet weiter. */
if (new URLSearchParams(location.search).has('share')) {
  history.replaceState(null, '', location.pathname);
  navigator.serviceWorker?.ready
    .then(async (registration) => {
      const cache = await caches.open('freisteller-runtime-v3');
      const response = await cache.match('/shared-image');
      if (!response) return;
      await cache.delete('/shared-image');
      const blob = await response.blob();
      if (blob.size > 0 && !batchRunning) {
        processFiles([new File([blob], 'geteilt.png', { type: blob.type || 'image/png' })]);
      }
    })
    .catch(() => {});
}

if (sheetDate) sheetDate.textContent = new Date().toLocaleDateString('de-DE');
if (window.matchMedia('(pointer: coarse)').matches) {
  brushSize.value = '60';
  brushSizeValue.textContent = '60 px';
}
const MIME = { png: 'image/png', webp: 'image/webp', jpeg: 'image/jpeg' };
const EXT = { png: 'png', webp: 'webp', jpeg: 'jpg' };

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

let removeMask = null;
let restoreMask = null;
let removeDirty = false;
let restoreDirty = false;
let undoStack = [];
let redoStack = [];
let painting = false;
let stroke = null;
let lastPaint = null;
let overlayRaf = null;
let fallen = false;
let compareActive = false;
let zoomLevel = 1;
let renderBusy = false;
let batchRunning = false;
let batchResults = [];
let renderQueued = false;
let liveRaf = null;

let bgImageUrl = null;
const bgImage = new Image();
let bgImageReady = false;
let bgImageVersion = 0;
let liveBgCache = { key: null, canvas: null };

dropZone.addEventListener('click', () => {
  if (!processing && !batchRunning) fileInput.click();
});

dropZone.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && !processing) {
    e.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) processFiles(fileInput.files);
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
  if (e.dataTransfer.files.length > 0 && !processing && !batchRunning) processFiles(e.dataTransfer.files);
});

window.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragging');
});

window.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) dropZone.classList.remove('dragging');
});

window.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragging');
  if (e.dataTransfer?.files?.length > 0 && !processing && !batchRunning) processFiles(e.dataTransfer.files);
});

window.addEventListener('paste', (e) => {
  if (processing || batchRunning) return;
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (item) {
    const file = item.getAsFile();
    if (file) processFiles([file]);
  }
});

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && cutoutReady && !processing) {
    e.preventDefault();
    if (e.shiftKey) redoMask();
    else undoMask();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && cutoutReady && !processing) {
    e.preventDefault();
    redoMask();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const onField = e.target instanceof Element && e.target.closest('input, select, textarea, dialog');
  if (onField) return;
  if (e.key === '?') {
    e.preventDefault();
    if (shortcutDialog.open) shortcutDialog.close();
    else shortcutDialog.showModal();
    return;
  }
  if (!cutoutReady || processing) return;
  if (e.key === '1' || e.key === '2' || e.key === '3') {
    setMaskMode(['off', 'remove', 'keep'][Number(e.key) - 1]);
  } else if (e.key === '[' || e.key === ']') {
    e.preventDefault();
    const next = Number(brushSize.value) + (e.key === ']' ? 5 : -5);
    brushSize.value = Math.min(120, Math.max(5, next));
    brushSize.dispatchEvent(new Event('input'));
  } else if (e.key === 'Escape') {
    setMaskMode('off');
  }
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

bgRadios.forEach((radio) => {
  radio.addEventListener('change', () => {
    if (radio.value === 'image' && radio.checked && !bgImageReady) {
      // Noch kein Hintergrundbild geladen – Dateiauswahl öffnen.
      // Wird abgebrochen, springt der Modus auf Transparent zurück.
      setBgMode('transparent');
      bgFileInput.click();
    }
    updateSwatchActive();
    scheduleRender();
  });
});

bokehRange.addEventListener('input', () => {
  bokehValue.textContent = `${bokehRange.value} %`;
  scheduleRender();
});

edgeRange.addEventListener('input', () => {
  edgeValue.textContent = `${edgeRange.value} px`;
  scheduleRender();
});

bgImageBtn.addEventListener('click', () => bgFileInput.click());

bgFileInput.addEventListener('change', () => {
  const file = bgFileInput.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  if (bgImageUrl) URL.revokeObjectURL(bgImageUrl);
  bgImageUrl = URL.createObjectURL(file);
  bgImage.onload = () => {
    bgImageReady = true;
    bgImageVersion += 1;
    bgImageName.textContent = file.name;
    setBgMode('image');
    updateSwatchActive();
    scheduleRender();
  };
  bgImage.onerror = () => {
    bgImageReady = false;
    bgImageName.textContent = 'Bild konnte nicht geladen werden';
    setBgMode('transparent');
    updateSwatchActive();
  };
  bgImage.src = bgImageUrl;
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

brushSize.addEventListener('input', () => {
  brushSizeValue.textContent = `${brushSize.value} px`;
  if (!brushCursor.hidden) {
    brushCursor.style.width = `${brushSize.value}px`;
    brushCursor.style.height = `${brushSize.value}px`;
  }
});

maskModeRadios.forEach((radio) => {
  radio.addEventListener('change', updateOverlayVisibility);
});

undoBtn.addEventListener('click', undoMask);
redoBtn.addEventListener('click', redoMask);
clearMaskBtn.addEventListener('click', clearMasks);

copyBtn.addEventListener('click', async () => {
  if (!exportBlob) return;
  copyBtn.disabled = true;
  try {
    const bitmap = await createImageBitmap(exportBlob);
    const canvas = makeCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    bitmap.close();
    const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    const label = copyBtn.textContent;
    copyBtn.textContent = 'Kopiert';
    setTimeout(() => { copyBtn.textContent = label; copyBtn.disabled = !exportBlob; }, 1500);
  } catch (error) {
    console.error(error);
    showError('Kopieren nicht möglich – dein Browser blockiert den Zugriff auf die Zwischenablage. Nutze stattdessen „Datei speichern“.');
    copyBtn.disabled = !exportBlob;
  }
});
window.addEventListener('resize', () => drawOverlay());

maskOverlay.addEventListener('pointerdown', (e) => {
  if (maskMode() === 'off' || !cutoutReady || processing) return;
  e.preventDefault();
  maskOverlay.setPointerCapture(e.pointerId);
  painting = true;
  updateOverlayVisibility();
  stroke = maskMode();
  const targetMask = stroke === 'remove' ? removeMask : restoreMask;
  pushUndo({
    target: stroke,
    data: targetMask.getContext('2d').getImageData(0, 0, targetMask.width, targetMask.height),
  });
  lastPaint = null;
  paintAt(e);
});

maskOverlay.addEventListener('pointermove', (e) => {
  updateBrushCursor(e);
  if (!painting) return;
  paintAt(e);
});

maskOverlay.addEventListener('pointerleave', () => {
  brushCursor.hidden = true;
});

const stopPainting = () => {
  if (!painting) return;
  painting = false;
  stroke = null;
  lastPaint = null;
  drawOverlay();
  updateOverlayVisibility();
  render();
};

maskOverlay.addEventListener('pointerup', stopPainting);
maskOverlay.addEventListener('pointercancel', stopPainting);

function maskMode() {
  return document.querySelector('input[name="mask-mode"]:checked').value;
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
  if (bokehControl) bokehControl.hidden = bgMode() !== 'bokeh';
  if (imageControl) imageControl.hidden = bgMode() !== 'image';
}

function setMaskMode(mode) {
  const radio = document.querySelector(`input[name="mask-mode"][value="${mode}"]`);
  if (!radio) return;
  radio.checked = true;
  if (mode !== 'off') compareActive = false;
  updateOverlayVisibility();
}

compareBtn.addEventListener('click', () => {
  if (!cutoutReady) return;
  compareActive = !compareActive;
  updateOverlayVisibility();
});

compareRange.addEventListener('input', updateCompare);

function updateOverlayVisibility() {
  const active = cutoutReady && maskMode() !== 'off';
  maskOverlay.hidden = !active;
  zoomRow.hidden = !cutoutReady;
  if (!active) brushCursor.hidden = true;
  resultFrame.classList.toggle('paintable', active);
  resultFrame.classList.toggle('painting', active && painting);
  if (active) {
    if (!resultOriginal.getAttribute('src')) resultOriginal.src = originalUrl;
    resultOriginal.hidden = !(active && painting);
  } else if (fallen) {
    resultOriginal.hidden = true;
  }
  updateCompare();
}

function updateCompare() {
  const show = compareActive && cutoutReady && !painting && maskMode() === 'off';
  compareBtn.setAttribute('aria-pressed', String(compareActive));
  compareBtn.textContent = compareActive ? 'Vergleich an' : 'Vergleichen';
  compareRange.disabled = !compareActive;
  compareRow.hidden = !cutoutReady;
  if (!show) {
    compareImg.hidden = true;
    return;
  }
  if (!compareImg.getAttribute('src')) compareImg.src = originalUrl;
  const pct = Number(compareRange.value);
  compareImg.hidden = false;
  compareImg.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
}

function updateBrushCursor(e) {
  if (maskMode() === 'off' || !cutoutReady || processing) {
    brushCursor.hidden = true;
    return;
  }
  const rect = resultImg.getBoundingClientRect();
  const zoom = parseFloat(getComputedStyle(resultWrap).zoom) || 1;
  const size = Number(brushSize.value);
  brushCursor.hidden = false;
  brushCursor.style.width = `${size}px`;
  brushCursor.style.height = `${size}px`;
  brushCursor.style.left = `${(e.clientX - rect.left) / zoom}px`;
  brushCursor.style.top = `${(e.clientY - rect.top) / zoom}px`;
}

function setZoom(next, cx, cy) {
  next = Math.min(5, Math.max(1, Math.round(next * 2) / 2));
  if (next === zoomLevel && next !== 1) return;
  const prev = zoomLevel;
  zoomLevel = next;
  resultWrap.style.zoom = zoomLevel === 1 ? '' : String(zoomLevel);
  resultFrame.classList.toggle('zoomed', zoomLevel > 1);
  if (cx !== undefined && zoomLevel > 1) {
    const rect = resultFrame.getBoundingClientRect();
    const ratio = zoomLevel / prev;
    resultFrame.scrollLeft = (resultFrame.scrollLeft + (cx - rect.left)) * ratio - (cx - rect.left);
    resultFrame.scrollTop = (resultFrame.scrollTop + (cy - rect.top)) * ratio - (cy - rect.top);
  }
  zoomValue.textContent = `${Math.round(zoomLevel * 100)} %`;
  drawOverlay();
  if (painting) scheduleLive();
}

zoomInBtn.addEventListener('click', () => {
  const rect = resultFrame.getBoundingClientRect();
  setZoom(zoomLevel + 0.5, rect.left + rect.width / 2, rect.top + rect.height / 2);
});

zoomOutBtn.addEventListener('click', () => setZoom(zoomLevel - 0.5));

zoomResetBtn.addEventListener('click', () => setZoom(1));

resultFrame.addEventListener('wheel', (e) => {
  if (!cutoutReady || processing || maskMode() === 'off') return;
  e.preventDefault();
  setZoom(zoomLevel * (e.deltaY < 0 ? 1.25 : 0.8), e.clientX, e.clientY);
}, { passive: false });

function initMasks(width, height) {
  removeMask = makeCanvas(width, height);
  restoreMask = makeCanvas(width, height);
  removeDirty = false;
  restoreDirty = false;
  undoStack = [];
  redoStack = [];
  undoBtn.disabled = true;
  redoBtn.disabled = true;
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function maskPoint(e) {
  const rect = resultImg.getBoundingClientRect();
  const scaleX = removeMask.width / rect.width;
  const scaleY = removeMask.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

function paintAt(e) {
  const point = maskPoint(e);
  const radius = (Number(brushSize.value) / 2) * (removeMask.width / resultImg.getBoundingClientRect().width);
  const target = stroke === 'remove' ? removeMask : restoreMask;
  const ctx = target.getContext('2d');
  const color = COLORS[stroke];

  const points = lastPaint ? linePoints(lastPaint, point, Math.max(1, radius * 0.35)) : [point];
  for (const p of points) drawBrush(ctx, p.x, p.y, radius, color);
  lastPaint = point;

  if (stroke === 'remove') removeDirty = true;
  else restoreDirty = true;

  scheduleOverlayDraw();
  scheduleLive();
}

function scheduleLive() {
  if (liveRaf) return;
  liveRaf = requestAnimationFrame(() => {
    liveRaf = null;
    drawLive();
  });
}

/* Hintergrund hinter das Motiv zeichnen – je nach Modus Farbe,
   weichgezeichnetes Original (Bokeh) oder eigenes Bild im Cover-Schnitt. */
function paintBackground(ctx, width, height, source) {
  const mode = bgMode();
  if (mode === 'color') {
    ctx.fillStyle = pickedColor;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  if (mode === 'bokeh') {
    const amount = Number(bokehRange.value);
    if (amount <= 0) {
      ctx.drawImage(source, 0, 0, width, height);
      return;
    }
    const base = Math.max(width, height);
    const blurPx = Math.max(1, (amount / 100) * base * 0.06);
    const margin = Math.ceil(blurPx * 2);
    ctx.save();
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    // Rand überblenden, damit der Unschärfe-Rand nicht durchscheint
    ctx.drawImage(source, -margin, -margin, width + margin * 2, height + margin * 2);
    ctx.restore();
    return;
  }
  if (mode === 'image' && bgImageReady) {
    coverDraw(ctx, bgImage, width, height);
  }
}

function coverDraw(ctx, img, width, height) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(width / iw, height / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
}

function featherFor(displayWidth, naturalWidth) {
  return Number(edgeRange.value) * (displayWidth / (naturalWidth || displayWidth));
}

/* Live-Vorschau: Bokeh/Eigenes Bild nur neu rechnen, wenn sich etwas geändert hat. */
function liveBackground(width, height) {
  const mode = bgMode();
  if (mode !== 'bokeh' && mode !== 'image') return null;
  if (mode === 'image' && !bgImageReady) return null;
  const key = `${mode}|${width}x${height}|${bokehRange.value}|${bgImageVersion}|${originalUrl}`;
  if (liveBgCache.key !== key) {
    const canvas = makeCanvas(width, height);
    paintBackground(canvas.getContext('2d'), width, height, originalImg);
    liveBgCache = { key, canvas };
  }
  return liveBgCache.canvas;
}

function drawLive() {
  if (!cutoutReady || resultImg.hidden) return;
  const rect = resultImg.getBoundingClientRect();
  const width = Math.round(rect.width);
  const height = Math.round(rect.height);
  if (!width || !height) return;
  resultCanvas.width = width;
  resultCanvas.height = height;
  const ctx = resultCanvas.getContext('2d');
  const bgCanvas = liveBackground(width, height);
  if (bgCanvas) {
    ctx.drawImage(bgCanvas, 0, 0);
  } else if (bgMode() === 'color' || formatSelect.value === 'jpeg') {
    ctx.fillStyle = bgMode() === 'color' ? pickedColor : '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  const feather = featherFor(width, cutoutImage.naturalWidth);
  if (feather > 0) ctx.filter = `blur(${feather.toFixed(1)}px)`;
  ctx.drawImage(cutoutImage, 0, 0, width, height);
  ctx.filter = 'none';
  if (removeDirty) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(removeMask, 0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (restoreDirty) {
    const kept = makeCanvas(width, height);
    const kctx = kept.getContext('2d');
    kctx.drawImage(originalImg, 0, 0, width, height);
    kctx.globalCompositeOperation = 'destination-in';
    kctx.drawImage(restoreMask, 0, 0, width, height);
    ctx.drawImage(kept, 0, 0);
  }
  resultCanvas.hidden = false;
}

function linePoints(from, to, step) {
  const points = [];
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(dist / step));
  for (let i = 1; i <= steps; i++) {
    points.push({
      x: from.x + ((to.x - from.x) * i) / steps,
      y: from.y + ((to.y - from.y) * i) / steps,
    });
  }
  return points;
}

function drawBrush(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, radius * 0.45, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function scheduleOverlayDraw() {
  if (overlayRaf) return;
  overlayRaf = requestAnimationFrame(() => {
    overlayRaf = null;
    drawOverlay();
  });
}

function drawOverlay() {
  if (!removeMask || resultImg.hidden) return;
  const rect = resultImg.getBoundingClientRect();
  const width = Math.round(rect.width);
  const height = Math.round(rect.height);
  if (!width || !height) return;
  maskOverlay.width = width;
  maskOverlay.height = height;
  const ctx = maskOverlay.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  if (!painting) return;
  ctx.globalAlpha = 0.55;
  if (removeDirty) ctx.drawImage(removeMask, 0, 0, width, height);
  if (restoreDirty) ctx.drawImage(restoreMask, 0, 0, width, height);
  ctx.globalAlpha = 1;
}


function pushUndo(entry, clearRedo = true) {
  undoStack.push(entry);
  if (undoStack.length > 5) undoStack.shift();
  undoBtn.disabled = false;
  if (clearRedo) {
    redoStack = [];
    redoBtn.disabled = true;
  }
}

function maskState(target) {
  if (target === 'keep') {
    return { target: 'keep', data: restoreMask.getContext('2d').getImageData(0, 0, restoreMask.width, restoreMask.height) };
  }
  if (target === 'remove') {
    return { target: 'remove', data: removeMask.getContext('2d').getImageData(0, 0, removeMask.width, removeMask.height) };
  }
  return {
    target: 'both',
    remove: removeMask.getContext('2d').getImageData(0, 0, removeMask.width, removeMask.height),
    restore: restoreMask.getContext('2d').getImageData(0, 0, restoreMask.width, restoreMask.height),
  };
}

function undoMask() {
  const snap = undoStack.pop();
  if (!snap) return;
  redoStack.push(maskState(snap.target));
  applySnapshot(snap);
  undoBtn.disabled = undoStack.length === 0;
  redoBtn.disabled = false;
  render();
}

function redoMask() {
  const snap = redoStack.pop();
  if (!snap) return;
  pushUndo(maskState(snap.target), false);
  applySnapshot(snap);
  redoBtn.disabled = redoStack.length === 0;
  render();
}

function applySnapshot(snap) {
  if (snap.target === 'keep') {
    restoreSnapshot(restoreMask, snap.data);
  } else if (snap.target === 'remove') {
    restoreSnapshot(removeMask, snap.data);
  } else {
    restoreSnapshot(removeMask, snap.remove);
    restoreSnapshot(restoreMask, snap.restore);
  }
}

function restoreSnapshot(canvas, data) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.putImageData(data, 0, 0);
}

function clearMasks() {
  if (!removeMask) return;
  pushUndo({
    target: 'both',
    remove: removeMask.getContext('2d').getImageData(0, 0, removeMask.width, removeMask.height),
    restore: restoreMask.getContext('2d').getImageData(0, 0, restoreMask.width, restoreMask.height),
  });
  for (const canvas of [removeMask, restoreMask]) {
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  }
  removeDirty = false;
  restoreDirty = false;
  undoBtn.disabled = undoStack.length === 0;
  render();
}

function scheduleRender() {
  if (processing || !cutoutReady) return;
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 120);
}

async function render() {
  if (!cutoutReady) return;
  if (renderBusy) {
    renderQueued = true;
    return;
  }
  renderBusy = true;
  try {
    await renderNow();
  } catch (error) {
    renderQueued = false;
    throw error;
  } finally {
    renderBusy = false;
    if (renderQueued) {
      renderQueued = false;
      render();
    }
  }
}

async function renderNow() {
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

  const eff = makeCanvas(width, height);
  const ectx = eff.getContext('2d');
  ectx.drawImage(cutoutImage, 0, 0, width, height);

  if (removeDirty) {
    ectx.globalCompositeOperation = 'destination-out';
    ectx.drawImage(removeMask, 0, 0, width, height);
    ectx.globalCompositeOperation = 'source-over';
  }
  if (restoreDirty) {
    const kept = makeCanvas(width, height);
    const kctx = kept.getContext('2d');
    kctx.drawImage(originalImg, 0, 0, width, height);
    kctx.globalCompositeOperation = 'destination-in';
    kctx.drawImage(restoreMask, 0, 0, width, height);
    ectx.drawImage(kept, 0, 0);
  }

  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (bgMode() === 'transparent') {
    if (fillBackground) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    paintBackground(ctx, width, height, originalImg);
  }
  const feather = featherFor(width, cutoutImage.naturalWidth);
  if (feather > 0) ctx.filter = `blur(${feather.toFixed(1)}px)`;
  ctx.drawImage(eff, 0, 0);
  ctx.filter = 'none';

  const quality = format === 'png' ? undefined : Number(qualityRange.value);
  exportBlob = await encodeCanvas(canvas, MIME[format], quality);
  if (!exportBlob) {
    // Ein zweiter Versuch nach einem Tick – ein einmalig klemmender
    // Codec-Aufruf soll den Render nicht dauerhaft blockieren.
    await new Promise((resolve) => setTimeout(resolve, 50));
    exportBlob = await encodeCanvas(canvas, MIME[format], quality);
  }
  if (!exportBlob) {
    throw new Error('Bildkodierung fehlgeschlagen – bitte noch einmal anpassen oder speichern.');
  }

  if (renderUrl) URL.revokeObjectURL(renderUrl);
  renderUrl = URL.createObjectURL(exportBlob);
  resultImg.src = renderUrl;
  resultCanvas.hidden = true;

  const sizeKb = exportBlob.size > 1024 * 1024
    ? `${(exportBlob.size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.round(exportBlob.size / 1024)} KB`;
  outputMeta.textContent = `${width} × ${height} px · ${format.toUpperCase()} · ${sizeKb}`;

  requestAnimationFrame(() => {
    drawOverlay();
    updateOverlayVisibility();
  });
}

async function processFiles(fileList) {
  const images = [...fileList].filter((file) => file.type.startsWith('image/'));
  if (images.length === 0) {
    showError('Bitte wähle eine Bilddatei (PNG, JPG oder WebP).');
    return;
  }
  if (images.length === 1) {
    processFile(images[0]);
    return;
  }
  await processBatch(images);
}

async function processBatch(files) {
  batchRunning = true;
  errorBox.hidden = true;
  workspace.hidden = true;
  batchSection.hidden = false;
  batchList.innerHTML = '';
  batchResults = [];
  batchSaveBtn.disabled = true;
  batchResetBtn.disabled = true;
  modelSelect.disabled = true;
  deviceSelect.disabled = true;
  batchSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  for (const file of files) {
    const li = document.createElement('li');
    li.className = 'batch-item';
    const thumb = document.createElement('img');
    thumb.alt = '';
    const info = document.createElement('div');
    info.className = 'batch-info';
    const name = document.createElement('strong');
    name.textContent = file.name;
    const status = document.createElement('span');
    status.className = 'batch-status';
    status.textContent = 'Wird freigestellt …';
    info.append(name, status);
    const dl = document.createElement('button');
    dl.type = 'button';
    dl.className = 'mini-btn batch-dl';
    dl.textContent = 'Speichern';
    dl.disabled = true;
    li.append(thumb, info, dl);
    batchList.appendChild(li);

    try {
      const cutoutBlob = await removeBackground(file, {
        model: modelSelect.value,
        device: deviceSelect.value,
        output: { format: 'image/png' },
        progress: (key, current, total) => {
          const percent = total > 0 ? Math.round((current / total) * 100) : 0;
          const stage = key.startsWith('fetch') ? 'Modell wird geladen' : 'Wird freigestellt';
          status.textContent = `${stage} … ${percent} %`;
        },
      });
      const url = URL.createObjectURL(cutoutBlob);
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Ergebnis konnte nicht geladen werden.'));
        img.src = url;
      });
      // Für Bokeh das jeweilige Original laden (weichgezeichneter Hintergrund)
      let original = null;
      if (bgMode() === 'bokeh') {
        const oUrl = URL.createObjectURL(file);
        const oImg = new Image();
        await new Promise((resolve, reject) => {
          oImg.onload = resolve;
          oImg.onerror = reject;
          oImg.src = oUrl;
        });
        original = oImg;
      }
      const blob = await composeExport(img, original);
      URL.revokeObjectURL(url);
      thumb.src = URL.createObjectURL(blob);
      const sizeKb = blob.size > 1024 * 1024
        ? `${(blob.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(blob.size / 1024)} KB`;
      status.textContent = `${img.naturalWidth} × ${img.naturalHeight} px · ${sizeKb}`;
      dl.disabled = false;
      dl.addEventListener('click', () => downloadBlob(blob, file.name));
      batchResults.push(blob);
    } catch (error) {
      console.error(error);
      status.textContent = 'Fehlgeschlagen – übersprungen';
    }
  }

  batchSaveBtn.disabled = batchResults.length === 0;
  batchResetBtn.disabled = false;
  modelSelect.disabled = false;
  deviceSelect.disabled = false;
  batchRunning = false;
}

async function composeExport(img, original = null) {
  let width = img.naturalWidth;
  let height = img.naturalHeight;
  const maxDim = sizeSelect.value;
  if (maxDim !== 'original') {
    const scale = Math.min(1, Number(maxDim) / Math.max(width, height));
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }
  const format = formatSelect.value;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (bgMode() === 'transparent') {
    if (format === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
  } else if (bgMode() === 'color') {
    ctx.fillStyle = pickedColor;
    ctx.fillRect(0, 0, width, height);
  } else {
    paintBackground(ctx, width, height, original || img);
  }
  const feather = featherFor(width, img.naturalWidth);
  if (feather > 0) ctx.filter = `blur(${feather.toFixed(1)}px)`;
  ctx.drawImage(img, 0, 0, width, height);
  ctx.filter = 'none';
  const quality = format === 'png' ? undefined : Number(qualityRange.value);
  return new Promise((resolve) => canvas.toBlob(resolve, MIME[format], quality));
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `freisteller-${name.replace(/\.[^.]+$/, '')}.${EXT[formatSelect.value]}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

batchSaveBtn.addEventListener('click', async () => {
  const blobs = [...batchResults];
  for (let i = 0; i < blobs.length; i++) {
    downloadBlob(blobs[i], `stapel-${i + 1}`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
});

batchResetBtn.addEventListener('click', () => {
  if (batchRunning) return;
  for (const li of batchList.children) {
    const thumb = li.querySelector('img');
    if (thumb?.src) URL.revokeObjectURL(thumb.src);
  }
  batchList.innerHTML = '';
  batchResults = [];
  batchSection.hidden = true;
  fileInput.value = '';
});


/* PNG/WebP/JPEG-Kodierung mit Zeitlimit: toBlob kann unter Last hängen –
   dann brechen wir ab und rendern später erneut, statt ewig zu warten. */
function encodeCanvas(canvas, mime, quality) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 4000);
    canvas.toBlob((blob) => {
      clearTimeout(timer);
      resolve(blob);
    }, mime, quality);
  });
}

async function processFile(file) {
  if (batchRunning) return;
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
  resultCanvas.hidden = true;
  resultOriginal.hidden = true;
  brushCursor.hidden = true;
  compareActive = false;
  compareImg.hidden = true;
  setZoom(1);
  resultFrame.classList.remove('cut', 'fall');
  fallen = false;
  resultPlaceholder.hidden = false;
  adjustFieldset.disabled = true;
  modelSelect.disabled = true;
  deviceSelect.disabled = true;
  downloadBtn.disabled = true;
  copyBtn.disabled = true;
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
    initMasks(cutoutImage.naturalWidth, cutoutImage.naturalHeight);
    liveBgCache = { key: null, canvas: null };

    resultPlaceholder.hidden = true;
    resultImg.hidden = false;
    adjustFieldset.disabled = false;
    qualityControl.hidden = formatSelect.value === 'png';
    updateSwatchActive();
    updateOverlayVisibility();
    copyBtn.disabled = false;

    await render();
    progressSection.hidden = true;
    downloadBtn.disabled = false;
    playFall();
  } catch (error) {
    console.error(error);
    progressSection.hidden = true;
    resultPlaceholder.hidden = true;
    const transient = /load failed|failed to fetch|networkerror|respondwith/i.test(error.message);
    const hint = transient
      ? 'Das sieht nach einer kurzzeitigen Verbindungsstörung aus – versuche es einfach noch einmal. Hilft das nicht, lade die Seite neu (Strg+Shift+R) und prüfe deine Verbindung.'
      : 'Beim ersten Einsatz muss das Modell (~44–176 MB) geladen werden – prüfe bei Problemen deine Verbindung oder wechsle auf CPU.';
    showError(`Freistellen fehlgeschlagen: ${error.message}. ${hint}`);
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } finally {
    processing = false;
    modelSelect.disabled = false;
    deviceSelect.disabled = false;
  }
}

function playFall() {
  if (fallen) return;
  fallen = true;
  if (reducedMotion.matches) return;
  resultOriginal.src = originalUrl;
  resultOriginal.hidden = false;
  resultFrame.classList.add('cut');
  setTimeout(() => {
    resultFrame.classList.add('fall');
    setTimeout(() => {
      fallen = true;
      resultFrame.classList.remove('cut', 'fall');
      updateOverlayVisibility();
    }, 800);
  }, 650);
}

function reset() {
  if (processing) return;
  fallen = false;
  compareActive = false;
  resultOriginal.hidden = true;
  compareImg.hidden = true;
  setZoom(1);
  brushCursor.hidden = true;
  resultFrame.classList.remove('cut', 'fall');
  if (originalUrl) URL.revokeObjectURL(originalUrl);
  if (rawCutoutUrl) URL.revokeObjectURL(rawCutoutUrl);
  if (renderUrl) URL.revokeObjectURL(renderUrl);
  originalUrl = null;
  rawCutoutBlob = null;
  rawCutoutUrl = null;
  renderUrl = null;
  exportBlob = null;
  cutoutReady = false;
  resultCanvas.hidden = true;
  removeMask = null;
  restoreMask = null;
  removeDirty = false;
  restoreDirty = false;
  undoStack = [];
  redoStack = [];
  undoBtn.disabled = true;
  redoBtn.disabled = true;
  compareImg.removeAttribute('src');
  fileInput.value = '';
  workspace.hidden = true;
  errorBox.hidden = true;
  downloadBtn.disabled = true;
  copyBtn.disabled = true;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function setProgress(percent, label) {
  progressBar.style.width = `${percent}%`;
  scissorsEl.style.left = `${percent}%`;
  progressLabel.textContent = label;
}
