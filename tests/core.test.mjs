// 執行：node --test tests/core.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
globalThis.self = globalThis;
for (const f of ['t2s', 'core', 'engine', 'sample']) (0, eval)(fs.readFileSync(new URL(`../public/${f}.js`, import.meta.url), 'utf8'));
const S = (ts, n, a, ms) => ({ ts, ms_played: ms, master_metadata_track_name: n, master_metadata_album_artist_name: a, spotify_track_uri: 'u:' + n });
const Y = (time, title, ch, id, header = 'YouTube') => ({ header, title: 'Watched ' + title, titleUrl: 'https://www.youtube.com/watch?v=' + id, subtitles: [{ name: ch }], time });
const sp = (r) => Core.parse(JSON.stringify(r), 'spotify'), yt = (r) => Core.parse(JSON.stringify(r), 'youtube');

test('MV、Topic、Spotify 合併，並取最早的一次', () => {
  const d = Core.build([...sp([S('2022-04-22T10:00:00Z', '夜裡的歌', '測試歌手', 200000)]), ...yt([Y('2021-10-03T13:33:55Z', '測試歌手【夜里的歌】Official Music Video', '測試歌手頻道', 'aaaaaaaaaaa'), Y('2023-01-01T00:00:00Z', '夜裡的歌', '測試歌手 - Topic', 'bbbbbbbbbbb', 'YouTube Music')])]);
  assert.equal(d.songs.length, 1); assert.equal(d.songs[0].first, Date.parse('2021-10-03T13:33:55Z')); assert.equal(d.songs[0].on, 'Y'); assert.deepEqual(d.songs[0].n, [1, 1, 1, 0]);
});
test('伴奏版不合併，olive 不會被當成 live', () => {
  const d = Core.build(yt([Y('2022-01-01T00:00:00Z', '夜裡的歌', '歌手 - Topic', 'aaaaaaaaaaa', 'YouTube Music'), Y('2022-01-02T00:00:00Z', '夜裡的歌（伴奏）', '歌手', 'bbbbbbbbbbb', 'YouTube Music')]));
  assert.equal(d.songs.length, 2); assert.equal(Core.variant('Olive discovery'), Core.variant('x')); assert.notEqual(Core.variant('x (Live)'), Core.variant('x'));
});
test('Spotify 未滿 30 秒不算，一般影片不算歌', () => {
  const d = Core.build([...sp([S('2022-01-01T00:00:00Z', 'A song', 'B', 29999)]), ...yt([Y('2022-01-01T00:00:00Z', '開箱新手機', '科技頻道', 'ccccccccccc')])]);
  assert.equal(d.songs.length, 0);
});
test('新舊匯出與基本版重疊時不重複計算，循環播放要保留', () => {
  const full = sp([S('2022-09-17T04:54:29Z', 'X', 'Y', 200000), S('2022-09-17T04:54:28Z', 'X', 'Y', 200000), S('2022-09-17T04:57:49Z', 'X', 'Y', 200000)]);
  const basic = Core.parse(JSON.stringify([{ endTime: '2022-09-17 04:54', artistName: 'Y', trackName: 'X', msPlayed: 200000 }, { endTime: '2022-09-18 04:54', artistName: 'Y', trackName: 'X', msPlayed: 200000 }]), 'spotify-basic');
  assert.equal(Core.dedupe([...full, ...basic]).length, 3);
});
const APPLE_HEAD = 'Country,Date Played,Hours,Play Duration Milliseconds,Play Count,Track Description\r\n';
test('Apple Music：次數、UTC 小時、引號欄位、跳過不算、重複匯入不累加', () => {
  const p = Core.parse(APPLE_HEAD + 'TW,20220103,"5, 6",400000,2,"歌手 - 夜裡的歌, ""版本"" - 續"\r\nTW,20220104,7,1000,0,歌手 - 跳過\r\n');
  assert.equal(p.length, 2); assert.equal(p[0].a, '歌手'); assert.equal(p[0].n, '夜裡的歌, "版本" - 續');
  assert.equal(p[0].t, Date.UTC(2022, 0, 3, 5)); assert.equal(p[1].t, Date.UTC(2022, 0, 3, 6));
  assert.equal(Core.dedupe(p.concat(p)).length, 2);
});
test('Apple Music 與 Spotify 合併同一首歌', () => {
  const d = Core.build([...sp([S('2022-04-22T10:00:00Z', '夜裡的歌', '歌手', 200000)]), ...Core.parse(APPLE_HEAD + 'TW,20210103,5,200000,1,歌手 - 夜里的歌\n', 'apple')]);
  assert.equal(d.songs.length, 1); assert.equal(d.songs[0].on, 'A'); assert.deepEqual(d.songs[0].n, [1, 0, 0, 1]);
  assert.deepEqual(d.songs[0].time, { 2021: [0, 0, 0, 200000], 2022: [200000, 0, 0, 0] });
});
// 只存不壓縮的最小 ZIP
function zip(name, data) {
  const file = Buffer.from(name), local = Buffer.alloc(30), central = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(file.length, 26);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(file.length, 28);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt32LE(46 + file.length, 12); end.writeUInt32LE(30 + file.length + data.length, 16);
  return Buffer.concat([local, file, data, central, file, end]);
}
test('Apple 的 ZIP 裡包 ZIP', async () => {
  let r; const h = Engine.create((m) => { if (m.type === 'result') r = m; });
  const inner = zip('Apple Music Activity/Apple Music - Play History Daily Tracks.csv', Buffer.from(APPLE_HEAD + 'TW,20210103,5,200000,1,歌手 - 歌\n'));
  await h({ type: 'add', files: [new File([zip('Apple_Media_Services.zip', inner)], 'apple.zip')] });
  assert.equal(r.report[0].n, 1); assert.equal(r.data.songs[0].title, '歌');
});
test('Spotify 歌曲 ID 取最近一次的，舊 ID 可能已下架', () => {
  const play = (ts, id) => ({ ...S(ts, '歌', '歌手', 200000), spotify_track_uri: 'spotify:track:' + id });
  const d = Core.build(sp([play('2020-01-01T00:00:00Z', 'a'.repeat(22)), play('2024-01-01T00:00:00Z', 'b'.repeat(22))]));
  assert.equal(d.songs[0].cover.s, 'b'.repeat(22));
});
test('各語系日期', () => {
  const at = (...a) => new Date(...a).getTime();
  assert.equal(Core.parseDate('2026年12月23日 凌晨12:33:17 CST'), at(2026, 11, 23, 0, 33, 17)); assert.equal(Core.parseDate('2021年8月9日 晚上10:55:33 CST'), at(2021, 7, 9, 22, 55, 33));
  assert.equal(Core.parseDate('2021年8月9日 中午12:05:00 CST'), at(2021, 7, 9, 12, 5)); assert.equal(Core.parseDate('Dec 23, 2026, 12:33:17\u202fAM CST'), at(2026, 11, 23, 0, 33, 17));
  assert.equal(Core.parseDate('23 Dec 2026, 14:33:17 GMT'), at(2026, 11, 23, 14, 33, 17)); assert.equal(Core.parseDate('2026/12/23 5:33:17 JST'), at(2026, 11, 23, 5, 33, 17));
});
test('HTML 匯出', () => {
  const p = Core.parse('<html><div class="outer-cell x"><p class="mdl-typography--title">YouTube Music<br></p><div class="content-cell mdl-typography--body-1">Watched <a href="https://music.youtube.com/watch?v=aaaaaaaaaaa">A &amp; B</a><br><a href="https://www.youtube.com/channel/UC1">C - Topic</a><br>2022年1月2日 下午3:04:05 CST<br></div></div></html>', 'youtube');
  assert.equal(p.length, 1); assert.equal(p[0].n, 'A & B'); assert.equal(p[0].p, 'M'); assert.equal(p[0].t, new Date(2022, 0, 2, 15, 4, 5).getTime());
});
test('錯誤檔案有說明', async () => {
  let r; const h = Engine.create((m) => { if (m.type === 'result') r = m; });
  await h({ type: 'add', files: [new File(['hello'], 'a.txt'), new File([zlib.gzipSync('x')], 'a.tgz'), new File([new Uint8Array([0x50, 0x4b, 3, 4, 0])], 'b.zip')] });
  assert.equal(r.report.length, 3); assert.ok(r.report.every((x) => x.error)); assert.equal(r.data, null);
});
test('範例資料可以建立', () => { const d = Core.build(makeSample()); assert.ok(d.songs.length >= 12); });
test('看過範例資料後新增檔案，不會蓋掉裝置上儲存的紀錄', async () => {
  const store = new Map();
  globalThis.indexedDB = { open() { const r = {}; queueMicrotask(() => { r.result = { close() {}, transaction() { const t = {}; queueMicrotask(() => t.oncomplete()); t.objectStore = () => ({ put: (v, k) => ({ result: store.set(k, v) }), get: (k) => ({ result: store.get(k) }) }); return t; } }; r.onsuccess(); }); return r; } };
  let r; const h = Engine.create((m) => { if (m.type === 'result') r = m; });
  const file = (ts, n) => new File([JSON.stringify([S(ts, n, 'A', 200000)])], 'Streaming_History_Audio_0.json');
  await h({ type: 'add', files: [file('2022-01-01T00:00:00Z', '舊歌')] }); await h({ type: 'save' });
  await h({ type: 'plays', plays: makeSample() });
  await h({ type: 'add', files: [file('2023-01-01T00:00:00Z', '新歌')], replace: true, keep: true });
  delete globalThis.indexedDB;
  assert.deepEqual(r.data.songs.map((s) => s.title), ['舊歌', '新歌']);
});
test('往年今日：跨年的前後幾天，年數照週年日算', () => {
  const at = (...a) => new Date(...a).getTime(), now = at(2026, 11, 30);
  assert.deepEqual(Core.anniversary(at(2024, 0, 1), now), { off: 2, ago: 3 });
  assert.deepEqual(Core.anniversary(at(2024, 11, 30), now), { off: 0, ago: 2 });
  assert.ok(Core.anniversary(at(2026, 11, 31), at(2027, 0, 1)).off > 3); // 昨天才第一次聽到
  assert.ok(Core.anniversary(now, now).off > 3);
});
test('同一次播放在不同匯出中，保留有歌名的那筆', () => {
  const url = 'https://www.youtube.com/watch?v=aaaaaaaaaaa', time = '2022-01-01T00:00:00Z';
  const gone = yt([{ header: 'YouTube Music', title: 'Watched ' + url, titleUrl: url, time }]), full = yt([Y(time, '歌', '手 - Topic', 'aaaaaaaaaaa', 'YouTube Music')]);
  for (const plays of [[...gone, ...full], [...full, ...gone]]) assert.deepEqual(Core.build(plays).songs.map((s) => s.title), ['歌']);
});
test('歌名結尾的引號要保留', () => {
  const t = (title) => Core.parse(JSON.stringify([{ header: 'YouTube', title, titleUrl: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', subtitles: [{ name: 'c' }], time: '2022-01-01T00:00:00Z' }]), 'youtube')[0].n;
  assert.equal(t('觀看了 歌手「晴天」'), '歌手「晴天」'); assert.equal(t('觀看了「晴天」'), '晴天'); assert.equal(t('已觀看：晴天'), '晴天'); assert.equal(t('「歌手」MV を視聴しました'), '「歌手」MV');
});
test('ZIP 內紀錄檔讀不到時，只顯示錯誤，不另外報「已讀取 0 筆」', async () => {
  const name = Buffer.from('Streaming_History_Audio_0.json'), body = Buffer.from('[{');
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(name.length, 26);
  const dir = Buffer.alloc(46); dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt32LE(body.length, 20); dir.writeUInt32LE(body.length, 24); dir.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt32LE(dir.length + name.length, 12); end.writeUInt32LE(local.length + name.length + body.length, 16);
  let r; const h = Engine.create((m) => { if (m.type === 'result') r = m; });
  await h({ type: 'add', files: [new File([local, name, body, dir, name, end], 'a.zip')] });
  assert.equal(r.report.length, 1); assert.ok(r.report[0].error);
});
test('佔位圖至少 50 種，每一種都能產生', () => {
  (0, eval)(fs.readFileSync(new URL('../public/art.js', import.meta.url), 'utf8'));
  const all = Array.from({ length: Art.count }, (_, i) => Art.svg(i));
  assert.ok(Art.count >= 50); assert.equal(new Set(all).size, Art.count);
  for (const s of all) assert.doesNotMatch(s, /undefined|NaN|\[object/);
});

test('往年今日沒有相近日期時改列最接近的', () => {
  const song = (first) => ({ first: +new Date(first), n: [1, 0, 0] }), now = +new Date(2027, 0, 1);
  assert.equal(Core.onThisDay([song('2024-01-01T12:00')], now).kind, 'day');
  assert.equal(Core.onThisDay([song('2024-01-03T12:00')], now).kind, 'near');
  const far = Core.onThisDay([song('2024-03-01T12:00'), song('2024-06-01T12:00')], now);
  assert.equal(far.kind, 'closest'); assert.equal(far.list.length, 1);
  assert.equal(Core.onThisDay([song('2027-01-01T08:00')], now).kind, 'none');
});

test('播放器優先用 YouTube，格式不對的 ID 不嵌入', () => {
  const youtube = 'abcdefghijk', spotify = 'A'.repeat(22);
  assert.match(Core.embed({ t: youtube, v: '', s: spotify }, true).src, /youtube-nocookie\.com\/embed\/abcdefghijk\?.*autoplay=1/);
  assert.doesNotMatch(Core.embed({ t: '', v: youtube, s: '' }, false).src, /autoplay/);
  assert.match(Core.embed({ t: '', v: '', s: spotify }, true).src, /open\.spotify\.com\/embed\/track\//);
  assert.equal(Core.embed({ t: '', v: '"><x', s: '../x' }, true), null);
});

test('YouTube 播放器附 Spotify 備用', () => {
  const youtube = 'abcdefghijk', spotify = 'A'.repeat(22);
  assert.match(Core.embed({ t: youtube, v: '', s: spotify }, true).fallback.src, /open\.spotify\.com/);
  assert.equal(Core.embed({ t: youtube, v: '', s: '' }, true).fallback, null);
});

test('辨認 App 內建瀏覽器', () => {
  assert.equal(Core.inApp('Mozilla/5.0 (iPhone) Mobile/15E148 Safari Line/14.1.0'), 'line');
  for (const ua of ['Mobile/15E148 Instagram 300.0', 'Mobile/15E148 Barcelona 320.0', '[FBAN/FBIOS;FBAV/400.0]', 'Linux; Android 14; Pixel 8; wv) Chrome/120']) assert.equal(Core.inApp(ua), 'other');
  for (const ua of ['(iPhone) Version/17.0 Mobile/15E148 Safari/604.1', '(Linux; Android 14) Chrome/120 Mobile Safari/537.36', '(Windows NT 10.0) Chrome/120 Safari/537.36']) assert.equal(Core.inApp(ua), null);
});
