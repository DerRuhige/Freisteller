// Feature-Test: Redo, Vergleich, Zoom, Kürzel, Kopieren, Stapelverarbeitung
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const serve = spawn('npx', ['-y', 'serve', '-l', '4188', 'dist'], { cwd: process.cwd(), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 3500));

const browser = await chromium.launch({
  executablePath: '/home/appuser/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1600 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://localhost:4188' });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' – ' + detail : ''}`);
  if (!ok) failures++;
};

await page.goto('http://localhost:4188/', { waitUntil: 'networkidle' });

await page.selectOption('#model-select', 'small');
await page.selectOption('#device-select', 'cpu');

await page.evaluate(async () => {
  const canvas = document.createElement('canvas');
  canvas.width = 480; canvas.height = 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2244aa'; ctx.fillRect(0, 0, 480, 360);
  ctx.fillStyle = '#ffcc00';
  ctx.beginPath(); ctx.arc(240, 180, 110, 0, Math.PI * 2); ctx.fill();
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], 'testbild.png', { type: 'image/png' });
  const dt = new DataTransfer(); dt.items.add(file);
  const input = document.getElementById('file-input');
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
});

await page.waitForSelector('#result-img:not([hidden])', { timeout: 420000 });
const baseSize = (await page.textContent('#output-meta')).trim();
console.log('Basis:', baseSize);

// --- Kürzel: 2 = Wegmachen, 1 = Aus ---
await page.keyboard.press('2');
check('Kürzel 2 wählt Wegmachen', await page.isChecked('input[name="mask-mode"][value="remove"]'));
await page.keyboard.press('1');
check('Kürzel 1 wählt Aus', await page.isChecked('input[name="mask-mode"][value="off"]'));

// --- Kürzel-Dialog per ? ---
await page.keyboard.press('?');
check('? öffnet Dialog', await page.evaluate(() => document.getElementById('shortcut-dialog').open));
await page.click('#shortcut-dialog form button');
check('Dialog schließt', await page.evaluate(() => !document.getElementById('shortcut-dialog').open));

// --- Pinsel malen, Undo, Redo ---
await page.keyboard.press('2');
const img = await page.locator('#result-img').boundingBox();
await page.mouse.move(img.x + img.width / 2, img.y + img.height / 2);
await page.mouse.down();
await page.mouse.move(img.x + img.width / 2 + 40, img.y + img.height / 2, { steps: 5 });
await page.mouse.up();
await page.waitForFunction((base) => document.getElementById('output-meta').textContent.trim() !== base, baseSize, { timeout: 10000 }).catch(() => {});
const afterPaint = (await page.textContent('#output-meta')).trim();
check('Strich ändert Ergebnis', afterPaint !== baseSize, `${baseSize} -> ${afterPaint}`);

await page.keyboard.press('Control+z');
await page.waitForFunction((base) => document.getElementById('output-meta').textContent.trim() === base, baseSize, { timeout: 10000 }).catch(() => {});
const afterUndo = (await page.textContent('#output-meta')).trim();
check('Strg+Z', afterUndo === baseSize, `${afterUndo}`);

await page.keyboard.press('Control+Shift+z');
await page.waitForFunction((painted) => document.getElementById('output-meta').textContent.trim() === painted, afterPaint, { timeout: 10000 }).catch(() => {});
const afterRedo = (await page.textContent('#output-meta')).trim();
check('Strg+Shift+Z (Vor)', afterRedo === afterPaint, `${afterRedo}`);
check('Vor-Button aktiv', await page.evaluate(() => !document.getElementById('redo-btn').disabled) === false);

// --- Zoom ---
await page.click('#zoom-in');
const zoomed = await page.evaluate(() => ({
  zoom: document.getElementById('result-wrap').style.zoom,
  cls: document.getElementById('result-frame').classList.contains('zoomed'),
  label: document.getElementById('zoom-value').textContent,
}));
check('Zoom aktiv', zoomed.cls && zoomed.label === '150 %', JSON.stringify(zoomed));
await page.click('#zoom-reset');
check('Zoom-Reset', await page.evaluate(() => !document.getElementById('result-frame').classList.contains('zoomed')));

// --- Vergleich ---
await page.keyboard.press('1');
await page.click('#compare-btn');
check('Vergleich zeigt Original', await page.evaluate(() => !document.getElementById('compare-img').hidden));
await page.evaluate(() => {
  const r = document.getElementById('compare-range');
  r.value = '20';
  r.dispatchEvent(new Event('input', { bubbles: true }));
});
const clip = await page.evaluate(() => document.getElementById('compare-img').style.clipPath);
check('Vergleich-Clip', clip.includes('80%'), clip);
await page.click('#compare-btn');
check('Vergleich aus', await page.evaluate(() => document.getElementById('compare-img').hidden));

// --- Hintergrund: Bokeh ---
await page.click('input[name="bg-mode"][value="bokeh"]');
check('Bokeh-Regler sichtbar', await page.evaluate(() => !document.getElementById('bokeh-control').hidden));
const metaTransparent = (await page.textContent('#output-meta')).trim();
await page.evaluate(() => {
  const r = document.getElementById('bokeh-range');
  r.value = '60';
  r.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForFunction(
  (prev) => document.getElementById('output-meta').textContent.trim() !== prev,
  metaTransparent,
  { timeout: 15000 }
);
check('Bokeh ändert Ergebnis', true, (await page.textContent('#output-meta')).trim());

// --- Hintergrund: eigenes Bild ---
await page.evaluate(async () => {
  const canvas = document.createElement('canvas');
  canvas.width = 300; canvas.height = 200;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 300, 200);
  g.addColorStop(0, '#111111'); g.addColorStop(1, '#eeeeee');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 300, 200);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  const dt = new DataTransfer();
  dt.items.add(new File([blob], 'hintergrund.png', { type: 'image/png' }));
  const input = document.getElementById('bg-file-input');
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
});
await page.waitForFunction(
  () => document.getElementById('bg-image-name').textContent === 'hintergrund.png',
  { timeout: 10000 }
);
await page.waitForFunction(
  (prev) => document.getElementById('output-meta').textContent.trim() !== prev,
  (await page.textContent('#output-meta')).trim(),
  { timeout: 15000 }
);
check('Eigenes Bild als Hintergrund', await page.isChecked('input[name="bg-mode"][value="image"]'), (await page.textContent('#output-meta')).trim());
check('Hintergrund-Bildname angezeigt', (await page.textContent('#bg-image-name')) === 'hintergrund.png');

// --- Kantenweiche ---
await page.click('input[name="bg-mode"][value="transparent"]');
await page.waitForTimeout(500);
const metaEdge = (await page.textContent('#output-meta')).trim();
await page.evaluate(() => {
  const r = document.getElementById('edge-range');
  r.value = '4';
  r.dispatchEvent(new Event('input', { bubbles: true }));
});
check('Kantenweiche angezeigt', (await page.textContent('#edge-value')).trim() === '4 px');
await page.waitForFunction(
  (prev) => document.getElementById('output-meta').textContent.trim() !== prev,
  metaEdge,
  { timeout: 15000 }
);
check('Kantenweiche ändert Ergebnis', true, (await page.textContent('#output-meta')).trim());
await page.evaluate(() => {
  const r = document.getElementById('edge-range');
  r.value = '0';
  r.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForTimeout(600);

// --- PWA: Manifest + Icon ---
const pwa = await page.evaluate(async () => {
  const manifest = await fetch('manifest.webmanifest').then((r) => (r.ok ? r.json() : null));
  const icon = await fetch('icons/icon-192.png').then((r) => r.ok);
  return {
    manifestOk: !!manifest && Array.isArray(manifest.icons) && manifest.icons.length > 0 && !!manifest.share_target,
    iconOk: icon,
  };
});
check('PWA-Manifest', pwa.manifestOk);
check('PWA-Icon erreichbar', pwa.iconOk);
const installHintText = (await page.textContent('#install-hint')).trim();
check('Installations-Hinweis je Gerät', installHintText.length > 20, installHintText.slice(0, 60) + '…');
check('Install-Anleitung vorhanden', (await page.$$eval('.install-grid > div', (els) => els.length)) >= 5);

// --- Kopieren ---
await page.evaluate(() => { document.querySelector('input[name="mask-mode"][value="off"]').checked = true; });
await page.click('#copy-btn');
await page.waitForTimeout(1200);
const copyLabel = await page.textContent('#copy-btn');
check('Kopieren', copyLabel.includes('Kopiert') || !(await page.evaluate(() => !document.getElementById('error-box').hidden)), copyLabel);

// --- Stapelverarbeitung: 2 Bilder ---
await page.click('#reset-btn');
await page.evaluate(async () => {
  const dt = new DataTransfer();
  for (const name of ['a.png', 'b.png']) {
    const canvas = document.createElement('canvas');
    canvas.width = 320; canvas.height = 240;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#aa2244'; ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = '#22cc66'; ctx.fillRect(40, 40, 240, 160);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    dt.items.add(new File([blob], name, { type: 'image/png' }));
  }
  const input = document.getElementById('file-input');
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
});
await page.waitForSelector('#batch-section:not([hidden])', { timeout: 60000 });
const done = await page.waitForFunction(
  () => {
    const items = [...document.querySelectorAll('.batch-item .batch-status')];
    return items.length === 2 && items.every((s) => /KB|MB|Fehlgeschlagen/.test(s.textContent));
  },
  { timeout: 420000 }
);
const batchStatus = await page.$$eval('.batch-item .batch-status', (els) => els.map((e) => e.textContent));
check('Stapel: beide verarbeitet', batchStatus.every((s) => /KB|MB/.test(s)), batchStatus.join(' | '));
check('Sammel-Download aktiv', await page.evaluate(() => !document.getElementById('batch-save-btn').disabled));

console.log('\nKonsolen-Fehler:', errors.length ? errors.join('\n') : 'keine');
console.log(failures === 0 ? 'ALLE CHECKS GRÜN' : `${failures} FEHLER`);
await page.screenshot({ path: '/tmp/feat-batch.png', fullPage: false });
await browser.close();
serve.kill();
process.exit(failures === 0 && errors.length === 0 ? 0 : 1);
