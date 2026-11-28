// node render.cjs <ep> <timeline.json> <out.mp4|stills:dir> [times...]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const { spawn } = require('child_process');
const [ep, tl, out, ...times] = process.argv.slice(2); const root = __dirname;
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf', '.mjs': 'text/javascript' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('PAGE', m.text()); }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:${port}/index.html?ep=${ep}&tl=${tl}`); await p.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const total = await p.evaluate('window.TOTAL'); fs.writeFileSync(path.join(root, `sfx_${ep}.json`), JSON.stringify(await p.evaluate('window.SFX')));
  if (out.startsWith('stills:')) { const dir = out.slice(7); fs.mkdirSync(dir, { recursive: true });
    for (const tt of times) { const t0 = Date.now(); await p.evaluate(f => window.renderFrame(f), Math.round(+tt * 30)); await p.screenshot({ path: `${dir}/s_${tt}.jpg`, type: 'jpeg', quality: 85 }); console.log(tt, Date.now() - t0, 'ms'); } }
  else { const n = Math.ceil(total * 30); const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now(); for (let f = 0; f < n; f++) { await p.evaluate(f => window.renderFrame(f), f); const buf = await p.screenshot({ type: 'jpeg', quality: 92 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (f % 150 === 0) console.log('frame', f, '/', n, ((Date.now() - t0) / (f + 1)).toFixed(0), 'ms/f'); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await b.close(); srv.close();
})();
