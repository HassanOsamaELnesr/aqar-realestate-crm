// Tiny static server with SPA fallback for local screenshots: node scripts/serve.mjs <dir> <port> [base]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
const [dir = 'web/dist/web/browser', port = '4300', base = '/'] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.startsWith(base)) p = '/' + p.slice(base.length);
  let file = join(dir, p);
  try { if (!(await stat(file)).isFile()) throw 0; } catch { file = join(dir, 'index.html'); }
  try {
    const body = await readFile(file);
    const zip = /gzip/.test(req.headers['accept-encoding'] ?? '') && /\.(html|js|css|svg|json)$/.test(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', ...(zip ? { 'content-encoding': 'gzip' } : {}) });
    res.end(zip ? gzipSync(body) : body);
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(Number(port), () => console.log(`serving ${dir} on http://localhost:${port}${base}`));
