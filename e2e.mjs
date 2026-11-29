import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const serve = spawn('npx', ['-y', 'serve', '-l', '4174', 'dist'], { cwd: process.cwd(), stdio: 'ignore' });
await new Promise(r => setTimeout(r, 3500));

const browser = await chromium.launch({
  executablePath: '/home/appuser/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell',
});
const page = await browser.newPage({ viewport: { width: 1280, height: 1600 } });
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

console.log('Outcome:', outcome);
console.log('Meta initial:', await page.textContent('#output-meta'));

let maskOutcome = 'übersprungen';
if (outcome === 'ERGEBNIS ANGEZEIGT') {
  await page.locator('#result-img').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.click('input[name="mask-mode"][value="remove"]');
  const overlayVisible = await page.isVisible('#mask-overlay');
  const box = await page.locator('#result-img').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 0; i < 12; i++) await page.mouse.move(cx + i * 6, cy + i * 3);
  await page.mouse.up();
  await page.waitForTimeout(600);
  const metaAfterRemove = await page.textContent('#output-meta');
  await page.screenshot({ path: '/tmp/result-masked.png', fullPage: false });

  await page.click('input[name="mask-mode"][value="keep"]');
  await page.waitForTimeout(200);
  const box2 = await page.locator('#result-img').boundingBox();
  await page.mouse.move(box2.x + 10, box2.y + 10);
  await page.mouse.down();
  for (let i = 0; i < 10; i++) await page.mouse.move(box2.x + 10 + i * 8, box2.y + 10);
  await page.mouse.up();
  await page.waitForTimeout(600);
  const metaAfterKeep = await page.textContent('#output-meta');

  await page.click('#undo-btn');
  await page.waitForTimeout(600);
  const metaAfterUndo = await page.textContent('#output-meta');

  maskOutcome = `overlay=${overlayVisible}, nach Wegmachen: ${metaAfterRemove} · nach Behalten: ${metaAfterKeep} · nach Undo: ${metaAfterUndo}`;
}
console.log('Maskierung:', maskOutcome);
console.log('Console-Errors:', errors.length ? errors.slice(0, 8).join('\n---\n') : 'keine');

await browser.close();
serve.kill();
process.exit(errors.length ? 1 : 0);
