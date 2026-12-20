// TierListMaker 本体
(function () {
    'use strict';

    const APP_VERSION = '1.14';
    const STORE_KEY = 'tierlistmaker_data';
    const SAVE_VERSION = 1;
    const DB_NAME = 'tierlistmaker';
    const MAX_ROWS = 30;
    const IMAGE_MAX = 400;          // 取り込む画像の長い辺の最大
    const LONG_PRESS_MS = 220;      // タッチで動かし始めるまでの長押し
    const DIALOG_GUARD_MS = 400;    // ダイアログを開いた直後のタップを捨てる時間
    window.__tlmGuardMs = DIALOG_GUARD_MS;

    // ---------- アイコン ----------
    const ICON_PATHS = {
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        pencil: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
        undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
        'image-down': '<path d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M3 17l5-5 6 6"/><path d="M19 2v7"/><path d="M16 6l3 3 3-3"/>',
        gear: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        minus: '<path d="M5 12h14"/>',
        x: '<path d="M6 6l12 12M18 6L6 18"/>',
        'image-plus': '<path d="M16 5h6M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="M21 15l-5-5L5 21"/><circle cx="9" cy="9" r="2"/>',
        'text-plus': '<path d="M4 7V5h12v2M10 5v14M7 19h6"/><path d="M18 12v7M14.5 15.5h7"/>',
        'image-off': '<path d="M3 3l18 18"/><path d="M21 15V5a2 2 0 0 0-2-2H9M3 7v12a2 2 0 0 0 2 2h12"/><path d="M3 17l5-5 3 3"/>',
        'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
        'arrow-down': '<path d="M12 5v14M5 12l7 7 7-7"/>',
        'row-above': '<rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M12 3v7M8.5 6.5h7"/>',
        'row-below': '<rect x="3" y="4" width="18" height="7" rx="1.5"/><path d="M12 14v7M8.5 17.5h7"/>',
        inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
        copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
        download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
        upload: '<path d="M12 21V9"/><path d="M7 14l5-5 5 5"/><path d="M5 3h14"/>',
        share: '<path d="M12 3v13"/><path d="M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
        palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2.2-1.8 3.5-4 3.5h-2a2 2 0 0 0-1.5 3.3A2 2 0 0 1 12 22z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
        'folder-plus': '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13h6"/>',
        'check-square': '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
        check: '<path d="M5 12l5 5 9-10"/>',
        sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    };
    function icon(name) {
        return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || '') + '</svg>';
    }
    function fillIcons(root) {
        root.querySelectorAll('[data-icon]').forEach((el) => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); });
    }

    // ---------- 色 ----------
    const PALETTES = [
        { id: 'classic', name: '定番', colors: ['#ff7f7f', '#ffbf7f', '#ffdf7f', '#ffff7f', '#bfff7f', '#7fff7f', '#7fffff', '#7fbfff', '#7f7fff', '#ff7fff'] },
        { id: 'pastel', name: 'パステル', colors: ['#f7b2c4', '#f9cfa8', '#f8e6a0', '#cdeaa6', '#a8e0d1', '#a9cdf0', '#c3b5ee', '#e6b3e0', '#d9d4cf', '#b8c4cc'] },
        { id: 'vivid', name: 'ビビッド', colors: ['#e8364a', '#f27c1d', '#f5c400', '#5cbf2a', '#13a89e', '#1d8fe1', '#5b4bd6', '#b03fc9', '#e0458f', '#5c6470'] },
        { id: 'warm', name: '暖色', colors: ['#c4242f', '#e0503a', '#ee7d3c', '#f4a340', '#f6c64f', '#f3df7a', '#e9c79b', '#d59e7d', '#b8775f', '#8f5544'] },
        { id: 'cool', name: '寒色', colors: ['#3d2c8d', '#4446b8', '#3f6fd1', '#3e95d8', '#45b4d6', '#5ccdc8', '#7fdcb4', '#a6e3a0', '#8fa5c9', '#6f7fa6'] },
        { id: 'mono', name: 'モノトーン', colors: ['#2b2b30', '#45454c', '#5f5f68', '#7a7a83', '#95959e', '#b0b0b8', '#c9c9d0', '#dcdce2', '#ececf0', '#f7f7f9'] },
    ];
    function paletteOf(list) { return (PALETTES.find((p) => p.id === list.palette) || PALETTES[0]).colors; }
    function normHex(c) {
        if (typeof c !== 'string') return null;
        let s = c.trim().toLowerCase();
        if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
        return /^#[0-9a-f]{6}$/.test(s) ? s : null;
    }
    function lum(hex) {
        const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        return 0.299 * r + 0.587 * g + 0.114 * b;
    }
    function textColorFor(hex) { return lum(hex) > 150 ? '#1d1b26' : '#ffffff'; }
    function mixHex(a, b) {
        return '#' + [1, 3, 5].map((k) => Math.round((parseInt(a.slice(k, k + 2), 16) + parseInt(b.slice(k, k + 2), 16)) / 2).toString(16).padStart(2, '0')).join('');
    }
    // 2 色目があればグラデーション。dir は 1 色目から 2 色目へ向かう向き（0 = 上、45 ごとに時計回り）
    const DIRS = [0, 45, 90, 135, 180, 225, 270, 315];
    const DEFAULT_DIR = 135;
    const normDir = (d) => (DIRS.includes(d) ? d : DEFAULT_DIR);
    function paint(c1, c2, dir) { return c1 && c2 ? 'linear-gradient(' + normDir(dir) + 'deg, ' + c1 + ', ' + c2 + ')' : c1; }
    function inkFor(c1, c2) { return textColorFor(c1 && c2 ? mixHex(c1, c2) : c1); }
    // グラデーションの、四角の中の (x, y)（0〜1）での色
    function gradAt(c1, c2, dir, x, y) {
        if (!c2) return c1;
        const a = normDir(dir) * Math.PI / 180, vx = Math.sin(a), vy = -Math.cos(a);
        const t = Math.max(0, Math.min(1, 0.5 + ((x - 0.5) * vx + (y - 0.5) * vy) / (Math.abs(vx) + Math.abs(vy))));
        return '#' + [1, 3, 5].map((k) => Math.round(parseInt(c1.slice(k, k + 2), 16) * (1 - t) + parseInt(c2.slice(k, k + 2), 16) * t).toString(16).padStart(2, '0')).join('');
    }
    // 画像のアイテムの名前の帯（下の端）の文字の色
    const bandInk = (c1, c2, dir) => textColorFor(gradAt(c1, c2, dir, 0.5, 0.92));
    function rowColor(list, i) { return list.rows[i].color || paletteOf(list)[i % paletteOf(list).length]; }
    function rowColor2(list, i) { return list.rows[i].color2 || null; }
    function rowDir(list, i) { return normDir(list.rows[i].gdir); }
    function itemColor2(list, item) { return itemColor(list, item) ? item.color2 || null : null; }
    function itemColor(list, item) {
        if (item.color) return item.color;
        if (item.img) return data.settings.imgColor === 'auto' ? item.ac || null : null;
        const p = paletteOf(list);
        return p[(item.ai || 0) % p.length];
    }

    // HSL（整数）と #rrggbb
    function hslToHex(h, s, l) {
        s /= 100; l /= 100;
        const k = (n) => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
    }
    function hexToHsl(hex) {
        const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
        let h = 0;
        const l = (max + min) / 2;
        const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        if (d) {
            if (max === r) h = 60 * (((g - b) / d) % 6);
            else if (max === g) h = 60 * ((b - r) / d + 2);
            else h = 60 * ((r - g) / d + 4);
        }
        if (h < 0) h += 360;
        return { h, s: s * 100, l: l * 100 };
    }
    const hslMemo = new Map();
    function intHslFor(hex) {
        if (hslMemo.has(hex)) return hslMemo.get(hex);
        const f = hexToHsl(hex);
        const base = { h: Math.round(f.h) % 360, s: Math.round(f.s), l: Math.round(f.l) };
        let best = null, bestD = Infinity;
        const tryOne = (h, s, l) => {
            if (s < 0 || s > 100 || l < 0 || l > 100) return;
            h = (h + 360) % 360;
            if (hslToHex(h, s, l) !== hex) return;
            const d = Math.abs(h - f.h) + Math.abs(s - f.s) + Math.abs(l - f.l);
            if (d < bestD) { bestD = d; best = { h, s, l }; }
        };
        for (let dh = -2; dh <= 2; dh++) for (let ds = -2; ds <= 2; ds++) for (let dl = -2; dl <= 2; dl++) tryOne(base.h + dh, base.s + ds, base.l + dl);
        if (!best) for (let s = 0; s <= 100; s++) for (let dh = -2; dh <= 2; dh++) for (let dl = -2; dl <= 2; dl++) tryOne(base.h + dh, s, base.l + dl);
        return best || base;
    }

    // ---------- 保存 ----------
    const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const LETTERS = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'S+', 'A+', 'B+', 'C+'];
    function presetLabel(preset, i) { return preset === 'numbers' ? String(i + 1) : LETTERS[i % LETTERS.length]; }

    function makeList(title, preset, rowCount) {
        const rows = [];
        for (let i = 0; i < rowCount; i++) rows.push({ id: uid(), label: presetLabel(preset, i), color: null, color2: null, gdir: DEFAULT_DIR, items: [] });
        const now = Date.now();
        return { id: uid(), title: title || 'ティア表', preset, palette: 'classic', rows, pool: [], items: {}, nextAi: 0, created: now, updated: now };
    }
    function defaultData() {
        const l = makeList('ティア表', 'letters', 5);
        return { saveVersion: SAVE_VERSION, currentId: l.id, lists: [l], settings: { appearance: 'auto', size: 'm', names: 'on', itemStyle: 'fill', font: 'standard', fileNames: 'on', imgColor: 'auto' }, recentColors: [] };
    }

    let data = null;
    let saveTimer = 0;

    function sanitizeList(l) {
        if (!l || typeof l !== 'object' || !Array.isArray(l.rows)) return null;
        const out = {
            id: typeof l.id === 'string' ? l.id : uid(),
            title: typeof l.title === 'string' ? l.title.slice(0, 60) : 'ティア表',
            preset: l.preset === 'numbers' ? 'numbers' : 'letters',
            palette: PALETTES.some((p) => p.id === l.palette) ? l.palette : 'classic',
            rows: [], pool: [], items: {}, nextAi: Number.isFinite(l.nextAi) ? l.nextAi : 0,
            created: Number(l.created) || Date.now(), updated: Number(l.updated) || Date.now(),
        };
        const items = l.items && typeof l.items === 'object' ? l.items : {};
        Object.keys(items).forEach((id) => {
            const it = items[id];
            if (!it || typeof it !== 'object') return;
            out.items[id] = { id, name: typeof it.name === 'string' ? it.name.slice(0, 60) : '', color: normHex(it.color), color2: normHex(it.color2), gdir: normDir(it.gdir), img: typeof it.img === 'string' ? it.img : null, ac: normHex(it.ac), ai: Number.isFinite(it.ai) ? it.ai : 0 };
        });
        const seen = new Set();
        const keep = (arr) => (Array.isArray(arr) ? arr : []).filter((id) => out.items[id] && !seen.has(id) && seen.add(id));
        l.rows.slice(0, MAX_ROWS).forEach((r) => {
            if (!r || typeof r !== 'object') return;
            out.rows.push({ id: typeof r.id === 'string' ? r.id : uid(), label: typeof r.label === 'string' ? r.label.slice(0, 40) : '', color: normHex(r.color), color2: normHex(r.color2), gdir: normDir(r.gdir), items: keep(r.items) });
        });
        out.pool = keep(l.pool);
        Object.keys(out.items).forEach((id) => { if (!seen.has(id)) out.pool.push(id); }); // どこにもないアイテムは未分類へ
        if (!out.rows.length) out.rows.push({ id: uid(), label: 'S', color: null, items: [] });
        return out;
    }

    function loadData() {
        let raw = null;
        try { raw = localStorage.getItem(STORE_KEY); } catch (e) { console.error(e); }
        if (!raw) { data = defaultData(); return; }
        try {
            const p = JSON.parse(raw);
            if (!p || typeof p !== 'object' || !Array.isArray(p.lists)) throw new Error('invalid');
            const d = defaultData();
            d.lists = p.lists.map(sanitizeList).filter(Boolean);
            if (!d.lists.length) d.lists = defaultData().lists;
            const s = p.settings || {};
            d.settings = {
                appearance: ['auto', 'light', 'dark'].includes(s.appearance) ? s.appearance : 'auto',
                size: ['s', 'm', 'l'].includes(s.size) ? s.size : 'm',
                names: s.names === 'off' ? 'off' : 'on',
                itemStyle: s.itemStyle === 'strip' ? 'strip' : 'fill',
                font: s.font === 'round' ? 'round' : 'standard',
                fileNames: s.fileNames === 'off' ? 'off' : 'on',
                imgColor: s.imgColor === 'none' ? 'none' : 'auto',
            };
            d.recentColors = (Array.isArray(p.recentColors) ? p.recentColors : []).map(normHex).filter((c, i, a) => c && a.indexOf(c) === i).slice(0, 8);
            d.currentId = d.lists.some((l) => l.id === p.currentId) ? p.currentId : d.lists[0].id;
            data = d;
        } catch (e) {
            try { localStorage.setItem(STORE_KEY + '_corrupted', raw); } catch (_) { }
            data = defaultData();
            setTimeout(() => toast('保存していたデータが読めなかったので、新しく始めました'), 0);
        }
    }
    function saveNow() {
        clearTimeout(saveTimer); saveTimer = 0;
        try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }
        catch (e) { console.error(e); toast('保存できませんでした。端末の空きを確かめてください'); }
    }
    function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }
    window.addEventListener('beforeunload', () => { if (saveTimer) saveNow(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) saveNow(); });

    const cur = () => data.lists.find((l) => l.id === data.currentId);
    function touched() { cur().updated = Date.now(); saveSoon(); }

    // ---------- 画像の保存（IndexedDB。使えないときはメモリだけ） ----------
    const ImageStore = {
        db: null, mem: new Map(), urls: new Map(),
        open() {
            return new Promise((resolve) => {
                if (!window.indexedDB) return resolve();
                let req;
                try { req = indexedDB.open(DB_NAME, 1); } catch (e) { return resolve(); }
                req.onupgradeneeded = () => { req.result.createObjectStore('images'); };
                req.onsuccess = () => { this.db = req.result; resolve(); };
                req.onerror = () => resolve();
                req.onblocked = () => resolve();
            });
        },
        tx(mode, fn) {
            return new Promise((resolve, reject) => {
                const t = this.db.transaction('images', mode);
                const st = t.objectStore('images');
                const r = fn(st);
                t.oncomplete = () => resolve(r && r.result);
                t.onerror = () => reject(t.error);
                t.onabort = () => reject(t.error);
            });
        },
        async put(id, blob) {
            this.mem.set(id, blob);
            this.setUrl(id, blob);
            if (this.db) { try { await this.tx('readwrite', (st) => st.put(blob, id)); } catch (e) { console.error(e); toast('画像を保存できませんでした。端末の空きを確かめてください'); } }
        },
        async get(id) {
            if (this.mem.has(id)) return this.mem.get(id);
            if (!this.db) return null;
            try { const b = await this.tx('readonly', (st) => st.get(id)); if (b) this.mem.set(id, b); return b || null; } catch (e) { return null; }
        },
        async keys() { if (!this.db) return [...this.mem.keys()]; try { return await this.tx('readonly', (st) => st.getAllKeys()); } catch (e) { return []; } },
        async del(ids) {
            ids.forEach((id) => { this.mem.delete(id); const u = this.urls.get(id); if (u) URL.revokeObjectURL(u); this.urls.delete(id); });
            if (this.db && ids.length) { try { await this.tx('readwrite', (st) => ids.forEach((id) => st.delete(id))); } catch (e) { console.error(e); } }
        },
        setUrl(id, blob) {
            const old = this.urls.get(id); if (old) URL.revokeObjectURL(old);
            this.urls.set(id, URL.createObjectURL(blob));
        },
        async preload(ids) {
            await Promise.all(ids.filter((id) => !this.urls.has(id)).map(async (id) => { const b = await this.get(id); if (b) this.setUrl(id, b); }));
        },
    };
    function imageIdsOf(list) { return Object.values(list.items).map((it) => it.img).filter(Boolean); }
    async function cleanupImages() {
        const used = new Set(data.lists.flatMap(imageIdsOf));
        const keys = await ImageStore.keys();
        await ImageStore.del(keys.filter((k) => !used.has(k)));
    }

    function loadImageEl(src) {
        return new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = src; });
    }
    function canvasToBlob(c, type, q) { return new Promise((resolve) => c.toBlob(resolve, type, q)); }
    async function processImageFile(file) {
        const url = URL.createObjectURL(file);
        try {
            const im = await loadImageEl(url);
            const sc = Math.min(1, IMAGE_MAX / Math.max(im.naturalWidth, im.naturalHeight));
            const w = Math.max(1, Math.round(im.naturalWidth * sc)), h = Math.max(1, Math.round(im.naturalHeight * sc));
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            c.getContext('2d').drawImage(im, 0, 0, w, h);
            let blob = await canvasToBlob(c, 'image/webp', 0.86);
            if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(c, 'image/png');
            return { blob, ac: imageColorOf(c) };
        } finally { URL.revokeObjectURL(url); }
    }
    // 画像のおもな色。鮮やかな色が多い色合いを選び、枠に向く鮮やかさと明るさにそろえる。色が少ない画像は灰色
    function imageColorOf(src) {
        const N = 40;
        const c = document.createElement('canvas'); c.width = N; c.height = N;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(src, 0, 0, N, N);
        const px = ctx.getImageData(0, 0, N, N).data;
        const bins = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
        let seen = 0, colored = 0, lsum = 0;
        for (let i = 0; i < px.length; i += 4) {
            if (px[i + 3] < 128) continue;
            const r = px[i], g = px[i + 1], b = px[i + 2];
            const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
            const { h, s, l } = hexToHsl(hex);
            seen++; lsum += l;
            if (s < 25 || l < 12 || l > 92) continue;
            colored++;
            const w = (s / 100) * (1 - Math.abs(l - 50) / 60);
            const bin = bins[Math.floor(h / 15) % 24];
            bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w;
        }
        if (!seen) return null;
        if (colored < seen * 0.08) return hslToHex(0, 0, Math.round(Math.max(35, Math.min(70, lsum / seen))));
        let best = 0, bestW = -1;
        bins.forEach((_, i) => { const w = bins[i].w + (bins[(i + 23) % 24].w + bins[(i + 1) % 24].w) * 0.5; if (w > bestW) { bestW = w; best = i; } });
        const B = bins[best];
        const hex = '#' + [B.r, B.g, B.b].map((x) => Math.round(x / B.w).toString(16).padStart(2, '0')).join('');
        const f = hexToHsl(hex);
        return hslToHex(Math.round(f.h) % 360, Math.round(Math.max(45, Math.min(90, f.s))), Math.round(Math.max(40, Math.min(62, f.l))));
    }
    // 自動の色をまだ持っていない画像のアイテム（前の版で足したもの）に色を付ける
    async function fillImageColors() {
        const done = new Map();
        let changed = false;
        for (const l of data.lists) {
            for (const it of Object.values(l.items)) {
                if (!it.img || it.ac) continue;
                if (!done.has(it.img)) {
                    let ac = null;
                    try { const b = await ImageStore.get(it.img); if (b) { const u = URL.createObjectURL(b); try { ac = imageColorOf(await loadImageEl(u)); } finally { URL.revokeObjectURL(u); } } } catch (e) { }
                    done.set(it.img, ac);
                }
                if (done.get(it.img)) { it.ac = done.get(it.img); changed = true; }
            }
        }
        if (changed) { saveSoon(); render(); }
    }

    // ---------- 元に戻す ----------
    const undoStack = [];
    let undoKey = null;
    function pushUndo() {
        undoStack.push(JSON.stringify(cur()));
        if (undoStack.length > 40) undoStack.shift();
        undoKey = null;
        updateUndoBtn();
    }
    function undoOnce(key) { if (undoKey === key) return; pushUndo(); undoKey = key; }
    function undo() {
        const s = undoStack.pop();
        updateUndoBtn();
        if (!s) return;
        const l = sanitizeList(JSON.parse(s));
        const i = data.lists.findIndex((x) => x.id === l.id);
        if (i < 0) return;
        data.lists[i] = l;
        undoKey = null;
        closeAllDialogs();
        touched();
        ImageStore.preload(imageIdsOf(l)).then(render);
        toast('元に戻しました');
    }
    function updateUndoBtn() { $('#btn-undo').disabled = !undoStack.length; }

    // ---------- 画面 ----------
    const $ = (s, r = document) => r.querySelector(s);
    const board = $('#board'), pool = $('#pool');

    function createItemEl(list, item) {
        const el = document.createElement('div');
        el.className = 'item';
        el.dataset.id = item.id;
        el.tabIndex = 0;
        const col = itemColor(list, item), col2 = itemColor2(list, item);
        const label = item.name || (item.img ? '画像' : '名前なし');
        el.setAttribute('aria-label', label);
        if (item.img) {
            const src = ImageStore.urls.get(item.img);
            if (src) {
                const im = document.createElement('img');
                im.src = src; im.alt = ''; im.draggable = false;
                el.appendChild(im);
            } else {
                el.classList.add('text');
                el.innerHTML = '<span class="tname" style="opacity:.6">' + icon('image-off') + '</span>';
            }
            if (item.name) {
                const n = document.createElement('span');
                n.className = 'name'; n.textContent = item.name;
                if (col) {
                    // 帯にもアイテム全体と同じグラデーションを掛け、その下の部分を見せる
                    n.style.background = paint(col, col2, item.gdir);
                    if (col2) { n.style.backgroundSize = '100% var(--tile)'; n.style.backgroundPosition = 'center bottom'; }
                    n.style.color = bandInk(col, col2, item.gdir);
                }
                el.appendChild(n);
            }
            if (col) { el.classList.add('colored'); el.style.setProperty('--ic', paint(col, col2, item.gdir)); }
        } else {
            el.classList.add('text', 'has-col');
            el.style.setProperty('--col', paint(col, col2, item.gdir));
            el.style.setProperty('--col-text', inkFor(col, col2));
            const n = document.createElement('span');
            n.className = 'tname'; n.textContent = item.name || '名前なし';
            if (!item.name) n.style.opacity = '.55';
            el.appendChild(n);
        }
        return el;
    }

    function render() {
        const list = cur();
        $('#list-title').textContent = list.title || 'ティア表';
        document.title = 'ティアメーカー';
        board.textContent = '';
        list.rows.forEach((row, i) => {
            const tr = document.createElement('div');
            tr.className = 'tier'; tr.dataset.row = row.id;
            const lb = document.createElement('button');
            lb.type = 'button'; lb.className = 'tier-label';
            const c = rowColor(list, i), c2 = rowColor2(list, i);
            lb.style.background = paint(c, c2, row.gdir); lb.style.color = inkFor(c, c2);
            lb.textContent = row.label;
            if (row.label.length > 3) lb.classList.add('long');
            lb.setAttribute('aria-label', '行「' + (row.label || '名前なし') + '」の編集');
            lb.addEventListener('click', () => {
                if (!selecting) { openRowDialog(row.id); return; }
                // 選ぶモードでは、その行のアイテムを全部選ぶ（全部選んであれば外す）
                toggleGroup(row.items);
            });
            // 選ぶモードのときだけ見える「行を選ぶ」ボタン
            const ab = document.createElement('button');
            ab.type = 'button'; ab.className = 'tier-all'; ab.dataset.row = row.id;
            ab.addEventListener('click', () => toggleGroup(row.items));
            const items = document.createElement('div');
            items.className = 'items'; items.dataset.row = row.id;
            row.items.forEach((id) => items.appendChild(createItemEl(list, list.items[id])));
            tr.append(lb, ab, items);
            board.appendChild(tr);
        });
        pool.textContent = '';
        list.pool.forEach((id) => pool.appendChild(createItemEl(list, list.items[id])));
        $('#pool-count').textContent = list.pool.length ? String(list.pool.length) : '';
        $('#pool-empty').hidden = list.pool.length > 0 || Object.keys(list.items).length > 0;
        $('#btn-add-row').disabled = list.rows.length >= MAX_ROWS;
        applySelection();
    }

    // ---------- 選んでまとめて動かす ----------
    let selecting = false;
    const selected = new Set();
    function selectedInOrder(list) {
        return [...list.rows.flatMap((r) => r.items), ...list.pool].filter((id) => selected.has(id));
    }
    function applySelection() {
        const list = cur();
        [...selected].forEach((id) => { if (!list.items[id]) selected.delete(id); });
        document.querySelectorAll('#board .item, #pool .item').forEach((el) => {
            const on = selected.has(el.dataset.id);
            el.classList.toggle('selected', on);
            el.setAttribute('aria-selected', String(on));
            const mark = el.querySelector(':scope > .sel-mark');
            if (on && !mark) { const m = document.createElement('span'); m.className = 'sel-mark'; m.innerHTML = icon('check'); el.appendChild(m); }
            else if (!on && mark) mark.remove();
        });
        const bar = $('#select-bar');
        bar.hidden = !selecting;
        $('#btn-select').setAttribute('aria-pressed', String(selecting));
        document.body.classList.toggle('selecting', selecting);
        if (!selecting) return;
        const n = selected.size;
        const total = Object.keys(list.items).length;
        $('#sel-count').textContent = n ? n + ' 個を選択中' : '押して選びます';
        $('#sel-clear').disabled = !n;
        $('#sel-all').disabled = !total || n === total;
        $('#sel-pool').disabled = !list.pool.length || list.pool.every((id) => selected.has(id));
        document.querySelectorAll('#board .tier-all').forEach((b) => {
            const r = list.rows.find((x) => x.id === b.dataset.row);
            const ids = r ? r.items : [];
            const all = ids.length > 0 && ids.every((id) => selected.has(id));
            b.textContent = all ? '行を外す' : '行を選ぶ';
            b.classList.toggle('on', all);
            b.disabled = !ids.length;
            b.setAttribute('aria-label', '行「' + ((r && r.label) || '名前なし') + '」のアイテムを' + (all ? '全部外す' : '全部選ぶ'));
        });
        const mv = $('#sel-move'); mv.textContent = '';
        const chip = (label, rowId, style) => {
            const b = document.createElement('button');
            b.type = 'button'; b.textContent = label; b.disabled = !n;
            if (style) { b.style.background = style[0]; b.style.color = style[1]; } else b.className = 'pool-chip';
            b.addEventListener('click', () => moveSelectedTo(rowId));
            mv.appendChild(b);
        };
        list.rows.forEach((r, i) => { const c = rowColor(list, i), c2 = rowColor2(list, i); chip(r.label || '名前なし', r.id, [paint(c, c2, r.gdir), inkFor(c, c2)]); });
        chip('未分類', 'pool');
    }
    function setSelecting(on) {
        selecting = on;
        if (!on) selected.clear();
        applySelection();
    }
    // ids を全部選ぶ（全部選んであれば外す）
    function toggleGroup(ids) {
        const all = ids.length && ids.every((id) => selected.has(id));
        ids.forEach((id) => (all ? selected.delete(id) : selected.add(id)));
        applySelection();
    }
    function toggleSelect(id) {
        if (selected.has(id)) selected.delete(id); else selected.add(id);
        applySelection();
    }
    // ids を toRow の index の位置へ、並びを保ったまま移す（index は ids を除いた並びでの位置）
    function moveItems(ids, toRow, index) {
        const list = cur();
        const to = containerArr(list, toRow); if (!to) return;
        const set = new Set(ids);
        list.pool = list.pool.filter((x) => !set.has(x));
        list.rows.forEach((r) => { r.items = r.items.filter((x) => !set.has(x)); });
        const arr = containerArr(list, toRow);
        if (index == null || index > arr.length) index = arr.length;
        arr.splice(index, 0, ...ids);
    }
    const layoutKey = () => { const l = cur(); return JSON.stringify([l.rows.map((r) => r.items), l.pool]); };
    // 並びが変わったときだけ元に戻すに積む
    function commitMove(fn) {
        const snap = JSON.stringify(cur()), before = layoutKey();
        fn();
        if (layoutKey() === before) return false;
        undoStack.push(snap);
        if (undoStack.length > 40) undoStack.shift();
        undoKey = null; updateUndoBtn();
        touched();
        return true;
    }
    function moveSelectedTo(rowId) {
        const list = cur();
        const ids = selectedInOrder(list); if (!ids.length) return;
        commitMove(() => moveItems(ids, rowId));
        selected.clear();
        render();
        const name = rowId === 'pool' ? '未分類' : '「' + (list.rows.find((r) => r.id === rowId).label || '名前なし') + '」';
        toast(ids.length + ' 個を' + name + 'へ動かしました');
    }
    $('#btn-select').addEventListener('click', () => setSelecting(!selecting));
    $('#sel-done').addEventListener('click', () => setSelecting(false));
    $('#sel-clear').addEventListener('click', () => { selected.clear(); applySelection(); });
    function selectAll() {
        const list = cur();
        if (!selecting) selecting = true;
        Object.keys(list.items).forEach((id) => selected.add(id));
        applySelection();
    }
    $('#sel-all').addEventListener('click', selectAll);
    $('#sel-pool').addEventListener('click', () => { cur().pool.forEach((id) => selected.add(id)); applySelection(); });
    // 選ぶモードでは「未分類」を押すと未分類を全部選ぶ（全部選んであれば外す）
    $('#pool-title').addEventListener('click', () => { if (selecting) toggleGroup(cur().pool); });

    function containerArr(list, rowId) {
        if (rowId === 'pool') return list.pool;
        const r = list.rows.find((x) => x.id === rowId);
        return r ? r.items : null;
    }
    function whereIs(list, id) {
        if (list.pool.includes(id)) return 'pool';
        const r = list.rows.find((x) => x.items.includes(id));
        return r ? r.id : null;
    }
    function moveItem(id, toRow, index) {
        const list = cur();
        const from = containerArr(list, whereIs(list, id));
        const to = containerArr(list, toRow);
        if (!from || !to) return;
        from.splice(from.indexOf(id), 1);
        if (index == null || index > to.length) index = to.length;
        to.splice(index, 0, id);
    }

    // ---------- 通知 ----------
    let toastTimer = 0;
    const toastEl = $('#toast');
    const hasPopover = typeof toastEl.showPopover === 'function';
    if (!hasPopover) toastEl.classList.add('fallback');
    function toast(msg) {
        toastEl.textContent = msg;
        if (hasPopover) {
            try { toastEl.hidePopover(); } catch (e) { }
            try { toastEl.showPopover(); } catch (e) { }
        } else {
            const open = document.querySelector('dialog[open]');
            (open || document.body).appendChild(toastEl);
            toastEl.classList.add('show');
        }
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { if (hasPopover) { try { toastEl.hidePopover(); } catch (e) { } } else toastEl.classList.remove('show'); }, 2600);
    }

    // ---------- ダイアログの共通 ----------
    const dialogOpenedAt = new WeakMap();
    function openDialog(d) {
        if (!d.open) {
            dialogOpenedAt.set(d, performance.now());
            if (d.showModal) d.showModal(); else d.setAttribute('open', '');
        }
    }
    function closeDialog(d) { if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } }
    function closeAllDialogs() { document.querySelectorAll('dialog[open]').forEach((d) => { if (d.id !== 'dlg-color') closeDialog(d); }); closeDialog($('#dlg-color')); }
    document.querySelectorAll('dialog.sheet').forEach((d) => {
        const guard = (e) => {
            if (performance.now() - (dialogOpenedAt.get(d) || 0) < window.__tlmGuardMs) { e.preventDefault(); e.stopPropagation(); }
        };
        ['pointerdown', 'pointerup', 'click'].forEach((t) => d.addEventListener(t, guard, true));
        d.addEventListener('click', (e) => { if (e.target === d) closeDialog(d); });
        d.querySelectorAll('.dlg-close').forEach((b) => b.addEventListener('click', () => closeDialog(d)));
    });

    let confirmResolve = null;
    function confirmBox(text, yesLabel = '消す') {
        $('#confirm-text').textContent = text;
        $('#confirm-yes').textContent = yesLabel;
        openDialog($('#dlg-confirm'));
        return new Promise((resolve) => { confirmResolve = resolve; });
    }
    $('#confirm-yes').addEventListener('click', () => { closeDialog($('#dlg-confirm')); if (confirmResolve) confirmResolve(true); confirmResolve = null; });
    $('#confirm-no').addEventListener('click', () => closeDialog($('#dlg-confirm')));
    $('#dlg-confirm').addEventListener('close', () => { if (confirmResolve) confirmResolve(false); confirmResolve = null; });

    // 日本語入力の変換を確定する Enter は除く
    const isEnter = (e) => e.key === 'Enter' && !e.isComposing && e.keyCode !== 229;
    function setSeg(seg, value, attr = 'v') {
        seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === value)));
    }
    function setSwatch(btn, color, color2, dir) {
        btn.classList.toggle('auto', !color);
        btn.style.setProperty('--sw', paint(color, color2, dir) || 'transparent');
    }

    // ---------- 行の編集 ----------
    let editRowId = null;
    function openRowDialog(rowId) {
        editRowId = rowId;
        undoKey = null;
        fillRowDialog();
        openDialog($('#dlg-row'));
    }
    function fillRowDialog() {
        const list = cur();
        const i = list.rows.findIndex((r) => r.id === editRowId);
        if (i < 0) { closeDialog($('#dlg-row')); return; }
        const row = list.rows[i];
        $('#row-label').value = row.label;
        setSwatch($('#row-color'), rowColor(list, i), rowColor2(list, i), row.gdir);
        $('#row-up').disabled = i === 0;
        $('#row-down').disabled = i === list.rows.length - 1;
        $('#row-add-above').disabled = $('#row-add-below').disabled = list.rows.length >= MAX_ROWS;
        $('#row-delete').disabled = list.rows.length <= 1;
        $('#row-clear').disabled = !row.items.length;
    }
    const rowIndex = () => cur().rows.findIndex((r) => r.id === editRowId);
    $('#row-label').addEventListener('input', (e) => {
        const list = cur(); const i = rowIndex(); if (i < 0) return;
        undoOnce('row-label-' + editRowId);
        list.rows[i].label = e.target.value.slice(0, 40);
        touched(); render();
    });
    $('#row-label').addEventListener('keydown', (e) => { if (isEnter(e)) closeDialog($('#dlg-row')); });
    $('#row-color').addEventListener('click', () => {
        const list = cur(); const i = rowIndex(); if (i < 0) return;
        const row = list.rows[i];
        openColorPicker({
            title: '行「' + (row.label || '名前なし') + '」の色',
            color: row.color, color2: row.color2, dir: row.gdir, autoColor: paletteOf(list)[i % paletteOf(list).length],
            exclude: 'row:' + row.id,
            apply: (c, c2, d) => { undoOnce('row-color-' + row.id); row.color = c; row.color2 = c2; row.gdir = d; touched(); render(); fillRowDialog(); },
        });
    });
    function swapRows(d) {
        const list = cur(); const i = rowIndex(); const j = i + d;
        if (i < 0 || j < 0 || j >= list.rows.length) return;
        pushUndo();
        [list.rows[i], list.rows[j]] = [list.rows[j], list.rows[i]];
        touched(); render(); fillRowDialog();
    }
    $('#row-up').addEventListener('click', () => swapRows(-1));
    $('#row-down').addEventListener('click', () => swapRows(1));
    function addRowAt(index) {
        const list = cur();
        if (list.rows.length >= MAX_ROWS) return null;
        pushUndo();
        const row = { id: uid(), label: presetLabel(list.preset, list.rows.length), color: null, color2: null, gdir: DEFAULT_DIR, items: [] };
        list.rows.splice(index, 0, row);
        touched(); render();
        return row;
    }
    $('#row-add-above').addEventListener('click', () => { const r = addRowAt(rowIndex()); if (r) openRowDialog(r.id); });
    $('#row-add-below').addEventListener('click', () => { const r = addRowAt(rowIndex() + 1); if (r) openRowDialog(r.id); });
    $('#row-clear').addEventListener('click', () => {
        const list = cur(); const i = rowIndex(); if (i < 0) return;
        pushUndo();
        list.pool.push(...list.rows[i].items); list.rows[i].items = [];
        touched(); render(); fillRowDialog();
    });
    $('#row-delete').addEventListener('click', () => {
        const list = cur(); const i = rowIndex(); if (i < 0 || list.rows.length <= 1) return;
        pushUndo();
        const [row] = list.rows.splice(i, 1);
        list.pool.push(...row.items);
        touched(); render();
        closeDialog($('#dlg-row'));
        toast('行「' + (row.label || '名前なし') + '」を消しました' + (row.items.length ? '。中身は未分類に移しました' : ''));
    });
    $('#btn-add-row').addEventListener('click', () => {
        const r = addRowAt(cur().rows.length);
        if (r) requestAnimationFrame(() => { const sc = $('#board-scroll'); sc.scrollTop = sc.scrollHeight; });
    });

    // ---------- アイテムの編集 ----------
    let editItemId = null;
    function openItemDialog(id) {
        editItemId = id;
        undoKey = null;
        fillItemDialog();
        openDialog($('#dlg-item'));
    }
    function fillItemDialog() {
        const list = cur(); const item = list.items[editItemId];
        if (!item) { closeDialog($('#dlg-item')); return; }
        const pv = $('#item-preview'); pv.textContent = '';
        const el = createItemEl(list, item); el.tabIndex = -1; pv.appendChild(el);
        const nameIn = $('#item-name');
        if (document.activeElement !== nameIn) nameIn.value = item.name;
        const col = itemColor(list, item);
        setSwatch($('#item-color'), col, itemColor2(list, item), item.gdir);
        $('#item-color-note').textContent = item.color ? '' : (col ? '自動' : '色なし');
        $('#item-image').innerHTML = icon('image-plus') + (item.img ? '画像を変える' : '画像を付ける');
        $('#item-image-remove').hidden = !item.img;
        const where = whereIs(list, item.id);
        const mv = $('#item-move'); mv.textContent = '';
        list.rows.forEach((r, i) => {
            const b = document.createElement('button');
            b.type = 'button'; b.textContent = r.label || '名前なし';
            const c = rowColor(list, i), c2 = rowColor2(list, i); b.style.background = paint(c, c2, r.gdir); b.style.color = inkFor(c, c2);
            if (where === r.id) b.setAttribute('aria-current', 'true');
            b.addEventListener('click', () => { pushUndo(); moveItem(item.id, r.id); touched(); render(); closeDialog($('#dlg-item')); });
            mv.appendChild(b);
        });
        const pb = document.createElement('button');
        pb.type = 'button'; pb.className = 'pool-chip'; pb.textContent = '未分類';
        if (where === 'pool') pb.setAttribute('aria-current', 'true');
        pb.addEventListener('click', () => { pushUndo(); moveItem(item.id, 'pool'); touched(); render(); closeDialog($('#dlg-item')); });
        mv.appendChild(pb);
    }
    $('#item-name').addEventListener('input', (e) => {
        const item = cur().items[editItemId]; if (!item) return;
        undoOnce('item-name-' + item.id);
        item.name = e.target.value.slice(0, 60);
        touched(); render(); fillItemDialog();
    });
    $('#item-name').addEventListener('keydown', (e) => { if (isEnter(e)) closeDialog($('#dlg-item')); });
    $('#item-color').addEventListener('click', () => {
        const list = cur(); const item = list.items[editItemId]; if (!item) return;
        openColorPicker({
            title: (item.name ? '「' + item.name + '」' : 'アイテム') + 'の色',
            color: item.color, color2: item.color2, dir: item.gdir, autoColor: itemColor(list, { ...item, color: null }),
            exclude: 'item:' + item.id,
            apply: (c, c2, d) => { undoOnce('item-color-' + item.id); item.color = c; item.color2 = c2; item.gdir = d; touched(); render(); fillItemDialog(); },
        });
    });
    $('#item-image').addEventListener('click', () => $('#file-item-image').click());
    $('#file-item-image').addEventListener('change', async (e) => {
        const f = e.target.files[0]; e.target.value = '';
        const item = cur().items[editItemId]; if (!f || !item) return;
        try {
            const { blob, ac } = await processImageFile(f);
            const imgId = uid();
            await ImageStore.put(imgId, blob);
            pushUndo();
            item.img = imgId; item.ac = ac;
            touched(); render(); fillItemDialog();
        } catch (err) { console.error(err); toast('この画像は読み込めませんでした'); }
    });
    $('#item-image-remove').addEventListener('click', () => {
        const item = cur().items[editItemId]; if (!item) return;
        pushUndo(); item.img = null; touched(); render(); fillItemDialog();
    });
    $('#item-dup').addEventListener('click', () => {
        const list = cur(); const item = list.items[editItemId]; if (!item) return;
        pushUndo();
        const copy = { ...item, id: uid() };
        list.items[copy.id] = copy;
        const arr = containerArr(list, whereIs(list, item.id));
        arr.splice(arr.indexOf(item.id) + 1, 0, copy.id);
        touched(); render();
        closeDialog($('#dlg-item'));
        toast('複製しました');
    });
    $('#item-delete').addEventListener('click', () => {
        const list = cur(); const item = list.items[editItemId]; if (!item) return;
        pushUndo();
        const arr = containerArr(list, whereIs(list, item.id));
        if (arr) arr.splice(arr.indexOf(item.id), 1);
        delete list.items[item.id];
        touched(); render();
        closeDialog($('#dlg-item'));
        toast('消しました。元に戻すで戻せます');
    });

    // ---------- アイテムを足す ----------
    function newItem(list, fields) {
        const it = { id: uid(), name: '', color: null, color2: null, gdir: DEFAULT_DIR, img: null, ac: null, ai: list.nextAi++, ...fields };
        list.items[it.id] = it;
        list.pool.push(it.id);
        return it;
    }
    const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|avif|svg|heic|heif)$/i;
    const isImageFile = (f) => (f.type ? f.type.startsWith('image/') : IMAGE_EXT.test(f.name));
    const nameFromFile = (f) => f.name.replace(/\.[^.]+$/, '').trim().slice(0, 60);
    // files: File の並び。opts.names: ファイル名を名前にするか。opts.sort: 場所とファイル名の順に並べる
    async function addImageFiles(files, opts = {}) {
        let imgs = [...files].filter(isImageFile);
        if (!imgs.length) { if (opts.sort) toast('画像が見つかりませんでした'); return; }
        if (opts.sort) {
            const key = (f) => f.tlmPath || f.webkitRelativePath || f.name;
            imgs.sort((a, b) => key(a).localeCompare(key(b), 'ja', { numeric: true }));
        }
        const useNames = opts.names !== false && data.settings.fileNames === 'on';
        const list = cur();
        let added = 0;
        const made = [];
        for (const f of imgs) {
            if (imgs.length > 5 && made.length % 5 === 0) toast('画像を読み込み中 ' + made.length + ' / ' + imgs.length);
            try {
                const { blob, ac } = await processImageFile(f);
                const imgId = uid();
                await ImageStore.put(imgId, blob);
                made.push({ img: imgId, ac, name: useNames ? nameFromFile(f) : '' });
            } catch (err) { console.error(err); }
        }
        if (made.length) {
            pushUndo();
            made.forEach((fields) => { newItem(list, fields); added++; });
            touched(); render();
            requestAnimationFrame(() => { const t = $('#tray-scroll'); t.scrollTop = t.scrollHeight; });
        }
        const failed = imgs.length - added;
        toast(added + ' 枚の画像を未分類に足しました' + (failed ? '。' + failed + ' 枚は読み込めませんでした' : ''));
    }
    $('#btn-add-image').addEventListener('click', () => $('#file-images').click());
    $('#file-images').addEventListener('change', (e) => { const fs = [...e.target.files]; e.target.value = ''; addImageFiles(fs); });
    document.addEventListener('paste', (e) => {
        if (/^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '') || document.querySelector('dialog[open]')) return;
        const files = [...(e.clipboardData ? e.clipboardData.files : [])];
        if (files.length) { e.preventDefault(); addImageFiles(files, { names: false }); }
    });
    window.addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
    window.addEventListener('drop', async (e) => {
        if (!e.dataTransfer || !e.dataTransfer.files.length) return;
        e.preventDefault();
        const entries = [...(e.dataTransfer.items || [])].filter((i) => i.kind === 'file' && i.webkitGetAsEntry).map((i) => i.webkitGetAsEntry()).filter(Boolean);
        if (entries.some((en) => en.isDirectory)) addImageFiles(await filesFromEntries(entries), { sort: true });
        else addImageFiles(e.dataTransfer.files);
    });
    // ドロップされたフォルダの中身（下のフォルダも）を File の並びにする
    async function filesFromEntries(entries) {
        const out = [];
        async function walk(en, path) {
            try {
                if (en.isFile) {
                    const f = await new Promise((res, rej) => en.file(res, rej));
                    f.tlmPath = path + f.name;
                    out.push(f);
                } else if (en.isDirectory) {
                    const reader = en.createReader();
                    for (;;) {
                        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
                        if (!batch.length) break;
                        for (const c of batch) await walk(c, path + en.name + '/');
                    }
                }
            } catch (err) { console.error(err); }
        }
        for (const en of entries) await walk(en, '');
        return out;
    }
    const folderIn = $('#file-folder');
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    $('#btn-add-folder').hidden = !('webkitdirectory' in folderIn) || isIOS;
    $('#btn-add-folder').addEventListener('click', () => folderIn.click());
    folderIn.addEventListener('change', (e) => { const fs = [...e.target.files]; e.target.value = ''; addImageFiles(fs, { sort: true }); });

    let textColor = null, textColor2 = null, textDir = DEFAULT_DIR;
    $('#btn-add-text').addEventListener('click', () => {
        $('#text-names').value = '';
        setTextColor(textColor, textColor2, textDir);
        openDialog($('#dlg-text'));
        setTimeout(() => $('#text-names').focus(), 50);
    });
    function setTextColor(c, c2, d) {
        textColor = c; textColor2 = c ? c2 || null : null; textDir = normDir(d);
        setSwatch($('#text-color'), textColor, textColor2, textDir);
        $('#text-color-note').textContent = c ? '' : '自動で色分けします';
    }
    $('#text-color').addEventListener('click', () => {
        openColorPicker({ title: '足すアイテムの色', color: textColor, color2: textColor2, dir: textDir, autoColor: null, exclude: null, apply: (c, c2, d) => setTextColor(c, c2, d) });
    });
    $('#btn-text-add').addEventListener('click', () => {
        const names = $('#text-names').value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((s) => s.slice(0, 60));
        if (!names.length) { toast('名前を書いてください'); return; }
        const list = cur();
        pushUndo();
        names.forEach((name) => newItem(list, { name, color: textColor, color2: textColor2, gdir: textDir }));
        touched(); render();
        closeDialog($('#dlg-text'));
        requestAnimationFrame(() => { const t = $('#tray-scroll'); t.scrollTop = t.scrollHeight; });
        toast(names.length + ' 個のアイテムを未分類に足しました');
    });

    // ---------- 名前・行の名前・色の組み合わせ ----------
    $('#btn-title').addEventListener('click', () => {
        const list = cur();
        $('#title-input').value = list.title;
        setSeg($('#title-preset'), list.preset, 'preset');
        renderPaletteList();
        undoKey = null;
        openDialog($('#dlg-title'));
    });
    function renderPaletteList() {
        const list = cur(); const box = $('#palette-list'); box.textContent = '';
        PALETTES.forEach((p) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('aria-pressed', String(list.palette === p.id));
            b.innerHTML = '<span class="palette-strip">' + p.colors.slice(0, 7).map((c) => '<i style="background:' + c + '"></i>').join('') + '</span>';
            b.append(p.name);
            b.addEventListener('click', () => {
                if (list.palette === p.id) return;
                pushUndo(); list.palette = p.id; touched(); render(); renderPaletteList();
            });
            box.appendChild(b);
        });
    }
    $('#title-input').addEventListener('input', (e) => {
        undoOnce('title');
        cur().title = e.target.value.slice(0, 60);
        touched(); render();
    });
    $('#title-input').addEventListener('keydown', (e) => { if (isEnter(e)) closeDialog($('#dlg-title')); });
    $('#title-preset').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const list = cur();
        pushUndo();
        list.preset = b.dataset.preset;
        list.rows.forEach((r, i) => { r.label = presetLabel(list.preset, i); });
        setSeg($('#title-preset'), list.preset, 'preset');
        touched(); render();
        toast('行の名前をそろえました');
    });
    $('#btn-title-ok').addEventListener('click', () => closeDialog($('#dlg-title')));

    // ---------- ティア表の一覧 ----------
    const fmtDate = (t) => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
    function renderLists() {
        const ul = $('#list-list'); ul.textContent = '';
        [...data.lists].sort((a, b) => b.updated - a.updated).forEach((l) => {
            const li = document.createElement('li');
            li.className = 'list-card' + (l.id === data.currentId ? ' current' : '');
            const open = document.createElement('button');
            open.type = 'button'; open.className = 'list-open';
            const mini = document.createElement('span'); mini.className = 'list-mini';
            l.rows.slice(0, 6).forEach((r, i) => { const s = document.createElement('i'); s.style.background = paint(rowColor(l, i), rowColor2(l, i), r.gdir); s.style.width = Math.min(100, 30 + r.items.length * 14) + '%'; mini.appendChild(s); });
            const meta = document.createElement('span'); meta.className = 'list-meta';
            const nm = document.createElement('span'); nm.className = 'list-name'; nm.textContent = l.title || 'ティア表';
            if (l.id === data.currentId) { const t = document.createElement('span'); t.className = 'current-tag'; t.textContent = '表示中'; nm.appendChild(t); }
            const sub = document.createElement('span'); sub.className = 'list-sub';
            sub.textContent = Object.keys(l.items).length + ' 個・' + fmtDate(l.updated) + ' 更新';
            meta.append(nm, sub);
            open.append(mini, meta);
            open.addEventListener('click', () => switchList(l.id));
            const dup = document.createElement('button');
            dup.type = 'button'; dup.className = 'icon-btn'; dup.innerHTML = icon('copy'); dup.setAttribute('aria-label', '「' + (l.title || 'ティア表') + '」を複製');
            dup.addEventListener('click', () => duplicateList(l.id));
            const del = document.createElement('button');
            del.type = 'button'; del.className = 'icon-btn'; del.innerHTML = icon('trash'); del.setAttribute('aria-label', '「' + (l.title || 'ティア表') + '」を消す');
            del.addEventListener('click', () => deleteList(l.id));
            li.append(open, dup, del);
            ul.appendChild(li);
        });
    }
    $('#btn-lists').addEventListener('click', () => { renderLists(); openDialog($('#dlg-lists')); });
    async function switchList(id) {
        if (id !== data.currentId) {
            data.currentId = id;
            selecting = false; selected.clear();
            undoStack.length = 0; updateUndoBtn();
            saveSoon();
            await ImageStore.preload(imageIdsOf(cur()));
            render();
            $('#board-scroll').scrollTop = 0;
        }
        closeDialog($('#dlg-lists'));
    }
    function duplicateList(id) {
        const src = data.lists.find((l) => l.id === id); if (!src) return;
        const copy = sanitizeList(JSON.parse(JSON.stringify(src)));
        copy.id = uid(); copy.title = (src.title || 'ティア表') + 'のコピー';
        copy.created = copy.updated = Date.now();
        data.lists.push(copy);
        saveSoon(); renderLists();
        toast('複製しました');
    }
    async function deleteList(id) {
        const l = data.lists.find((x) => x.id === id); if (!l) return;
        const ok = await confirmBox('「' + (l.title || 'ティア表') + '」を消しますか？\n消すと元に戻せません。');
        if (!ok) return;
        data.lists = data.lists.filter((x) => x.id !== id);
        if (!data.lists.length) data.lists.push(makeList('ティア表', 'letters', 5));
        if (data.currentId === id) {
            data.currentId = [...data.lists].sort((a, b) => b.updated - a.updated)[0].id;
            undoStack.length = 0; updateUndoBtn();
            await ImageStore.preload(imageIdsOf(cur()));
            render();
        }
        saveNow();
        cleanupImages();
        renderLists();
        toast('消しました');
    }

    // 新しいティア表
    let newPreset = 'letters', newRows = 5;
    function renderNewPreview() {
        $('#new-rows').textContent = String(newRows);
        setSeg($('#new-preset'), newPreset, 'preset');
        const p = PALETTES[0].colors;
        $('#new-preview').innerHTML = Array.from({ length: newRows }, (_, i) => {
            const c = p[i % p.length];
            const span = document.createElement('span');
            span.style.background = c; span.style.color = textColorFor(c); span.textContent = presetLabel(newPreset, i);
            return span.outerHTML;
        }).join('');
        $('#new-rows-minus').disabled = newRows <= 1;
        $('#new-rows-plus').disabled = newRows >= 12;
    }
    $('#btn-new-list').addEventListener('click', () => {
        $('#new-title').value = '';
        newPreset = 'letters'; newRows = 5;
        renderNewPreview();
        openDialog($('#dlg-new'));
    });
    $('#new-preset').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { newPreset = b.dataset.preset; renderNewPreview(); } });
    $('#new-rows-minus').addEventListener('click', () => { newRows = Math.max(1, newRows - 1); renderNewPreview(); });
    $('#new-rows-plus').addEventListener('click', () => { newRows = Math.min(12, newRows + 1); renderNewPreview(); });
    $('#btn-new-create').addEventListener('click', async () => {
        const l = makeList($('#new-title').value.trim().slice(0, 60) || 'ティア表', newPreset, newRows);
        data.lists.push(l);
        closeDialog($('#dlg-new'));
        await switchList(l.id);
        saveNow();
        toast('「' + l.title + '」を作りました');
    });

    // ---------- 設定 ----------
    const mqDark = window.matchMedia('(prefers-color-scheme: dark)');
    function applySettings() {
        const s = data.settings;
        if (s.appearance === 'auto') delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = s.appearance;
        document.body.dataset.size = s.size;
        document.body.dataset.names = s.names;
        document.body.dataset.itemStyle = s.itemStyle;
        document.body.dataset.font = s.font;
        const bg = getComputedStyle(document.body).getPropertyValue('--panel').trim();
        const meta = document.querySelector('meta[name="theme-color"]'); if (meta && bg) meta.content = bg;
        setSeg($('#set-appearance'), s.appearance);
        setSeg($('#set-size'), s.size);
        setSeg($('#set-names'), s.names);
        setSeg($('#set-item-style'), s.itemStyle);
        setSeg($('#set-font'), s.font);
        setSeg($('#set-file-names'), s.fileNames);
        setSeg($('#set-img-color'), s.imgColor);
    }
    if (mqDark.addEventListener) mqDark.addEventListener('change', applySettings);
    $('#btn-settings').addEventListener('click', () => openDialog($('#dlg-settings')));
    [['#set-appearance', 'appearance'], ['#set-size', 'size'], ['#set-names', 'names'], ['#set-item-style', 'itemStyle'], ['#set-font', 'font'], ['#set-file-names', 'fileNames'], ['#set-img-color', 'imgColor']].forEach(([sel, key]) => {
        $(sel).addEventListener('click', (e) => {
            const b = e.target.closest('button'); if (!b) return;
            data.settings[key] = b.dataset.v; applySettings(); saveSoon();
            if (key === 'imgColor') render();
        });
    });

    // 書き出し・読み込み
    function blobToDataUrl(b) { return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(b); }); }
    async function dataUrlToBlob(u) { return (await fetch(u)).blob(); }
    function downloadBlob(blob, name) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    const dateStamp = () => { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
    $('#btn-backup-out').addEventListener('click', async () => {
        saveNow();
        const images = {};
        for (const id of new Set(data.lists.flatMap(imageIdsOf))) {
            const b = await ImageStore.get(id);
            if (b) images[id] = await blobToDataUrl(b);
        }
        const out = { app: 'TierListMaker', appVersion: APP_VERSION, exported: new Date().toISOString(), lists: data.lists, images };
        downloadBlob(new Blob([JSON.stringify(out)], { type: 'application/json' }), 'tierlistmaker-' + dateStamp() + '.json');
        toast(data.lists.length + ' 件のティア表を書き出しました');
    });
    $('#btn-backup-in').addEventListener('click', () => $('#file-backup').click());
    $('#file-backup').addEventListener('change', async (e) => {
        const f = e.target.files[0]; e.target.value = '';
        if (!f) return;
        try {
            const p = JSON.parse(await f.text());
            if (!p || p.app !== 'TierListMaker' || !Array.isArray(p.lists)) throw new Error('not a backup');
            const lists = p.lists.map(sanitizeList).filter(Boolean);
            if (!lists.length) throw new Error('empty');
            const ok = await confirmBox(lists.length + ' 件のティア表を読み込みます。今あるティア表はそのまま残ります。', '読み込む');
            if (!ok) return;
            const images = p.images && typeof p.images === 'object' ? p.images : {};
            for (const id of Object.keys(images)) {
                try { await ImageStore.put(id, await dataUrlToBlob(images[id])); } catch (err) { console.error(err); }
            }
            lists.forEach((l) => {
                if (data.lists.some((x) => x.id === l.id)) l.id = uid();
                data.lists.push(l);
            });
            saveNow();
            closeDialog($('#dlg-settings'));
            await switchList(lists[0].id);
            toast(lists.length + ' 件のティア表を読み込みました');
        } catch (err) {
            console.error(err);
            toast('このファイルは読み込めませんでした');
        }
    });

    // ---------- 色選びパネル ----------
    let cp = null; // { opts, orig: [1色目, 2色目], cur: [1色目, 2色目], slot: 今いじっている色 0|1, hsl, adjusted }
    const cpDlg = $('#dlg-color');
    function openColorPicker(opts) {
        const pair = [opts.color || null, opts.color ? opts.color2 || null : null];
        if (!opts.color && opts.color2 && opts.autoColor) pair[1] = opts.color2;
        const d = normDir(opts.dir);
        cp = { opts, orig: [...pair], cur: [...pair], dir: d, origDir: d, slot: 0, adjusted: false };
        $('#color-title').textContent = opts.title;
        cp.hsl = intHslFor(effAt(0) || '#7f7fff');
        renderPicker();
        openDialog(cpDlg);
    }
    const effAt = (k) => (k === 0 ? cp.cur[0] || cp.opts.autoColor || null : cp.cur[1]);
    const isGrad = () => !!cp.cur[1];
    function applyCp() { cp.opts.apply(cp.cur[0], cp.cur[1], cp.dir); }
    function setSlot(k) { cp.slot = k; cp.hsl = intHslFor(effAt(k) || '#7f7fff'); }
    function renderPicker() {
        const list = cur();
        const e0 = effAt(0), grad = isGrad(), eff = effAt(cp.slot);
        const pv = $('#cp-preview');
        pv.style.background = paint(e0, cp.cur[1], cp.dir) || 'transparent';
        pv.style.color = e0 ? inkFor(e0, cp.cur[1]) : 'var(--muted)';
        pv.textContent = grad ? (cp.cur[0] || '自動') + ' → ' + cp.cur[1] : (cp.cur[0] ? cp.cur[0] : (e0 ? '自動' : '色なし'));
        setSeg($('#cp-mode'), grad ? 'grad' : 'one');
        const slots = $('#cp-slot');
        slots.hidden = !grad;
        slots.querySelectorAll('button').forEach((b) => {
            const k = Number(b.dataset.v);
            b.setAttribute('aria-pressed', String(cp.slot === k));
            b.querySelector('i').style.background = effAt(k) || 'transparent';
        });
        $('#cp-dir-sec').hidden = !grad;
        $('#cp-dir').querySelectorAll('button').forEach((b) => {
            const d = Number(b.dataset.d);
            b.setAttribute('aria-pressed', String(d === cp.dir));
            if (grad) b.style.background = paint(e0, cp.cur[1], d);
        });
        const mk = (box, colors) => {
            box.textContent = '';
            colors.forEach((c) => {
                const b = document.createElement('button');
                b.type = 'button'; b.style.setProperty('--sw', c); b.setAttribute('aria-label', c);
                b.setAttribute('aria-pressed', String(cp.cur[cp.slot] === c));
                b.addEventListener('click', () => pickColor(c, true));
                box.appendChild(b);
            });
        };
        mk($('#cp-recent'), data.recentColors);
        $('#cp-recent-sec').hidden = !data.recentColors.length;
        mk($('#cp-theme'), paletteOf(list));
        // ほかの項目と同じ色（2 色のものは 2 色とも写す）
        const others = [];
        const seen = new Set();
        const addOther = (name, c1, c2, d) => { c2 = c2 || null; d = normDir(d); const k = c1 + '|' + (c2 ? c2 + '|' + d : '') + '|' + name; if (!seen.has(k)) { seen.add(k); others.push({ name, c1, c2, d }); } };
        list.rows.forEach((r, i) => { if ('row:' + r.id !== cp.opts.exclude) addOther(r.label || '名前なし', rowColor(list, i), rowColor2(list, i), r.gdir); });
        Object.values(list.items).forEach((it) => { if (it.color && 'item:' + it.id !== cp.opts.exclude) addOther(it.name || 'アイテム', it.color, it.color2, it.gdir); });
        const ob = $('#cp-others'); ob.textContent = '';
        others.forEach((o) => {
            const b = document.createElement('button');
            b.type = 'button'; b.style.setProperty('--sw', paint(o.c1, o.c2, o.d));
            b.setAttribute('aria-pressed', String(cp.cur[0] === o.c1 && cp.cur[1] === o.c2 && (!o.c2 || cp.dir === o.d)));
            b.innerHTML = '<i></i><span></span>'; b.querySelector('span').textContent = o.name;
            b.addEventListener('click', () => {
                cp.cur = [o.c1, o.c2]; if (o.c2) cp.dir = o.d; applyCp(); addRecent(o.c1);
                cp.adjusted = false; closeDialog(cpDlg);
            });
            ob.appendChild(b);
        });
        $('#cp-others-sec').hidden = !others.length;
        $('#cp-auto').disabled = cp.slot === 1 || cp.cur[0] === null;
        $('#cp-revert').disabled = cp.cur[0] === cp.orig[0] && cp.cur[1] === cp.orig[1] && cp.dir === cp.origDir;
        $('#cp-native').value = eff || '#7f7fff';
        renderSliders();
    }
    function renderSliders() {
        const { h, s, l } = cp.hsl;
        const curHex = hslToHex(h, s, l);
        const tracks = {
            h: 'linear-gradient(to right,' + [0, 60, 120, 180, 240, 300, 359].map((x) => hslToHex(x, s, l)).join(',') + ')',
            s: 'linear-gradient(to right,' + hslToHex(h, 0, l) + ',' + hslToHex(h, 100, l) + ')',
            l: 'linear-gradient(to right,#000,' + hslToHex(h, s, 50) + ',#fff)',
        };
        cpDlg.querySelectorAll('.cd-item').forEach((it) => {
            const ch = it.dataset.ch;
            const sl = it.querySelector('.cd-slider');
            sl.style.setProperty('--track', tracks[ch]);
            sl.style.setProperty('--cur', curHex);
            const r = it.querySelector('input[type="range"]');
            if (Number(r.value) !== cp.hsl[ch]) r.value = cp.hsl[ch];
            const inp = it.querySelector('.cd-input');
            if (document.activeElement !== inp) inp.value = cp.hsl[ch];
        });
    }
    // close: 1 色のときは選んだら閉じる。グラデーションのときは続けてもう 1 色を選べるように開いたまま
    function pickColor(c, close) {
        c = c ? normHex(c) : null;
        if (cp.slot === 1 && !c) return;
        cp.cur[cp.slot] = c;
        applyCp();
        if (c) { addRecent(c); cp.hsl = intHslFor(c); }
        if (close && !isGrad()) { cp.adjusted = false; closeDialog(cpDlg); return; }
        if (!c) cp.hsl = intHslFor(effAt(0) || '#7f7fff');
        renderPicker();
    }
    $('#cp-mode').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.v === 'grad' && !isGrad()) {
            const base = effAt(0) || hslToHex(cp.hsl.h, cp.hsl.s, cp.hsl.l);
            if (!effAt(0)) cp.cur[0] = base;
            const h = intHslFor(base);
            cp.cur[1] = hslToHex((h.h + 50) % 360, h.s, h.l);
            setSlot(1);
        } else if (b.dataset.v === 'one' && isGrad()) {
            cp.cur[1] = null;
            setSlot(0);
        } else return;
        applyCp(); renderPicker();
    });
    const dirBox = $('#cp-dir');
    DIRS.forEach((d) => {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.d = String(d);
        b.setAttribute('aria-label', ['上', '右上', '右', '右下', '下', '左下', '左', '左上'][DIRS.indexOf(d)] + 'へ');
        dirBox.appendChild(b);
    });
    dirBox.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        cp.dir = Number(b.dataset.d); applyCp(); renderPicker();
    });
    $('#cp-slot').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        setSlot(Number(b.dataset.v)); renderPicker();
    });
    function addRecent(c) {
        data.recentColors = [c, ...data.recentColors.filter((x) => x !== c)].slice(0, 8);
        saveSoon();
    }
    function setChannel(ch, v, commit) {
        const max = ch === 'h' ? 359 : 100;
        v = Math.round(Number(v));
        if (!Number.isFinite(v)) return;
        if (ch === 'h') v = ((v % 360) + 360) % 360; else v = Math.max(0, Math.min(max, v));
        cp.hsl = { ...cp.hsl, [ch]: v };
        const hex = hslToHex(cp.hsl.h, cp.hsl.s, cp.hsl.l);
        hslMemo.set(hex, { ...cp.hsl });
        cp.cur[cp.slot] = hex; cp.adjusted = true;
        applyCp();
        renderPicker();
        if (commit) saveSoon();
    }
    cpDlg.querySelectorAll('.cd-item').forEach((it) => {
        const ch = it.dataset.ch;
        const r = it.querySelector('input[type="range"]');
        r.addEventListener('input', () => setChannel(ch, r.value, false));
        r.addEventListener('change', () => setChannel(ch, r.value, true));
        const inp = it.querySelector('.cd-input');
        inp.addEventListener('focus', () => inp.select());
        inp.addEventListener('input', () => {
            const v = Number(inp.value); const max = ch === 'h' ? 359 : 100;
            if (inp.value !== '' && Number.isInteger(v) && v >= 0 && v <= max) setChannel(ch, v, false);
        });
        const fix = () => { const v = Number(inp.value); if (inp.value !== '' && Number.isFinite(v)) setChannel(ch, Math.max(0, Math.min(ch === 'h' ? 359 : 100, v)), true); inp.value = cp.hsl[ch]; };
        inp.addEventListener('change', fix);
        inp.addEventListener('keydown', (e) => { if (isEnter(e)) { e.preventDefault(); fix(); inp.blur(); } });
        it.querySelectorAll('[data-step]').forEach((b) => {
            const step = Number(b.dataset.step);
            let t1 = 0, t2 = 0;
            const once = () => setChannel(ch, cp.hsl[ch] + step, false);
            const end = () => { if (t1 || t2) { clearTimeout(t1); clearInterval(t2); t1 = t2 = 0; saveSoon(); } };
            b.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                e.preventDefault();
                once();
                t1 = setTimeout(() => { t2 = setInterval(once, 60); }, 400);
            });
            ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => b.addEventListener(t, end));
            b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); once(); } });
            b.addEventListener('contextmenu', (e) => e.preventDefault());
        });
    });
    $('#cp-native').addEventListener('input', (e) => {
        const c = normHex(e.target.value); if (!c) return;
        cp.cur[cp.slot] = c; cp.hsl = intHslFor(c); applyCp(); renderPicker();
    });
    $('#cp-native').addEventListener('change', (e) => { const c = normHex(e.target.value); if (c) pickColor(c, false); });
    $('#cp-auto').addEventListener('click', () => pickColor(null, true));
    $('#cp-revert').addEventListener('click', () => {
        cp.cur = [...cp.orig]; cp.dir = cp.origDir; cp.adjusted = false;
        applyCp();
        setSlot(0);
        renderPicker();
    });
    cpDlg.addEventListener('close', () => {
        if (cp && cp.adjusted && cp.cur[cp.slot]) addRecent(cp.cur[cp.slot]);
        cp = null;
    });

    // ---------- 動かす（長押し・ドラッグ） ----------
    const ghost = $('#drag-ghost');
    const boardScroll = $('#board-scroll'), trayScroll = $('#tray-scroll');
    let press = null; // { id, el, pointerId, type, x0, y0, timer }
    let drag = null;  // { id, el, ph, offX, offY, x, y, raf }

    document.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('#board .item, #pool .item');
        if (!el || drag) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        press = { id: el.dataset.id, el, pointerId: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, timer: 0, moved: false, mod: e.ctrlKey || e.metaKey || e.shiftKey };
        if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
            e.preventDefault(); // 文字の選択を始めない
        } else {
            el.classList.add('pressing');
            press.timer = setTimeout(() => { if (press) beginDrag(press.x0, press.y0); }, LONG_PRESS_MS);
        }
    });
    window.addEventListener('pointermove', (e) => {
        if (drag) { if (e.pointerId === drag.pointerId) { drag.x = e.clientX; drag.y = e.clientY; moveDrag(); } return; }
        if (!press || e.pointerId !== press.pointerId) return;
        const d = Math.hypot(e.clientX - press.x0, e.clientY - press.y0);
        if (press.type === 'mouse' || press.type === 'pen') {
            if (d > 5) { beginDrag(e.clientX, e.clientY); }
        } else if (d > 8) {
            cancelPress(); // スクロールとみなす
        }
    });
    function endPointer(e, cancelled) {
        if (drag) { if (!e || e.pointerId === drag.pointerId) finishDrag(cancelled); return; }
        if (!press || (e && e.pointerId !== press.pointerId)) return;
        const p = press;
        cancelPress();
        if (cancelled || !e) return;
        if (selecting || p.mod) { if (!selecting) selecting = true; toggleSelect(p.id); }
        else openItemDialog(p.id);
    }
    window.addEventListener('pointerup', (e) => endPointer(e, false));
    window.addEventListener('pointercancel', (e) => endPointer(e, true));
    window.addEventListener('blur', () => endPointer(null, true));
    document.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.item')) e.preventDefault(); });
    function cancelPress() {
        if (!press) return;
        clearTimeout(press.timer);
        press.el.classList.remove('pressing');
        press = null;
    }

    function beginDrag(x, y) {
        const p = press; if (!p) return;
        clearTimeout(p.timer);
        p.el.classList.remove('pressing');
        press = null;
        const rect = p.el.getBoundingClientRect();
        const list = cur();
        // 選ぶモードでは、押したアイテムも選んで、選んだものをまとめて動かす
        if (selecting && !selected.has(p.id)) { selected.add(p.id); applySelection(); }
        const ids = selecting ? selectedInOrder(list) : [p.id];
        const els = new Set(ids.map((id) => document.querySelector('#board .item[data-id="' + CSS.escape(id) + '"], #pool .item[data-id="' + CSS.escape(id) + '"]')).filter(Boolean));
        const countBadge = () => { const c = document.createElement('span'); c.className = 'drag-count'; c.textContent = String(ids.length); return c; };
        const ph = createItemEl(list, list.items[p.id]);
        ph.classList.add('placeholder'); ph.tabIndex = -1; ph.dataset.ph = '1';
        if (ids.length > 1) ph.appendChild(countBadge());
        p.el.parentNode.insertBefore(ph, p.el);
        els.forEach((el) => { el.style.display = 'none'; });
        ghost.textContent = '';
        if (ids.length > 1) {
            const st = document.createElement('div'); st.className = 'stack';
            const other = list.items[ids.find((id) => id !== p.id)];
            const u = createItemEl(list, other); u.classList.add('under');
            const g = createItemEl(list, list.items[p.id]); g.classList.add('top');
            st.append(u, g, countBadge());
            ghost.appendChild(st);
        } else ghost.appendChild(createItemEl(list, list.items[p.id]));
        ghost.classList.add('on');
        document.body.classList.add('dragging');
        drag = { id: p.id, ids, el: p.el, els, ph, pointerId: p.pointerId, offX: p.x0 - rect.left, offY: p.y0 - rect.top, x, y, raf: 0, lastT: performance.now() };
        if (p.type === 'touch' && navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { } }
        moveDrag();
        drag.raf = requestAnimationFrame(autoScroll);
    }
    function moveDrag() {
        if (!drag) return;
        ghost.style.transform = 'translate(' + (drag.x - drag.offX) + 'px,' + (drag.y - drag.offY) + 'px)';
        placePlaceholder();
    }
    function targetAt(x, y) {
        const hit = document.elementFromPoint(x, y);
        if (!hit) return null;
        if (hit.closest('#tray')) return pool;
        const tier = hit.closest('.tier');
        if (tier) return tier.querySelector('.items');
        return null;
    }
    function placePlaceholder() {
        const box = targetAt(drag.x, drag.y);
        document.querySelectorAll('.items.drop-target').forEach((b) => { if (b !== box) b.classList.remove('drop-target'); });
        if (!box) return;
        box.classList.add('drop-target');
        const kids = [...box.children].filter((c) => c !== drag.ph && !drag.els.has(c));
        let before = null;
        for (const c of kids) {
            const r = c.getBoundingClientRect();
            if (drag.y < r.top) { before = c; break; }
            if (drag.y <= r.bottom && drag.x < r.left + r.width / 2) { before = c; break; }
        }
        if (before) { if (drag.ph.nextSibling !== before || drag.ph.parentNode !== box) box.insertBefore(drag.ph, before); }
        else if (box.lastElementChild !== drag.ph) box.appendChild(drag.ph);
    }
    function autoScroll(t) {
        if (!drag) return;
        const dt = Math.min(50, t - drag.lastT); drag.lastT = t;
        let moved = false;
        [boardScroll, trayScroll].forEach((sc) => {
            const r = sc.getBoundingClientRect();
            if (drag.x < r.left || drag.x > r.right || drag.y < r.top - 30 || drag.y > r.bottom + 30) return;
            const edge = Math.min(60, r.height / 4);
            let v = 0;
            if (drag.y < r.top + edge) v = -(r.top + edge - drag.y) / edge;
            else if (drag.y > r.bottom - edge) v = (drag.y - (r.bottom - edge)) / edge;
            if (v) { const before = sc.scrollTop; sc.scrollTop += Math.max(-1, Math.min(1, v)) * dt * 0.9; if (sc.scrollTop !== before) moved = true; }
        });
        if (moved) placePlaceholder();
        drag.raf = requestAnimationFrame(autoScroll);
    }
    function finishDrag(cancelled) {
        const d = drag; drag = null;
        cancelAnimationFrame(d.raf);
        ghost.classList.remove('on'); ghost.textContent = '';
        document.body.classList.remove('dragging');
        document.querySelectorAll('.items.drop-target').forEach((b) => b.classList.remove('drop-target'));
        const box = d.ph.parentNode;
        if (!cancelled && box) {
            const toRow = box.dataset.row;
            const idx = [...box.children].filter((c) => !d.els.has(c)).indexOf(d.ph);
            if (commitMove(() => moveItems(d.ids, toRow, idx)) && selecting) selected.clear();
        }
        render();
    }

    // キー操作
    document.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA)$/.test(tag) && !document.querySelector('dialog[open]')) {
            e.preventDefault(); undo(); return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('item') && e.target.closest('#board, #pool')) {
            e.preventDefault();
            if (selecting) toggleSelect(e.target.dataset.id); else openItemDialog(e.target.dataset.id);
            return;
        }
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'a' && !/^(INPUT|TEXTAREA)$/.test(tag) && !document.querySelector('dialog[open]') && Object.keys(cur().items).length) {
            e.preventDefault(); selectAll(); return;
        }
        if (e.key === 'Escape' && selecting && !document.querySelector('dialog[open]')) setSelecting(false);
    });
    $('#btn-undo').addEventListener('click', undo);

    // ---------- 画像にする ----------
    function wrapText(ctx, text, maxW, maxLines) {
        const lines = []; let line = '';
        for (const ch of [...text]) {
            if (ch === '\n') { lines.push(line); line = ''; continue; }
            if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; } else line += ch;
        }
        if (line) lines.push(line);
        if (lines.length > maxLines) {
            const cut = lines.slice(0, maxLines);
            let last = cut[maxLines - 1];
            while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
            cut[maxLines - 1] = last + '…';
            return cut;
        }
        return lines;
    }
    function rr(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    // 2 色目があれば、CSS の linear-gradient と同じ向きと長さのグラデーション
    function fillOf(ctx, x, y, w, h, c1, c2, dir) {
        if (!c2) return c1;
        const a = normDir(dir) * Math.PI / 180, vx = Math.sin(a), vy = -Math.cos(a);
        const half = Math.abs(w / 2 * vx) + Math.abs(h / 2 * vy), cx = x + w / 2, cy = y + h / 2;
        const g = ctx.createLinearGradient(cx - vx * half, cy - vy * half, cx + vx * half, cy + vy * half);
        g.addColorStop(0, c1); g.addColorStop(1, c2);
        return g;
    }
    async function renderExport(includePool) {
        const list = cur();
        const S = 2, T = 88, G = 6, P = 6, LW = 108, COLS = 8;
        const FONT = getComputedStyle(document.body).fontFamily;
        if (data.settings.font === 'round' && document.fonts) {
            try { await Promise.all(['500 13px', '700 16px'].map((f) => document.fonts.load(f + ' "Zen Maru Gothic"', 'あA'))); } catch (e) { }
        }
        const dark = lum(getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#ffffff') < 100;
        const STRIP = data.settings.itemStyle === 'strip', CARD = dark ? '#33313f' : '#ffffff';
        const BG = dark ? '#16151d' : '#ffffff', LINE = dark ? '#33313f' : '#dedbe8', FG = dark ? '#eeecf6' : '#22202c', CELL = dark ? '#1f1e29' : '#f6f5fa';
        const ids = imageIdsOf(list);
        const imgs = new Map();
        await Promise.all(ids.map(async (id) => { const u = ImageStore.urls.get(id); if (u) { try { imgs.set(id, await loadImageEl(u)); } catch (e) { } } }));
        const rows = list.rows.map((r, i) => ({ label: r.label, color: rowColor(list, i), color2: rowColor2(list, i), dir: r.gdir, items: r.items }));
        if (includePool && list.pool.length) rows.push({ label: '未分類', color: dark ? '#3a3848' : '#d9d6e4', items: list.pool, pool: true });
        const W = LW + P * 2 + COLS * T + (COLS - 1) * G + 4;
        const heights = rows.map((r) => P * 2 + Math.max(1, Math.ceil(r.items.length / COLS)) * (T + G) - G);
        const HEAD = 64;
        const H = HEAD + heights.reduce((a, b) => a + b + 2, 0) + 14;
        const c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
        const ctx = c.getContext('2d'); ctx.scale(S, S);
        ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = FG; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.font = '700 26px ' + FONT;
        const tl = wrapText(ctx, list.title || 'ティア表', W - 32, 1)[0] || '';
        ctx.fillText(tl, 16, HEAD / 2 + 2);
        let y = HEAD;
        ctx.fillStyle = LINE; ctx.fillRect(0, y, W, H - y - 12);
        rows.forEach((r, ri) => {
            const h = heights[ri];
            y += 2;
            ctx.fillStyle = fillOf(ctx, 2, y, LW, h, r.color, r.color2, r.dir); ctx.fillRect(2, y, LW, h);
            ctx.fillStyle = CELL; ctx.fillRect(LW + 2, y, W - LW - 4, h);
            ctx.fillStyle = r.pool ? FG : inkFor(r.color, r.color2);
            ctx.textAlign = 'center';
            const fs = r.label.length > 3 ? 17 : 30;
            ctx.font = '700 ' + fs + 'px ' + FONT;
            const ls = wrapText(ctx, r.label, LW - 12, Math.max(1, Math.floor((h - 8) / (fs * 1.2))));
            ls.forEach((t, i) => ctx.fillText(t, 2 + LW / 2, y + h / 2 + (i - (ls.length - 1) / 2) * fs * 1.2));
            r.items.forEach((id, k) => {
                const it = list.items[id];
                const x = LW + 2 + P + (k % COLS) * (T + G), iy = y + P + Math.floor(k / COLS) * (T + G);
                ctx.save(); rr(ctx, x, iy, T, T, 10); ctx.clip();
                const im = it.img && imgs.get(it.img);
                const icol = it.img ? itemColor(list, it) : null, icol2 = it.img ? itemColor2(list, it) : null;
                if (im) {
                    const s = Math.max(T / im.naturalWidth, T / im.naturalHeight);
                    const w = im.naturalWidth * s, hh = im.naturalHeight * s;
                    ctx.fillStyle = CELL; ctx.fillRect(x, iy, T, T);
                    ctx.drawImage(im, x + (T - w) / 2, iy + (T - hh) / 2, w, hh);
                    if (it.name && data.settings.names !== 'off') {
                        ctx.font = '600 13px ' + FONT; ctx.textAlign = 'center';
                        ctx.fillStyle = icol ? fillOf(ctx, x, iy, T, T, icol, icol2, it.gdir) : 'rgba(15,12,25,.62)'; ctx.fillRect(x, iy + T - 20, T, 20);
                        ctx.fillStyle = icol ? bandInk(icol, icol2, it.gdir) : '#fff';
                        ctx.fillText(wrapText(ctx, it.name, T - 6, 1)[0], x + T / 2, iy + T - 10);
                    }
                } else {
                    const col = itemColor(list, it) || '#888888', col2 = itemColor2(list, it);
                    const cfill = fillOf(ctx, x, iy, T, T, col, col2, it.gdir);
                    const sw = STRIP ? 8 : 0;
                    if (STRIP) {
                        ctx.fillStyle = LINE; ctx.fillRect(x, iy, T, T);
                        ctx.fillStyle = CARD; ctx.fillRect(x + 1, iy + 1, T - 2, T - 2);
                        ctx.fillStyle = cfill; ctx.fillRect(x, iy, sw, T);
                        ctx.fillStyle = FG;
                    } else {
                        ctx.fillStyle = cfill; ctx.fillRect(x, iy, T, T);
                        ctx.fillStyle = inkFor(col, col2);
                    }
                    ctx.textAlign = 'center';
                    ctx.font = '700 16px ' + FONT;
                    const ls2 = wrapText(ctx, it.name || '', T - 10 - sw, 4);
                    ls2.forEach((t, i) => ctx.fillText(t, x + sw / 2 + T / 2, iy + T / 2 + (i - (ls2.length - 1) / 2) * 19));
                }
                ctx.restore();
                if (icol) { ctx.save(); rr(ctx, x + 1.5, iy + 1.5, T - 3, T - 3, 9); ctx.strokeStyle = fillOf(ctx, x, iy, T, T, icol, icol2, it.gdir); ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
            });
            y += h;
        });
        return canvasToBlob(c, 'image/png');
    }
    let exportBlob = null, exportUrl = null;
    const fileName = () => ((cur().title || 'ティア表').replace(/[\\/:*?"<>|]/g, '_') || 'tierlist') + '.png';
    async function refreshExport() {
        $('#btn-export-save').disabled = $('#btn-export-share').disabled = true;
        exportBlob = await renderExport($('#export-pool').checked);
        if (exportUrl) URL.revokeObjectURL(exportUrl);
        exportUrl = URL.createObjectURL(exportBlob);
        $('#export-img').src = exportUrl;
        $('#btn-export-save').disabled = false;
        const canShare = !!(navigator.canShare && navigator.canShare({ files: [new File([exportBlob], fileName(), { type: 'image/png' })] }));
        $('#btn-export-share').hidden = !canShare;
        $('#btn-export-share').disabled = !canShare;
        $('#export-note').textContent = canShare ? '「共有」から写真に保存したり、ほかのアプリに送ったりできます。' : '';
    }
    $('#btn-export').addEventListener('click', async () => {
        $('#export-img').removeAttribute('src');
        openDialog($('#dlg-export'));
        await refreshExport();
    });
    $('#export-pool').addEventListener('change', refreshExport);
    $('#btn-export-save').addEventListener('click', () => { if (exportBlob) { downloadBlob(exportBlob, fileName()); toast('画像を保存しました'); } });
    $('#btn-export-share').addEventListener('click', async () => {
        if (!exportBlob) return;
        try { await navigator.share({ files: [new File([exportBlob], fileName(), { type: 'image/png' })], title: cur().title }); }
        catch (e) { if (e && e.name !== 'AbortError') toast('共有できませんでした'); }
    });

    // ---------- 起動 ----------
    async function init() {
        fillIcons(document);
        loadData();
        applySettings();
        $('#version').textContent = 'v' + APP_VERSION;
        if (window.VersionHistory) VersionHistory.attach($('#version'), 'version.json');
        updateUndoBtn();
        render();
        await ImageStore.open();
        await ImageStore.preload(imageIdsOf(cur()));
        render();
        saveNow();
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
        cleanupImages();
        fillImageColors();
        if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
        window.__tlm = { data: () => data, cur, render, moveItem, selected, ImageStore, renderExport, APP_VERSION, undo, intHslFor, hslToHex, imageColorOf };
        document.body.dataset.ready = '1';
    }
    init();
})();
