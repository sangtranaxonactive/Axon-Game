const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
const args = process.argv.slice(2); const [mode, a, b] = args; const outDir = args[args.length - 1];
srv.listen(0, async () => {
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/sheet.html?expr=1`);
  await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const el = await page.$('#stage');
  fs.mkdirSync(outDir, { recursive: true });
  const times = mode === 'test' ? a.split(',').map(Number) : null;
  const list = times ? times.map((t, i) => [t, `test_${t}.jpg`]) : Array.from({ length: +b - +a }, (_, i) => [(+a + i) / 30, `f_${String(+a + i).padStart(4, '0')}.jpg`]);
  for (const [t, name] of list) {
    const t0 = Date.now();
    await page.evaluate(t => window.renderAt(t), t);
    await el.screenshot({ path: path.join(outDir, name), type: 'jpeg', quality: 93 });
    if (times) console.log(name, Date.now() - t0, 'ms');
  }
  await browser.close(); srv.close();
});
