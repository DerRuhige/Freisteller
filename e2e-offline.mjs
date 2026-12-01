// Offline-Test: erster Lauf läuft unangetastet am SW vorbei, Hintergrund-Kopie
// füllt den Cache, nach Reload läuft ein zweiter Lauf komplett offline.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const serve = spawn('npx', ['-y', 'serve', '-l', '4192', 'dist'], { cwd: process.cwd(), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 3500));

const browser = await chromium.launch({
  executablePath: '/home/appuser/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1600 } });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' – ' + detail : ''}`);
  if (!ok) failures++;
};

const makeFile = (name, color) => page.evaluate(async ([n, c]) => {
  const canvas = document.createElement('canvas');
  canvas.width = 320; canvas.height = 240;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = c; ctx.fillRect(0, 0, 320, 240);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(160, 120, 80, 0, Math.PI * 2); ctx.fill();
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], n, { type: 'image/png' });
  const dt = new DataTransfer(); dt.items.add(file);
  const input = document.getElementById('file-input');
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}, [name, color]);

const state = () => page.evaluate(() => ({
  progress: document.getElementById('progress-section').hidden ? 'aus' : document.getElementById('progress-label').textContent,
  result: !document.getElementById('result-img').hidden,
  error: document.getElementById('error-box').hidden ? '' : document.getElementById('error-box').textContent,
}));

async function runAndWait(label) {
  await page.waitForSelector('#result-img:not([hidden])', { timeout: 420000 }).catch(() => {});
  const s = await state();
  check(label, s.result && !s.error, s.error ? s.error.slice(0, 120) : (await page.textContent('#output-meta')).trim());
}

await page.goto('http://localhost:4192/', { waitUntil: 'networkidle' });
await page.selectOption('#model-select', 'small');
await page.selectOption('#device-select', 'cpu');

const swState = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'kein SW-Support';
  const reg = await navigator.serviceWorker.ready;
  return reg.active ? 'aktiv' : 'kein aktiver SW';
});
check('Service Worker aktiv', swState === 'aktiv', swState);

// Lauf 1: online – Modell-Fetch läuft unberührt am SW vorbei
await makeFile('eins.png', '#2244aa');
await runAndWait('Lauf 1 (online)');

// Warten, bis die Hintergrund-Kopie die Modelldateien im Cache hat
const cacheCount = await page.evaluate(async () => {
  for (let i = 0; i < 40; i++) {
    const keys = await caches.keys();
    let count = 0;
    for (const k of keys) {
      if (!k.includes('runtime')) continue;
      const cache = await caches.open(k);
      count = (await cache.keys()).filter((r) => r.url.includes('staticimgly')).length;
    }
    if (count > 0) {
      // noch 8 s geben, damit weitere Kopien landen
      await new Promise((r) => setTimeout(r, 8000));
      let final = 0;
      for (const k of await caches.keys()) {
        if (!k.includes('runtime')) continue;
        const cache = await caches.open(k);
        final = (await cache.keys()).filter((r) => r.url.includes('staticimgly')).length;
      }
      return final;
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  return 0;
});
check('Modelldateien im Cache', cacheCount > 0, `${cacheCount} Dateien`);
await page.click('#reset-btn');

// Reload + offline
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('#drop-zone', { timeout: 30000 });
await page.selectOption('#model-select', 'small');
await page.selectOption('#device-select', 'cpu');
await context.setOffline(true);
await makeFile('zwei.png', '#aa2244');
await runAndWait('Lauf 2 (offline nach Reload)');
const err = await state();
check('Keine Fehlermeldung offline', !err.error, err.error.slice(0, 120));

console.log('\nKonsolen-Fehler:', errors.length ? errors.join('\n') : 'keine');
console.log(failures === 0 ? 'ALLE CHECKS GRÜN' : `${failures} FEHLER`);
await browser.close();
serve.kill();
process.exit(failures === 0 ? 0 : 1);
