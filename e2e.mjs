import { chromium } from 'playwright';  // Browser: PLAYWRIGHT-Executables müssen installiert sein (npx playwright install chromium)
import { spawn } from 'node:child_process';

const serve = spawn('npx', ['-y', 'serve', '-l', '4174', 'dist'], { cwd: process.cwd(), stdio: 'ignore' });
await new Promise(r => setTimeout(r, 3500));

const browser = await chromium.launch({ executablePath: '/home/appuser/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell' });
const page = await browser.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));

await page.goto('http://localhost:4174/', { waitUntil: 'networkidle' });

await page.selectOption('#model-select', 'small');
await page.selectOption('#device-select', 'cpu');

await page.evaluate(async () => {
  const canvas = document.createElement('canvas');
  canvas.width = 480; canvas.height = 360;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 480, 360);
  grad.addColorStop(0, '#2244aa'); grad.addColorStop(1, '#88bbff');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 480, 360);
  ctx.fillStyle = '#ffcc00';
  ctx.beginPath(); ctx.arc(240, 180, 110, 0, Math.PI * 2); ctx.fill();
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], 'testbild.png', { type: 'image/png' });
  const dt = new DataTransfer();
  dt.items.add(file);
  const input = document.getElementById('file-input');
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
});

const outcome = await Promise.race([
  page.waitForSelector('#result-img:not([hidden])', { timeout: 420000 }).then(() => 'ERGEBNIS ANGEZEIGT'),
  page.waitForSelector('#error-box:not([hidden])', { timeout: 420000 }).then(async () => 'FEHLER-BOX: ' + await page.textContent('#error-box')),
]).catch(e => 'TIMEOUT: ' + e.message);

const meta = await page.textContent('#output-meta').catch(() => '-');
const progress = await page.textContent('#progress-label').catch(() => '-');
await page.screenshot({ path: '/tmp/result-page.png', fullPage: true }).catch(() => {});
console.log('Outcome:', outcome);
console.log('Meta:', meta, '| Progress:', progress);
console.log('Console-Errors:', errors.length ? errors.slice(0, 8).join('\n---\n') : 'keine');

await browser.close();
serve.kill();
process.exit(0);
