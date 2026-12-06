// Screenshot every key screen: node scripts/shoot.mjs <baseUrl> <outDir> [filter]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdir } from 'node:fs/promises';
const [base = 'http://localhost:4300/', out = 'shots', filter = ''] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const sizes = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, mobile: { width: 390, height: 844 } };
const pages = [
  { name: 'landing', path: '', full: true },
  { name: 'login', path: 'login' },
  { name: 'overview', path: 'app', auth: true, full: true },
  { name: 'pipeline', path: 'app/pipeline', auth: true },
  { name: 'leads', path: 'app/leads', auth: true },
  { name: 'lead', path: 'app/leads/ld7', auth: true },
  { name: 'listings', path: 'app/listings', auth: true },
  { name: 'viewings', path: 'app/viewings', auth: true },
  { name: 'team', path: 'app/team', auth: true },
  { name: 'settings', path: 'app/settings', auth: true, full: true },
  { name: 'portal', path: 'listings' },
  { name: 'onboarding', path: 'onboarding', auth: true },
  { name: 'notfound', path: 'nope' },
];
const combos = [];
for (const [sz] of Object.entries(sizes)) for (const theme of ['light', 'dark']) for (const lang of ['en', 'ar']) combos.push({ sz, theme, lang });
const browser = await chromium.launch();
for (const c of combos) {
  const tag = `${c.sz}-${c.theme}-${c.lang}`;
  if (filter && !tag.includes(filter.split(':')[0])) continue;
  const ctx = await browser.newContext({ viewport: sizes[c.sz], deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.addInitScript(([theme, lang]) => {
    localStorage.setItem('aqar.theme', theme);
    localStorage.setItem('aqar.lang', lang);
    localStorage.setItem('aqar.session', JSON.stringify({ token: 'mock.u1', user: { id: 'u1', name: 'Nour El-Sherif', nameAr: 'نور الشريف', email: 'demo@demo.com', phone: '201001112233', role: 'admin', avatarHue: 152, title: 'Founder', active: true, joinedAt: '2024-01-01' } }));
  }, [c.theme, c.lang]);
  const page = await ctx.newPage();
  for (const p of pages) {
    if (filter.includes(':') && !filter.split(':')[1].split(',').includes(p.name)) continue;
    await page.goto(base + p.path, { waitUntil: 'networkidle' });
    if (p.full) await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${p.name}-${tag}.png`, fullPage: !!p.full && c.sz !== 'x' });
  }
  await ctx.close();
}
await browser.close();
console.log('done');
