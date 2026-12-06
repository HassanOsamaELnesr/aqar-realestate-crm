// Renders the brand assets (OG image, README banner, PNG favicons) from HTML: node scripts/brand/make.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url).pathname;
const font = (p) => 'data:font/woff2;base64,' + readFileSync(root + 'web/node_modules/@fontsource/' + p).toString('base64');
const shot = (p) => 'data:image/png;base64,' + readFileSync(root + 'docs/screenshots/' + p).toString('base64');
const css = `
@font-face{font-family:Archivo;font-weight:400;src:url(${font('archivo/files/archivo-latin-400-normal.woff2')})}
@font-face{font-family:Archivo;font-weight:600;src:url(${font('archivo/files/archivo-latin-600-normal.woff2')})}
@font-face{font-family:Plex;font-weight:600;src:url(${font('ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2')})}
*{margin:0;box-sizing:border-box}body{background:#eeecea;color:#2b2a29;font-family:Archivo}
.mark{width:64px;height:64px}
`;
const mark = (bg = '#4f5e48', fg = '#fff') => `<svg class="mark" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${bg}"/><path d="M9 26V14.5a7 7 0 0 1 14 0V26h-4.5v-10a2.5 2.5 0 0 0-5 0v10z" fill="${fg}"/><rect x="6" y="25" width="20" height="2" rx="1" fill="${fg}"/></svg>`;
const hero = (w, h, img) => `<html><head><style>${css}
.wrap{width:${w}px;height:${h}px;display:grid;grid-template-columns:1fr 1.15fr;overflow:hidden;position:relative}
.l{padding:${h * 0.11}px ${w * 0.045}px;display:flex;flex-direction:column;justify-content:space-between}
.brand{display:flex;align-items:center;gap:16px;font-size:34px;font-weight:600;letter-spacing:-.02em}
.ar{font-family:Plex;font-size:34px;color:#615d59}
h1{font-weight:400;font-size:${h * 0.115}px;line-height:1;letter-spacing:-.035em}
p{font-size:${h * 0.036}px;color:#615d59;margin-top:18px;max-width:30ch;line-height:1.35}
.tag{font-size:${h * 0.03}px;color:#4f5e48;font-weight:600}
.r{background:#cdc3b6;position:relative}
.r img{position:absolute;left:${w * 0.04}px;top:${h * 0.12}px;width:${w * 0.62}px;border-radius:10px;box-shadow:0 24px 60px -12px rgba(32,30,28,.35)}
</style></head><body><div class="wrap"><div class="l">
<div class="brand">${mark()}<span>Aqar</span><span class="ar">عقار</span></div>
<div><h1>Every enquiry<br>gets an answer.</h1><p>The Arabic-first CRM for Egyptian real-estate brokerages.</p></div>
<div class="tag">Leads · Listings · WhatsApp follow-up · Viewings · Pipeline</div>
</div><div class="r"><img src="${shot(img)}"></div></div></body></html>`;
const icon = (s) => `<html><head><style>body{margin:0;background:transparent}svg{width:${s}px;height:${s}px;display:block}</style></head><body>${mark().replace('class="mark"', '')}</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
async function render(html, w, h, out, transparent = false) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out, omitBackground: transparent });
}
await render(hero(1200, 630, 'pipeline-desktop-light-en.png'), 1200, 630, root + 'web/public/og.png');
await render(hero(1600, 640, 'overview-desktop-light-en.png'), 1600, 640, root + 'docs/banner.png');
await render(icon(32), 32, 32, root + 'web/public/favicon-32.png', true);
await render(icon(180), 180, 180, root + 'web/public/apple-touch-icon.png', true);
await render(icon(512), 512, 512, root + 'web/public/icon-512.png', true);
await browser.close();
console.log('brand assets written');
