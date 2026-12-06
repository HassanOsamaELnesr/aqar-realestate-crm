// Records the main flow as frames and assembles docs/flow.gif: node scripts/gif.cjs <baseUrl>
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const base = process.argv[2] || 'http://localhost:4400/aqar-realestate-crm/';
const dir = fs.mkdtempSync(require('node:os').tmpdir() + '/aqar-gif-');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => localStorage.setItem('aqar.lang', 'en'));
  const p = await ctx.newPage();
  let n = 0;
  const snap = async (hold = 1) => { for (let i = 0; i < hold; i++) await p.screenshot({ path: `${dir}/f${String(n++).padStart(3, '0')}.png` }); };
  await p.goto(base, { waitUntil: 'networkidle' }); await p.waitForTimeout(900); await snap(3);
  for (let i = 0; i < 4; i++) { await p.click('.lc-btn'); await p.waitForTimeout(450); await snap(2); }
  await p.goto(base + 'login', { waitUntil: 'networkidle' }); await p.waitForTimeout(500); await snap(2);
  await p.click('form button[type=submit]'); await p.waitForURL(/\/app$/); await p.waitForTimeout(1200); await snap(3);
  await p.goto(base + 'app/pipeline', { waitUntil: 'networkidle' }); await p.waitForTimeout(900); await snap(2);
  const card = p.locator('.lead-card').first(); const box = await card.boundingBox();
  const target = await p.locator('.s-contacted .list').boundingBox();
  await p.mouse.move(box.x + 60, box.y + 30); await p.mouse.down();
  for (let s = 1; s <= 6; s++) { await p.mouse.move(box.x + 60 + ((target.x - box.x + 40) * s) / 6, box.y + 30 + 10 * s, { steps: 3 }); await p.waitForTimeout(60); await snap(1); }
  await p.mouse.up(); await p.waitForTimeout(700); await snap(2);
  await p.locator('.s-contacted .lead-card .name').first().click(); await p.waitForTimeout(900); await snap(3);
  await p.evaluate(() => localStorage.setItem('aqar.lang', 'ar'));
  await p.goto(base + 'app', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200); await snap(3);
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '2', '-i', `${dir}/f%03d.png`, '-vf', 'scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', 'docs/flow.gif']);
  console.log('docs/flow.gif', fs.statSync('docs/flow.gif').size);
})();
