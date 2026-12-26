// 瀏覽器測試：選角、進地城、戰鬥、打開各面板、截圖。node tools/browsertest.mjs [截圖資料夾]
import { createRequire } from 'module';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core'); const fs = require('fs'), path = require('path');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const shots = process.argv[2];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const page = await b.newPage(); await page.setViewport({ width: 1400, height: 860 });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', r => { const u = new URL(r.url()); if (u.host !== 'local.test') return r.abort(); const f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  const ext = path.extname(f); r.respond({ status: fs.existsSync(f) ? 200 : 404, contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' }[ext] || 'application/octet-stream', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
const wait = ms => new Promise(r => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = async n => { if (shots) await page.screenshot({ path: path.join(shots, n + '.png') }); };
// 自動練功只在天下爭霸的城池：node tools/autoconq.mjs
const ev = (f, ...a) => page.evaluate(f, ...a);
await page.goto('http://local.test/index.html'); await wait(800);
await ev(() => { const S = Sango; const h = S.newHero('qinshi', ''); h.lvl = 10; S.startGame(11, h); Sango.G.onHeroDeath = () => {}; });
await wait(500); await ev(() => { const G = Sango.G; G.enter(G.town, G.town.start.x, G.town.start.y); });
await wait(800);
ok(await ev(() => !!Sango.G.L.town), 'starts in camp');
await ev(() => Sango.Auto.toggle()); await wait(6000);
ok(await ev(() => Sango.G.L.city), 'auto from camp goes to city: ' + await ev(() => Sango.G.L.city + ' / ' + Sango.Auto.state));
// 上次在相鄰的敵城 → 回營地後再出發，從我軍那側城門回到那座敵城
await ev(() => { const S = Sango; S.Auto.toggle(false); S.Conq.go('kuaiji'); S.Conq.go('chaisang', 'kuaiji'); });
await wait(300);
await ev(() => { Sango.G.goFloor(1); }); await wait(500);
ok(await ev(() => !Sango.G.L.city && !Sango.G.L.town), 'manually in an abyss level: ' + await ev(() => Sango.G.L.areaName || Sango.G.L.floor));
await ev(() => Sango.Auto.toggle(true)); await wait(4000);
const r = await ev(() => ({ city: Sango.G.L.city, st: Sango.Auto.state }));
ok(r.city === 'chaisang', 'auto leaves abyss level and returns to last city ' + JSON.stringify(r));
ok(errs.length === 0, 'no errors ' + errs.slice(0, 5).join(' | '));
await b.close();
