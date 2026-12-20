// 自動テスト: node tests/run.mjs [--shots]
// 小さな HTTP サーバーとヘッドレス Chrome（DevTools プロトコル）で、本物の入力を送って確かめる。
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, copyFileSync, mkdtempSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.argv.includes('--shots');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = join(ROOT, p);
    if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(readFileSync(f));
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}/`;

const port = 9400 + Math.floor(Math.random() * 400);
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'tlm-'))}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.some((t) => t.type === 'page')) break; } catch { }
    await sleep(200);
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let mid = 0; const waits = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++mid; waits.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
async function ev(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400));
    return r.result.result.value;
}
async function viewport(w, h, mobile) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
}
async function open(fresh = true) {
    if (fresh) {
        await send('Page.navigate', { url: 'about:blank' }); await sleep(150);
        await send('Page.navigate', { url: BASE }); await sleep(300);
        await ev("localStorage.clear(); indexedDB.deleteDatabase('tierlistmaker'); true");
    }
    await send('Page.navigate', { url: 'about:blank' }); await sleep(150);
    await send('Page.navigate', { url: BASE });
    for (let i = 0; i < 50; i++) { await sleep(100); try { if (await ev("document.body && document.body.dataset.ready === '1'")) break; } catch { } }
    await ev('window.__tlmGuardMs = 0; true');
}
const center = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({block:'nearest'}); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
async function mouseDrag(a, b) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a.x, y: a.y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: a.x, y: a.y, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 10; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a.x + (b.x - a.x) * i / 10, y: a.y + (b.y - a.y) * i / 10, button: 'left', buttons: 1 }); await sleep(16); }
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 });
    await sleep(80);
}
async function click(sel) {
    const p = await center(sel); if (!p) throw new Error('no element ' + sel);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await sleep(80);
}
async function touchDrag(a, b, holdMs, steps = 10) {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y }] });
    await sleep(holdMs);
    for (let i = 1; i <= steps; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps }] }); await sleep(16); }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(120);
}
// 本物のタップのあとの click は、開いたダイアログの背景に当たる。開いた直後のタップ止めを効かせて待つ
async function tap(p, keepGuard) {
    if (!keepGuard) await ev('window.__tlmGuardMs = 400; true');
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
    await sleep(40);
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(keepGuard ? 120 : 450);
    if (!keepGuard) await ev('window.__tlmGuardMs = 0; true');
}
async function shot(name) {
    if (!SHOTS) return;
    const r = await send('Page.captureScreenshot', { format: 'png' });
    const dir = join(ROOT, 'tests', 'shots'); mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, name + '.png'), Buffer.from(r.result.data, 'base64'));
}

const results = [];
async function test(name, fn) {
    try { await fn(); results.push(['ok', name]); }
    catch (e) { results.push(['NG', name, String(e && e.message || e)]); }
}
function assert(c, msg) { if (!c) throw new Error(msg); }
const state = () => ev('JSON.parse(JSON.stringify(__tlm.cur()))');
async function addText(names) {
    await click('#btn-add-text');
    await ev(`document.querySelector('#text-names').value = ${JSON.stringify(names.join('\n'))}; true`);
    await click('#btn-text-add');
}

await send('Page.enable');
await send('Runtime.enable');
await viewport(390, 844, true);

await test('起動: 5 行 S〜D・版の表示・?v= がそろう', async () => {
    await open();
    const s = await state();
    assert(s.rows.map((r) => r.label).join('') === 'SABCD', 'rows ' + s.rows.map((r) => r.label));
    const v = await ev("[document.querySelector('#version').textContent, __tlm.APP_VERSION, [...document.querySelectorAll('link[rel=stylesheet],script[src]')].map(e => (e.href||e.src).split('?v=')[1])]");
    assert(v[0] === 'v' + v[1], 'version ' + v[0]);
    assert(v[2].every((x) => x === v[1]), '?v= ' + v[2]);
    const vj = JSON.parse(readFileSync(join(ROOT, 'version.json'), 'utf8'));
    assert(vj.version === v[1], 'version.json ' + vj.version);
});

await test('絵文字がない', async () => {
    const found = await ev(`(async () => { const t = [document.body.innerText, ...await Promise.all(['js/app.js','index.html','js/version-history.js'].map(async f => (await fetch(f)).text()))]; return [...new Set(t.join('').match(/\\p{Extended_Pictographic}/gu) || [])]; })()`);
    assert(!found.length, found.join(' '));
});

await test('文字のアイテムをまとめて足す', async () => {
    await addText(['りんご', 'みかん', 'ぶどう']);
    const s = await state();
    assert(s.pool.length === 3, 'pool ' + s.pool.length);
    assert(s.pool.map((id) => s.items[id].name).join() === 'りんご,みかん,ぶどう', 'names');
    assert(await ev("document.querySelectorAll('#pool .item').length") === 3, 'dom');
    await shot('01-items');
});

await test('タッチ: 長押しして S の行へ動かす', async () => {
    const a = await center('#pool .item');
    const b = await center('#board .tier:nth-child(1) .items');
    await touchDrag(a, b, 350);
    const s = await state();
    assert(s.rows[0].items.length === 1 && s.items[s.rows[0].items[0]].name === 'りんご', 'S ' + JSON.stringify(s.rows[0].items));
    assert(s.pool.length === 2, 'pool ' + s.pool.length);
});

await test('タッチ: すぐ動かすとスクロール扱いで動かない', async () => {
    const a = await center('#pool .item');
    const b = await center('#board .tier:nth-child(2) .items');
    await touchDrag(a, b, 20);
    const s = await state();
    assert(s.rows[1].items.length === 0 && s.pool.length === 2, 'moved ' + JSON.stringify(s.rows[1].items));
    assert(!(await ev("document.body.classList.contains('dragging')")), 'still dragging');
});

await test('マウス: A の行へ動かし、同じ行の中で前に並べ替える', async () => {
    await viewport(1280, 800, false);
    await sleep(100);
    let a = await center('#pool .item');
    let b = await center('#board .tier:nth-child(1) .items');
    b.x += 200;
    await mouseDrag(a, b); // みかんを S の後ろへ
    let s = await state();
    assert(s.rows[0].items.map((id) => s.items[id].name).join() === 'りんご,みかん', 'S ' + s.rows[0].items.map((id) => s.items[id].name));
    a = await center('#board .tier:nth-child(1) .item:nth-child(2)');
    b = await center('#board .tier:nth-child(1) .item:nth-child(1)');
    b.x -= 20;
    await mouseDrag(a, b);
    s = await state();
    assert(s.rows[0].items.map((id) => s.items[id].name).join() === 'みかん,りんご', 'order ' + s.rows[0].items.map((id) => s.items[id].name));
});

await test('元に戻す', async () => {
    await click('#btn-undo');
    const s = await state();
    assert(s.rows[0].items.map((id) => s.items[id].name).join() === 'りんご,みかん', 'undo ' + s.rows[0].items.map((id) => s.items[id].name));
});

await test('タップでアイテムの編集が開き、開いた直後の背景タップでは閉じない', async () => {
    await viewport(390, 844, true);
    await sleep(100);
    await ev('window.__tlmGuardMs = 400; true');
    const p = await center('#board .tier:nth-child(1) .item');
    await tap(p, true);
    assert(await ev("document.querySelector('#dlg-item').open"), 'not opened');
    await tap({ x: 5, y: 5 }, true);
    assert(await ev("document.querySelector('#dlg-item').open"), 'closed by quick tap');
    await sleep(450);
    await tap({ x: 5, y: 5 }, true);
    assert(!(await ev("document.querySelector('#dlg-item').open")), 'not closed by later tap');
    await ev('window.__tlmGuardMs = 0; true');
});

await test('アイテムの名前・色・動かす先', async () => {
    const p = await center('#board .tier:nth-child(1) .item');
    await tap(p);
    await ev("(() => { const i = document.querySelector('#item-name'); i.value = 'リンゴ'; i.dispatchEvent(new Event('input')); return true; })()");
    await click('#item-color');
    await click('#cp-theme button:nth-child(8)');
    await shot('02-item-dialog');
    await click('#item-move button:nth-child(3)'); // B へ
    const s = await state();
    const it = s.items[s.rows[2].items[0]];
    assert(it && it.name === 'リンゴ' && it.color === '#7fbfff', JSON.stringify(it));
});

await test('行の名前と色・行を足す・行を消す', async () => {
    await click('#board .tier:nth-child(1) .tier-label');
    await ev("(() => { const i = document.querySelector('#row-label'); i.value = '神'; i.dispatchEvent(new Event('input')); return true; })()");
    await click('#row-color');
    await ev("(() => { const r = document.querySelector('.cd-item[data-ch=h] input[type=range]'); r.value = 200; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); return true; })()");
    await shot('03-color');
    const c = await ev("document.querySelector('#cp-preview').textContent");
    await click('#dlg-color .dlg-close');
    await click('#row-add-below');
    await click('#dlg-row .dlg-close');
    let s = await state();
    assert(s.rows[0].label === '神' && s.rows[0].color === c && s.rows.length === 6, JSON.stringify(s.rows.map((r) => [r.label, r.color])));
    const poolBefore = s.pool.length, inA = s.rows[2].items.length;
    await ev("document.querySelector('#board .tier:nth-child(3) .tier-label').click(); true");
    await click('#row-delete');
    s = await state();
    assert(s.rows.length === 5 && s.pool.length === poolBefore + inA && s.rows.every((r) => r.label !== 'A'), 'delete ' + JSON.stringify(s.rows.map((r) => r.label)) + ' pool ' + s.pool.length);
    const recent = await ev('__tlm.data().recentColors');
    assert(recent[0] === c, 'recent ' + recent);
});

await test('グラデーション: 行の色を 2 色にして向きを変える・画像にできる', async () => {
    await click('#board .tier:nth-child(2) .tier-label');
    await sleep(300);
    await click('#row-color');
    await sleep(300);
    await click('#cp-mode [data-v="grad"]');
    assert(await ev("!document.querySelector('#cp-dir-sec').hidden && !document.querySelector('#cp-slot').hidden"), 'grad ui hidden ' + await ev("JSON.stringify([...document.querySelectorAll('dialog[open]')].map(d => d.id)) + JSON.stringify(__tlm.cur().rows[1])"));
    await click('#cp-theme button:nth-child(8)');
    await click('#cp-dir [data-d="90"]');
    await shot('03b-gradient');
    let r = (await state()).rows[1];
    assert(r.color2 === '#7fbfff' && r.gdir === 90, 'row ' + JSON.stringify(r));
    const bg = await ev("document.querySelector('#board .tier:nth-child(2) .tier-label').style.background");
    assert(bg.includes('linear-gradient(90deg'), 'bg ' + bg);
    await click('#cp-mode [data-v="one"]');
    r = (await state()).rows[1];
    assert(r.color2 === null, 'not one ' + r.color2);
    await click('#cp-mode [data-v="grad"]');
    await click('#dlg-color .dlg-close');
    await click('#dlg-row .dlg-close');
    await open(false);
    r = (await state()).rows[1];
    assert(r.color2 && r.gdir === 90, 'not saved ' + JSON.stringify(r));
    await click('#btn-export');
    for (let i = 0; i < 30; i++) { await sleep(100); if (await ev("!!document.querySelector('#export-img').naturalWidth")) break; }
    assert(await ev("document.querySelector('#export-img').naturalWidth > 1000"), 'export');
    await click('#dlg-export .dlg-close');
});

await test('色の微調整: 開き直しても数値がずれない', async () => {
    const bad = await ev(`(() => { let bad = 0; for (let i = 0; i < 3000; i++) { const h = Math.floor(Math.random()*360), s = Math.floor(Math.random()*101), l = Math.floor(Math.random()*101); const hex = __tlm.hslToHex(h,s,l); const r = __tlm.intHslFor(hex); if (__tlm.hslToHex(r.h,r.s,r.l) !== hex) bad++; } return bad; })()`);
    assert(bad === 0, 'bad ' + bad);
});

await test('行の名前を 1/2/3 にそろえる', async () => {
    await click('#btn-title');
    await ev("(() => { const i = document.querySelector('#title-input'); i.value = '果物ランキング'; i.dispatchEvent(new Event('input')); return true; })()");
    await click('#title-preset button[data-preset=numbers]');
    await click('#palette-list button:nth-child(2)');
    await click('#btn-title-ok');
    const s = await state();
    assert(s.rows.map((r) => r.label).join('') === '12345' && s.title === '果物ランキング' && s.palette === 'pastel', JSON.stringify([s.title, s.palette, s.rows.map((r) => r.label)]));
});

await test('画像を足す・開き直しても残る', async () => {
    const before = (await state()).pool.length;
    const doc = await send('DOM.getDocument');
    const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#file-images' });
    await send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: [join(ROOT, 'icon-512.png'), join(ROOT, 'og-image.png')] });
    for (let i = 0; i < 30; i++) { await sleep(100); if ((await state()).pool.length === before + 2) break; }
    let s = await state();
    assert(s.pool.length === before + 2, 'pool ' + s.pool.length);
    await sleep(500);
    await open(false);
    s = await state();
    const imgs = await ev("[...document.querySelectorAll('#pool .item img')].map(i => i.complete && i.naturalWidth)");
    assert(imgs.length === 2 && imgs.every((w) => w > 0 && w <= 400), 'imgs ' + imgs);
    await shot('04-images');
});

await test('フォルダから読み込む: ファイル名が名前に・画像から色が付く', async () => {
    const before = (await state()).pool.length;
    const doc = await send('DOM.getDocument');
    const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#file-folder' });
    const folder = mkdtempSync(join(tmpdir(), 'tlm-folder-'));
    for (const f of ['og-image.png', 'icon-192.png', 'manifest.webmanifest']) copyFileSync(join(ROOT, f), join(folder, f));
    await send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: [folder] });
    for (let i = 0; i < 30; i++) { await sleep(100); if ((await state()).pool.length === before + 2) break; }
    const s = await state();
    assert(s.pool.length === before + 2, 'pool ' + before + '->' + s.pool.length + ' ' + JSON.stringify(s.pool.map((id) => s.items[id].name)));
    const added = s.pool.slice(-2).map((id) => s.items[id]);
    assert(added.map((it) => it.name).join(',') === 'icon-192,og-image', 'names ' + added.map((it) => it.name));
    assert(added.every((it) => /^#[0-9a-f]{6}$/.test(it.ac)), 'ac ' + added.map((it) => it.ac));
    const colored = await ev("[...document.querySelectorAll('#pool .item.colored')].length");
    assert(colored >= 2, 'colored ' + colored);
    const red = await ev("(() => { const c = document.createElement('canvas'); c.width = c.height = 20; const x = c.getContext('2d'); x.fillStyle = '#d02020'; x.fillRect(0, 0, 20, 20); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 20, 6); return __tlm.imageColorOf(c); })()");
    const rgb = [1, 3, 5].map((k) => parseInt(red.slice(k, k + 2), 16));
    assert(rgb[0] > 150 && rgb[1] < 90 && rgb[2] < 90, 'red ' + red);
    await click('#btn-settings'); await sleep(100);
    await click('#set-img-color [data-v="none"]');
    const after = await ev("[...document.querySelectorAll('#pool .item.colored')].length");
    assert(after === 0, 'still colored ' + after);
    await click('#set-img-color [data-v="auto"]');
    await click('#dlg-settings .dlg-close');
    await ev("(() => { const l = __tlm.cur(); l.pool.slice(-4).forEach((id, k) => { const it = l.items[id]; it.color = '#ff4060'; it.color2 = '#2050ff'; it.gdir = [180, 90, 135, 0][k]; }); __tlm.render(); return true; })()");
    const band = await ev("getComputedStyle(document.querySelector('#pool .item:last-child .name')).backgroundSize");
    assert(band.includes('64px'), 'band size ' + band);
    await shot('04b-folder');
});

await test('画像にする', async () => {
    await click('#btn-export');
    for (let i = 0; i < 30; i++) { await sleep(100); if (await ev("!!document.querySelector('#export-img').naturalWidth")) break; }
    const w = await ev("[document.querySelector('#export-img').naturalWidth, document.querySelector('#export-img').naturalHeight]");
    assert(w[0] > 1000 && w[1] > 300, 'size ' + w);
    await shot('05-export');
    await click('#export-pool');
    let w2 = 0;
    for (let i = 0; i < 30; i++) { await sleep(100); w2 = await ev("document.querySelector('#export-img').naturalHeight"); if (w2 > w[1]) break; }
    assert(w2 > w[1], 'pool not added ' + w2 + ' checked=' + await ev("document.querySelector('#export-pool').checked") + ' pool=' + (await state()).pool.length);
    await click('#dlg-export .dlg-close');
});

await test('設定: 文字のアイテムの色（色の帯）とフォント（丸ゴシック）', async () => {
    await click('#btn-settings'); await sleep(100);
    await click('#set-item-style [data-v="strip"]');
    await click('#set-font [data-v="round"]');
    const r = await ev(`(() => { const el = document.querySelector('.item.text.has-col'); const cs = getComputedStyle(el); const b = getComputedStyle(el, '::before');
        return [document.body.dataset.itemStyle, document.body.dataset.font, b.width, el.style.getPropertyValue('--col'), getComputedStyle(document.body).fontFamily]; })()`);
    assert(r[0] === 'strip' && r[1] === 'round', 'dataset ' + r);
    assert(r[2] === '6px' && r[3], 'strip ' + r);
    assert(r[4].startsWith('"Zen Maru Gothic"'), 'font ' + r[4]);
    await shot('07-strip-round');
    await click('#dlg-settings .dlg-close');
    const loaded = await ev("document.fonts.load('700 16px \"Zen Maru Gothic\"', 'あ').then(f => f.length)");
    assert(loaded > 0, 'font not loaded');
    await click('#btn-export');
    for (let i = 0; i < 30; i++) { await sleep(100); if (await ev("!!document.querySelector('#export-img').naturalWidth")) break; }
    assert(await ev("document.querySelector('#export-img').naturalWidth > 1000"), 'export');
    await shot('08-export-strip');
    await click('#dlg-export .dlg-close');
    await open(false);
    const r2 = await ev("[document.body.dataset.itemStyle, document.body.dataset.font]");
    assert(r2[0] === 'strip' && r2[1] === 'round', 'not restored ' + r2);
    await click('#btn-settings'); await sleep(100);
    await click('#set-item-style [data-v="fill"]'); await click('#set-font [data-v="standard"]');
    await click('#dlg-settings .dlg-close');
});

await test('ティア表をいくつも作り、切り替え・消す', async () => {
    await click('#btn-lists');
    await click('#btn-new-list');
    await ev("document.querySelector('#new-title').value = '二つ目'; true");
    await click('#new-preset button[data-preset=numbers]');
    await click('#new-rows-minus');
    await click('#btn-new-create');
    await sleep(200);
    let s = await state();
    assert(s.title === '二つ目' || !console.log(await ev("[...document.querySelectorAll('dialog[open]')].map(d => d.id).join()")), 'open dialogs');
    assert(s.title === '二つ目' && s.rows.map((r) => r.label).join('') === '1234', JSON.stringify([s.title, s.rows.map((r) => r.label)]));
    assert((await ev('__tlm.data().lists.length')) === 2, 'lists');
    await click('#btn-lists');
    await shot('06-lists');
    await click('#list-list li:not(.current) .list-open');
    s = await state();
    assert(s.title === '果物ランキング', 'switch ' + s.title);
    await click('#btn-lists');
    const n = await ev("[...document.querySelectorAll('#list-list .list-name')].findIndex(e => e.textContent.startsWith('二つ目')) + 1");
    await click('#list-list li:nth-child(' + n + ') .icon-btn:last-child');
    await click('#confirm-yes');
    assert((await ev('__tlm.data().lists.length')) === 1 && (await state()).title === '果物ランキング', 'delete');
    await click('#dlg-lists .dlg-close');
});

await test('壊れた保存でも起動できる', async () => {
    await ev("localStorage.setItem('tierlistmaker_data', '{broken'); true");
    await send('Page.navigate', { url: 'about:blank' }); await sleep(100);
    await ev("true");
    await open(false);
    // beforeunload で書き戻されるので、壊れたものを読み込み前に入れる
    await send('Page.addScriptToEvaluateOnNewDocument', { source: "if (location.hash === '#broken') localStorage.setItem('tierlistmaker_data', '{broken');" });
    await send('Page.navigate', { url: BASE + '#broken' });
    await sleep(800);
    const s = await state();
    assert(s.rows.length === 5, 'rows');
    assert(await ev("localStorage.getItem('tierlistmaker_data_corrupted') === '{broken'"), 'corrupted not kept');
});

await test('日本語入力: 変換を確定する Enter で名前の欄が閉じない', async () => {
    for (const [btn, inp, dlg] of [['#btn-title', '#title-input', '#dlg-title'], ['#board .tier:first-child .tier-label', '#row-label', '#dlg-row']]) {
        await click(btn); await sleep(300);
        await click(inp);
        await ev(`document.querySelector('${inp}').select(); true`);
        await send('Input.imeSetComposition', { text: 'にほんご', selectionStart: 4, selectionEnd: 4 });
        await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
        await send('Input.insertText', { text: '日本語' });
        await sleep(150);
        const r = await ev(`[document.querySelector('${inp}').value, document.querySelector('${dlg}').open]`);
        assert(r[0] === '日本語' && r[1], inp + ' ' + r);
        await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
        await sleep(100);
        assert(!(await ev(`document.querySelector('${dlg}').open`)), inp + ' not closed by Enter');
    }
});

await test('まとめて動かす: 選んで行へ・選んでドラッグ・行の名前で全部選ぶ', async () => {
    await open();
    await viewport(390, 844, true); await sleep(100);
    await addText(['い', 'ろ', 'は', 'に', 'ほ']);
    const names = (s, arr) => arr.map((id) => s.items[id].name).join();
    await tap(await center('#btn-select'));
    assert(!(await ev("document.querySelector('#select-bar').hidden")), 'bar hidden');
    // タップで選ぶ（編集は開かない）
    await tap(await center('#pool .item:nth-child(1)'));
    await tap(await center('#pool .item:nth-child(3)'));
    assert(!(await ev("document.querySelector('#dlg-item').open")), 'dialog opened');
    assert(await ev("document.querySelectorAll('#pool .item.selected').length") === 2, 'selected');
    await shot('20-select');
    await tap(await center('#sel-move button:nth-child(2)')); // A へ
    let s = await state();
    assert(names(s, s.rows[1].items) === 'い,は', 'A ' + names(s, s.rows[1].items));
    assert(names(s, s.pool) === 'ろ,に,ほ', 'pool ' + names(s, s.pool));
    assert(await ev('__tlm.selected.size') === 0, 'not cleared');
    // 選んで長押しドラッグ: ろ・ほ を S へ
    await tap(await center('#pool .item:nth-child(1)'));
    await tap(await center('#pool .item:nth-child(3)'));
    {
        const a0 = await center('#pool .item:nth-child(3)'), b0 = await center('#board .tier:nth-child(1) .items');
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a0.x, y: a0.y }] }); await sleep(350);
        for (let i = 1; i <= 10; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a0.x + (b0.x - a0.x) * i / 10, y: a0.y + (b0.y - a0.y) * i / 10 }] }); await sleep(16); }
        await shot('21-group-drag');
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(120);
    }
    s = await state();
    assert(names(s, s.rows[0].items) === 'ろ,ほ', 'S ' + names(s, s.rows[0].items));
    assert(names(s, s.pool) === 'に', 'pool2 ' + names(s, s.pool));
    // 元に戻すで 1 回分戻る
    await click('#btn-undo'); await sleep(100);
    s = await state();
    assert(s.rows[0].items.length === 0 && s.pool.length === 3, 'undo ' + JSON.stringify(s.pool));
    // 行の名前で A を全部選び、未分類の先頭へドラッグ
    await tap(await center('#board .tier:nth-child(2) .tier-label'));
    assert(!(await ev("document.querySelector('#dlg-row').open")), 'row dialog opened');
    assert(await ev('__tlm.selected.size') === 2, 'row select ' + await ev('__tlm.selected.size'));
    const b = await ev("(() => { const r = document.querySelector('#pool .item').getBoundingClientRect(); return { x: r.left + 6, y: r.top + r.height / 2 }; })()");
    await touchDrag(await center('#board .tier:nth-child(2) .item'), b, 350);
    s = await state();
    assert(names(s, s.pool) === 'い,は,ろ,に,ほ', 'pool3 ' + names(s, s.pool));
    assert(s.rows[1].items.length === 0, 'A left');
    // 完了で選ぶモードを抜け、タップで編集が開く
    await tap(await center('#sel-done'));
    assert(await ev("document.querySelector('#select-bar').hidden"), 'bar shown');
    await tap(await center('#pool .item'));
    assert(await ev("document.querySelector('#dlg-item').open"), 'dialog not opened');
    await click('#dlg-item .dlg-close');
});

await test('まとめて動かす: PC は Ctrl+クリックで選び、マウスでまとめてドラッグ', async () => {
    await viewport(1280, 800, false); await sleep(100);
    const p1 = await center('#pool .item:nth-child(1)'), p2 = await center('#pool .item:nth-child(2)');
    for (const p of [p1, p2]) {
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1, modifiers: 2 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1, modifiers: 2 });
        await sleep(60);
    }
    assert(await ev("document.body.classList.contains('selecting') && __tlm.selected.size === 2"), 'ctrl select');
    const b = await center('#board .tier:nth-child(3) .items');
    await mouseDrag(await center('#pool .item:nth-child(1)'), b);
    const s = await state();
    assert(s.rows[2].items.map((id) => s.items[id].name).join() === 'い,は', 'B ' + s.rows[2].items.map((id) => s.items[id].name));
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(80);
    assert(!(await ev("document.body.classList.contains('selecting')")), 'esc');
    await viewport(390, 844, true); await sleep(100);
});

await test('全部選ぶ: すべて・未分類・行・Ctrl+A', async () => {
    const total = await ev('Object.keys(__tlm.cur().items).length');
    await tap(await center('#btn-select'));
    await tap(await center('#sel-all'));
    assert(await ev('__tlm.selected.size') === total, 'all ' + await ev('__tlm.selected.size'));
    assert(await ev("document.querySelector('#sel-all').disabled"), 'all not disabled');
    await shot('22-select-all');
    await tap(await center('#sel-clear'));
    await tap(await center('#pool-title'));
    const s = await state();
    assert(await ev('__tlm.selected.size') === s.pool.length && s.pool.length > 0, 'pool select');
    await tap(await center('#sel-clear'));
    await tap(await center('#sel-pool'));
    assert(await ev('__tlm.selected.size') === s.pool.length, 'pool button');
    assert(await ev("document.querySelector('#sel-pool').disabled"), 'pool not disabled');
    // 行の「全部」でその行だけ選び、もう一度押すと外す
    await tap(await center('#sel-clear'));
    const ri = s.rows.findIndex((r) => r.items.length > 0);
    assert(ri >= 0, 'no row items');
    const rb = `#board .tier:nth-child(${ri + 1}) .tier-all`;
    assert(await ev(`document.querySelector('#board .tier:nth-child(1) .tier-all').offsetParent !== null`), 'row btn hidden');
    await tap(await center(rb));
    assert(await ev('__tlm.selected.size') === s.rows[ri].items.length, 'row btn ' + await ev('__tlm.selected.size'));
    assert(await ev(`document.querySelector('${rb}').textContent`) === '行を外す', 'row btn label');
    await shot('23-select-row');
    await tap(await center(rb));
    assert(await ev('__tlm.selected.size') === 0, 'row btn off');
    await tap(await center('#sel-done'));
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 });
    await sleep(80);
    assert(await ev(`document.body.classList.contains('selecting') && __tlm.selected.size === ${total}`), 'ctrl+a');
    await tap(await center('#sel-done'));
    assert(await ev("document.querySelector('#board .tier-all').offsetParent === null"), 'row btn shown');
});

if (SHOTS) {
    await open();
    await addText(['りんご', 'みかん', 'ぶどう', 'もも', 'バナナ', 'いちご', 'メロン']);
    await ev("(() => { const l = __tlm.cur(); l.rows[0].items.push(l.pool.shift()); l.rows[1].items.push(l.pool.shift(), l.pool.shift()); l.rows[2].items.push(l.pool.shift()); __tlm.render(); return true; })()");
    for (const [w, h, m, n] of [[390, 844, true, 'p390'], [360, 640, true, 'p360'], [844, 390, true, 'land'], [1366, 768, false, 'pc']]) {
        await viewport(w, h, m); await sleep(200); await shot('10-' + n);
    }
    await ev("document.documentElement.dataset.theme = 'dark'; true");
    await viewport(390, 844, true); await sleep(200); await shot('11-dark');
    await ev("document.documentElement.dataset.theme = 'light'; true");
    await click('#btn-settings'); await sleep(100); await shot('12-light-settings');
    await click('#dlg-settings .dlg-close'); await ev("document.documentElement.dataset.theme = 'dark'; true");
    await click('#version'); await sleep(500); await shot('13-version-history');
}

ws.close(); chrome.kill(); server.close();
let ng = 0;
for (const r of results) { console.log(r[0] + '  ' + r[1] + (r[2] ? '  -> ' + r[2] : '')); if (r[0] !== 'ok') ng++; }
console.log(ng ? ng + ' 件失敗' : 'すべて成功');
process.exit(ng ? 1 : 0);
