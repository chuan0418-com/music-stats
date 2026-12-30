// 輸出短片：node promo/render.mjs [編號...]；加 --stills 只截幾格檢查用。需要 Edge 與 ffmpeg。
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, 'out'), FPS = 30;
const stills = process.argv.includes('--stills'), wanted = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
mkdirSync(out, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), 'promo-'));
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--allow-file-access-from-files', '--no-first-run', pathToFileURL(join(here, 'index.html')).href + '#render']);
const port = await new Promise((ok, no) => {
  let log = '';
  edge.stderr.on('data', (d) => { log += d; const m = /ws:\/\/127\.0\.0\.1:(\d+)\//.exec(log); if (m) ok(m[1]); });
  edge.on('exit', () => no(new Error('Edge 啟動失敗\n' + log)));
});

let send, ws, tries = 0;
try {
  let page;
  while (!page) page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page' && t.url.includes('index.html'));
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await once(ws, 'open');
  let id = 0; const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id); };
  send = async (expression) => {
    const n = ++id, reply = new Promise((ok) => pending.set(n, ok));
    ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    const m = await reply;
    if (m.error || m.result.exceptionDetails) throw new Error(JSON.stringify(m.error || m.result.exceptionDetails));
    return m.result.result.value;
  };
  // 剛開頁時可能還在導向，執行環境會被換掉，所以用輪詢
  while (!(await send('!!self.Promo').catch(() => false))) { if (++tries > 200) throw new Error('網頁載入失敗'); await new Promise((r) => setTimeout(r, 50)); }
  const list = await send('Promo.ready.then(() => Promo.list.map(({slug, bpm, key, length}) => ({slug, bpm, key, length})))');
  const frame = async (v, t) => Buffer.from((await send(`Promo.draw(${v}, ${t}), document.getElementById('c').toDataURL('image/jpeg', 0.94)`)).split(',')[1], 'base64');

  for (const [v, video] of list.entries()) {
    if (wanted.length && !wanted.includes(v + 1)) continue;
    const name = `${String(v + 1).padStart(2, '0')}-${video.slug}`;
    if (stills) {
      for (const [k, t] of [2.5, 6.8, video.length - 0.2].entries()) writeFileSync(join(out, `${name}-${k}.jpg`), await frame(v, t));
      continue;
    }
    const wav = join(out, `${name}.wav`);
    writeFileSync(wav, music(video));
    const ffmpeg = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wav,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', join(out, `${name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = once(ffmpeg, 'close');
    for (let i = 0; i < video.length * FPS; i++) if (!ffmpeg.stdin.write(await frame(v, i / FPS))) await once(ffmpeg.stdin, 'drain');
    ffmpeg.stdin.end();
    const [code] = await done;
    if (code) throw new Error(`ffmpeg 失敗：${name}`);
    rmSync(wav);
    console.log(name);
  }
} finally {
  ws?.close();
  const closed = once(edge, 'exit'); edge.kill(); await closed;
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* Edge 還鎖著暫存檔時留給系統清 */ }
}

// 自己合成的原創配樂：和弦鋪底、分解和弦、低音與輕拍。沒有版權問題。
function music({ bpm, key, length }) {
  const rate = 44100, data = new Float32Array(Math.ceil(length * rate)), beat = 60 / bpm;
  const hz = (semi) => 261.63 * 2 ** ((semi + key) / 12);
  const chords = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]];
  const tone = (at, dur, freq, gain, decay) => {
    for (let i = Math.floor(at * rate), n = 0; n < dur * rate && i < data.length; i++, n++) {
      const t = n / rate, env = Math.min(1, t / 0.012) * Math.exp(-t * decay) * Math.min(1, (dur - t) / 0.05);
      data[i] += gain * env * (Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(4 * Math.PI * freq * t));
    }
  };
  for (let bar = 0; bar * beat * 4 < length; bar++) {
    const chord = chords[bar % 4], start = bar * beat * 4;
    for (const s of chord) tone(start, beat * 4, hz(s), 0.035, 0.35);
    tone(start, beat * 2, hz(chord[0] - 24), 0.16, 1.4); tone(start + beat * 2, beat * 2, hz(chord[0] - 24), 0.12, 1.4);
    for (let e = 0; e < 8; e++) tone(start + (e * beat) / 2, beat, hz(chord[[0, 1, 2, 3, 2, 1, 2, 1][e]] + 12), 0.07, 5);
    if (bpm >= 90) for (let b = 0; b < 4; b++) tone(start + b * beat, 0.16, 62, 0.22, 26);
  }
  const wav = Buffer.alloc(44 + data.length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + data.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(data.length * 2, 40);
  data.forEach((x, i) => { const fade = Math.min(1, i / (rate * 0.2), (data.length - i) / (rate * 1.2)); wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x * fade * 1.3)) * 32767), 44 + i * 2); });
  return wav;
}
