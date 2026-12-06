// Smoke test of the main flows against a served build: node e2e/smoke.cjs (serve with: node ../scripts/serve.mjs dist/pages/browser 4400 /aqar-realestate-crm/)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'ar']) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript((l) => localStorage.setItem('aqar.lang', l), lang);
    const p = await ctx.newPage();
    const errs = [];
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('pageerror', (e) => errs.push(String(e)));
    const base = 'http://localhost:4400/aqar-realestate-crm/';
    await p.goto(base, { waitUntil: 'networkidle' });
    await p.click('.lc-btn'); await p.waitForTimeout(300);
    const badge = await p.textContent('.lc-head .badge');
    await p.goto(base + 'listings', { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    await p.click('.unit .btn-primary');
    await p.fill('input[formcontrolname=name]', 'Test Buyer');
    await p.fill('input[formcontrolname=phone]', '0100 123 4567');
    await p.click('form.enq button[type=submit]');
    await p.waitForSelector('.sent', { timeout: 5000 });
    // log in and find the captured lead
    await p.goto(base + 'login', { waitUntil: 'networkidle' });
    await p.click('form button[type=submit]');
    await p.waitForURL(/\/app$/, { timeout: 8000 });
    await p.goto(base + 'app/leads', { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    const found = await p.locator('text=Test Buyer').count();
    // pipeline move via keyboard select
    await p.goto(base + 'app/pipeline', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    const first = p.locator('.lead-card').first();
    const name = await first.locator('.name').textContent();
    await first.locator('select').selectOption('negotiation'); await p.waitForTimeout(600);
    const moved = await p.locator('.s-negotiation .name', { hasText: name.trim() }).count();
    console.log(lang, { heroBadgeAfterClick: badge.trim(), leadCaptured: found > 0, movedInPipeline: moved > 0, dir: await p.getAttribute('html', 'dir'), errors: errs });
    await ctx.close();
  }
  await b.close();
})();
