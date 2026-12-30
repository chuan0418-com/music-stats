/* 讀檔（含 ZIP）、保存狀態。可在 Worker 或主執行緒執行。 */
(function (root) {
  'use strict';
  const { Core } = root;
  const LIMIT = 700 * 1024 * 1024; // 單一紀錄檔解壓後上限

  // 只讀 ZIP 目錄和需要的檔案，不把整包載入記憶體
  async function zipEntries(file) {
    const tailLen = Math.min(file.size, 65557 + 20), tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
    let e = -1;
    for (let i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('ZIP 檔不完整，請重新下載');
    let size = tail.getUint32(e + 12, true), off = tail.getUint32(e + 16, true);
    if ((off === 0xffffffff || size === 0xffffffff) && e >= 20 && tail.getUint32(e - 20, true) === 0x07064b50) {
      const at = Number(tail.getBigUint64(e - 12, true)), z = new DataView(await file.slice(at, at + 56).arrayBuffer());
      size = Number(z.getBigUint64(40, true)); off = Number(z.getBigUint64(48, true));
    }
    const buf = await file.slice(off, off + size).arrayBuffer(), v = new DataView(buf), out = [], dec = new TextDecoder();
    for (let p = 0; p + 46 <= v.byteLength && v.getUint32(p, true) === 0x02014b50;) {
      const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
      const o = { name: dec.decode(new Uint8Array(buf, p + 46, nl)), method: v.getUint16(p + 10, true), csize: v.getUint32(p + 20, true), size: v.getUint32(p + 24, true), at: v.getUint32(p + 42, true) };
      for (let x = p + 46 + nl, end = x + xl; x + 4 <= end;) { // zip64 欄位
        const id = v.getUint16(x, true), len = v.getUint16(x + 2, true); let q = x + 4;
        if (id === 1) for (const f of ['size', 'csize', 'at']) if (o[f] === 0xffffffff && q + 8 <= x + 4 + len) { o[f] = Number(v.getBigUint64(q, true)); q += 8; }
        x += 4 + len;
      }
      out.push(o); p += 46 + nl + xl + cl;
    }
    return out;
  }
  async function zipStream(file, e) {
    if (e.size > LIMIT) throw new Error('檔案過大，瀏覽器無法處理');
    const h = new DataView(await file.slice(e.at, e.at + 30).arrayBuffer());
    const s = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), blob = file.slice(s, s + e.csize);
    if (e.method === 0) return new Response(blob);
    if (e.method !== 8) throw new Error('不支援此壓縮格式');
    return new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw')));
  }
  const zipText = async (file, e) => (await zipStream(file, e)).text();

  // Apple 的匯出檔是 ZIP 裡再包 Apple_Media_Services.zip
  const INNER = /Apple[ _]?Media[ _]?Services[^/]*\.zip$/i;
  async function collect(file, depth = 0) {
    let found = [];
    for (const e of await zipEntries(file)) {
      const kind = Core.kindOf(e.name);
      if (kind) found.push({ ...e, kind, file });
      else if (depth < 2 && INNER.test(e.name)) found = found.concat(await collect(await (await zipStream(file, e)).blob(), depth + 1));
    }
    return found;
  }

  // ---------- 這台裝置上的保存（使用者勾選才會用到） ----------
  const db = (mode, fn) => new Promise((ok, no) => {
    const r = indexedDB.open('first-listen', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('s', mode), q = fn(t.objectStore('s')); t.oncomplete = () => { ok(q && q.result); r.result.close(); }; t.onerror = () => no(t.error); };
  });

  function create(post) {
    let plays = [];
    const done = (extra) => post({ type: 'result', data: plays.length ? Core.build(plays) : null, ...extra });
    async function add(files) {
      const report = []; let fresh = [];
      for (const f of files) {
        try {
          let n = 0; const errors = report.length;
          const take = (p) => { n += p.length; fresh = fresh.concat(p); };
          const sig = new Uint8Array(await f.slice(0, 4).arrayBuffer());
          if (sig[0] === 0x50 && sig[1] === 0x4b) {
            post({ type: 'progress', text: `開啟 ${f.name}` });
            const want = await collect(f);
            // 同一包已有觀看記錄時，不必再讀「我的活動」
            const has = want.some((e) => e.kind === 'youtube');
            for (const e of want) if (!(has && e.kind === 'activity')) {
              post({ type: 'progress', text: `讀取 ${e.name.split('/').pop()}` });
              try { take(Core.parse(await zipText(e.file, e), e.kind) || []); }
              catch (x) { report.push({ file: e.name.split('/').pop(), error: x instanceof SyntaxError ? 'JSON 不完整，請重新匯出，或改選 HTML 格式' : x.message }); }
            }
            if (!want.length) { report.push({ file: f.name, error: '檔案中沒有播放紀錄。Spotify 請選擇「長期串流播放記錄」，YouTube 請選擇「觀看記錄」，Apple Music 請選擇「Apple 媒體服務資訊」' }); continue; }
          } else if (sig[0] === 0x1f && sig[1] === 0x8b) { report.push({ file: f.name, error: '不支援 .tgz，請在 Google 匯出改選 .zip 重新匯出' }); continue; }
          else {
            post({ type: 'progress', text: `讀取 ${f.name}` });
            if (/Play Activity.*\.csv$/i.test(f.name)) { report.push({ file: f.name, error: '這個檔案沒有歌手資料，請改選整個 ZIP' }); continue; }
            const p = Core.parse(await f.text(), Core.kindOf(f.name));
            if (!p) { report.push({ file: f.name, error: '無法辨識此檔案，請選擇原始的 ZIP 檔' }); continue; }
            take(p);
          }
          if (n || report.length === errors) report.push({ file: f.name, n });
        } catch (x) { report.push({ file: f.name, error: x instanceof SyntaxError ? '檔案內容不完整，請重新下載' : x.message }); }
      }
      if (fresh.length) { post({ type: 'progress', text: '整理歌曲中' }); plays = Core.dedupe(plays.concat(fresh)); }
      done({ report });
    }
    return async (m) => {
      try {
        if (m.type === 'add') { if (m.replace) plays = (m.keep && (await db('readonly', (s) => s.get('plays')))) || []; await add(m.files); }
        else if (m.type === 'plays') { plays = m.plays; done({ sample: true }); }
        else if (m.type === 'reset') { plays = []; post({ type: 'cleared' }); }
        else if (m.type === 'save') { await db('readwrite', (s) => s.put(plays, 'plays')); post({ type: 'saved' }); }
        else if (m.type === 'forget') { await db('readwrite', (s) => s.delete('plays')); post({ type: 'forgot' }); }
        else if (m.type === 'load') { const p = await db('readonly', (s) => s.get('plays')); if (p && p.length) { plays = p; done({ restored: true }); } }
      } catch (x) { post({ type: 'error', op: m.type, text: x.message || String(x) }); }
    };
  }
  root.Engine = { create, zipEntries, zipText };
})(typeof self !== 'undefined' ? self : globalThis);
