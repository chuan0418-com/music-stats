/* 匯出教學：一步一步的示意畫面。點標示的位置或按「下一步」都會前進。 */
(function (root) {
  'use strict';
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return e; };

  // ---------- 示意畫面的零件；hit 是這一步要按的地方 ----------
  let go = () => {};
  const part = (hit, cls, ...kids) => {
    const e = el(hit ? 'button' : 'div', cls + (hit ? ' hit' : ''), ...kids);
    if (hit) { e.type = 'button'; e.onclick = () => { if (e.classList.contains('done')) return; e.classList.add('done'); setTimeout(go, 280); }; }
    return e;
  };
  const row = (label, on, hit, sub) => part(hit, 'm-row' + (on ? ' on' : ''), el('span', 'm-box'), el('span', '', label, sub && el('small', '', sub)));
  const btn = (label, hit, main) => part(hit, 'm-btn' + (main ? ' main' : ''), label);
  const line = (...k) => el('div', 'm-line', ...k);
  const head = (t, ...k) => el('div', 'm-head', el('b', '', t), ...k);
  const mail = (from, subject, hit, label) => [head('收件匣'), el('div', 'm-mail', el('small', '', from), el('b', '', subject)), line(btn(label, hit, true))];
  const upload = () => [el('div', 'm-file', el('span', 'm-zip', 'ZIP'), el('span', '', '下載的檔案')), el('div', 'm-down', '↓'), part(true, 'm-drop', '匯入檔案')];

  const GUIDES = {
    youtube: {
      name: 'YouTube／YouTube Music', wait: '通常當天可下載',
      steps: [
        { t: '登入 Google 帳號', b: '開啟 Google 匯出，並從右上角確認目前登入的是聽音樂時使用的帳號。', tip: '若使用品牌帳戶聽音樂，請先切換至該帳戶。', link: ['開啟 Google 匯出', 'https://takeout.google.com/'],
          m: () => [head('Google 匯出', part(true, 'm-ava', '你')), el('p', 'm-p', '選取要納入的資料'), row('雲端硬碟', true), row('相簿', true)] },
        { t: '取消全選', b: '系統預設選取所有產品，請先按「取消全選」。', m: () => [head('帳戶資料', btn('取消全選', true)), row('雲端硬碟', true), row('相簿', true), row('YouTube 和 YouTube Music', true)] },
        { t: '選取 YouTube', b: '捲動至頁面下方，勾選「YouTube 和 YouTube Music」。', m: () => [head('帳戶資料'), row('雲端硬碟', false), row('相簿', false), row('YouTube 和 YouTube Music', false, true)] },
        { t: '開啟資料選項', b: '在 YouTube 項目中，按「包含所有 YouTube 資料」。', m: () => [row('YouTube 和 YouTube Music', true), line(btn('多種格式')), line(btn('包含所有 YouTube 資料', true))] },
        { t: '選取觀看記錄', b: '按「取消全選」，勾選「觀看記錄」後按「確定」。', tip: '部分版本的選項名稱為「記錄」。', m: () => [head('YouTube 內容選項', btn('取消全選')), row('留言', false), row('播放清單', false), row('觀看記錄', false, true), row('影片', false)] },
        { t: '將格式改為 JSON', b: '按「多種格式」，將「記錄」的格式由 HTML 改為 JSON，再按「確定」。', tip: 'HTML 格式同樣支援，但讀取較慢。', m: () => [head('YouTube 格式'), el('div', 'm-set', el('span', '', '記錄'), part(true, 'm-sel', el('s', '', 'HTML'), ' JSON'))] },
        { t: '建立匯出作業', b: '按「下一步」，檔案類型選擇 .zip，再按「建立匯出作業」。', tip: '本網站不支援 .tgz 格式。', m: () => [head('選擇檔案類型'), el('div', 'm-set', el('span', '', '傳送方式'), el('span', 'm-val', '電子郵件')), el('div', 'm-set', el('span', '', '檔案類型'), el('span', 'm-val', '.zip')), line(btn('建立匯出作業', true, true))] },
        { t: '下載檔案', b: '檔案準備完成後，Google 會寄送電子郵件，請從信中下載。', tip: '下載連結的有效期限約為 7 天。', m: () => mail('Google 匯出', '您的 Google 資料已可下載', true, '下載封存檔案') },
        { t: '匯入檔案', b: '無須解壓縮。若有多個 ZIP 檔，請一併選取。', end: true, m: upload },
      ],
    },
    spotify: {
      name: 'Spotify', wait: '最長需 30 天',
      steps: [
        { t: '開啟帳戶隱私權頁面', b: '請使用瀏覽器登入 Spotify。', link: ['開啟 Spotify 帳戶隱私權', 'https://www.spotify.com/account/privacy/'], m: () => [head('帳戶'), part(false, 'm-item', '編輯個人檔案'), part(true, 'm-item', '帳戶隱私權'), part(false, 'm-item', '通知設定')] },
        { t: '選取長期串流播放記錄', b: '在下載資料的區塊中，勾選「長期串流播放記錄」，內容包含註冊至今的完整紀錄。', tip: '英文介面的名稱為 Extended streaming history。', m: () => [head('下載你的資料'), row('帳戶資料', false, false, '過去一年'), row('長期串流播放記錄', false, true, '註冊至今'), row('技術日誌資訊', false)] },
        { t: '選取帳戶資料（選用）', b: '帳戶資料約 5 天可下載，僅包含過去一年的紀錄。可先匯入使用，之後再補上完整紀錄。', m: () => [head('下載你的資料'), row('帳戶資料', false, true, '過去一年'), row('長期串流播放記錄', true, false, '註冊至今'), row('技術日誌資訊', false)] },
        { t: '送出要求', b: '按「要求資料」送出申請。', m: () => [head('下載你的資料'), row('帳戶資料', true, false, '過去一年'), row('長期串流播放記錄', true, false, '註冊至今'), line(btn('要求資料', true, true))] },
        { t: '確認電子郵件', b: 'Spotify 會寄送確認信，完成確認後才會開始準備資料。', tip: '若未收到，請檢查垃圾郵件匣。', m: () => mail('Spotify', '確認你的資料要求', true, '確認') },
        { t: '等待通知', b: '帳戶資料約 5 天，長期串流播放記錄最久 30 天，兩者會分別通知。', ics: true, m: () => [head('等待中'), el('div', 'm-set', el('span', '', '帳戶資料'), el('span', 'm-val', '約 5 天')), el('div', 'm-set', el('span', '', '長期串流播放記錄'), el('span', 'm-val', '最久 30 天')), line(btn('已收到通知', true))] },
        { t: '匯入檔案', b: '從信中下載 ZIP 檔，無須解壓縮。下載連結有期限，請儘早下載。', end: true, m: upload },
      ],
    },
  };

  root.Guide = {
    mount(box, { ics, load, save }) {
      let who = null, at = 0;
      try { const s = JSON.parse(load() || 'null'); if (s && GUIDES[s.who] && GUIDES[s.who].steps[s.at]) ({ who, at } = s); } catch { /* 舊資料壞了就從頭來 */ }
      const pick = el('div', 'g-pick'), stage = el('div', 'g-stage'), all = el('details', 'g-all');
      pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', '選擇平台');
      box.replaceChildren(pick, stage, all);
      const move = (n, focus) => { at = Math.max(0, Math.min(GUIDES[who].steps.length - 1, n)); save(JSON.stringify({ who, at })); draw(); if (focus) { const f = stage.querySelector(focus); if (f) f.focus({ preventScroll: true }); } };

      function draw() {
        pick.replaceChildren(...Object.entries(GUIDES).map(([k, g]) => { const b = el('button', '', el('b', '', g.name), el('span', '', g.wait)); b.type = 'button'; b.setAttribute('aria-pressed', k === who); b.onclick = () => { if (k !== who) { who = k; move(0); } pick.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); stage.scrollIntoView({ block: 'nearest' }); }; return b; }));
        stage.hidden = all.hidden = !who; if (!who) return;
        const g = GUIDES[who], s = g.steps[at], last = at === g.steps.length - 1;
        go = () => { if (last) location.hash = '#home'; else move(at + 1, '.g-next'); };
        const dots = el('div', 'g-dots', ...g.steps.map((x, i) => { const b = el('button', i < at ? 'past' : ''); b.type = 'button'; b.setAttribute('aria-label', `第 ${i + 1} 步：${x.t}`); if (i === at) b.setAttribute('aria-current', 'step'); b.onclick = () => move(i, '[aria-current]'); return b; }));
        const back = el('button', 'btn line', '上一步'); back.type = 'button'; back.disabled = at === 0; back.onclick = () => move(at - 1, at > 1 ? '.g-back' : '.g-next'); back.classList.add('g-back');
        const next = el('button', 'btn dark g-next', last ? '前往匯入' : '下一步'); next.type = 'button'; next.onclick = go;
        const link = s.link && el('a', 'btn dark g-link', s.link[0]); if (link) { link.href = s.link[1]; link.target = '_blank'; link.rel = 'noopener noreferrer'; next.classList.replace('dark', 'line'); }
        const cal = s.ics && el('button', 'btn dark', '加入行事曆提醒'); if (cal) { cal.type = 'button'; cal.onclick = ics; next.classList.replace('dark', 'line'); }
        const words = el('div', 'g-words', el('p', 'g-count', `第 ${at + 1} 步，共 ${g.steps.length} 步`), el('h2', '', s.t), el('p', 'g-body', s.b), s.tip && el('p', 'g-tip', s.tip), (link || cal) && el('div', 'row', link || cal));
        words.setAttribute('aria-live', 'polite');
        const mock = el('figure', 'mock', el('div', 'm-screen', ...s.m()), el('figcaption', '', '示意圖，實際畫面可能不同'));
        stage.replaceChildren(dots, el('div', 'g-main', mock, el('div', '', words, el('div', 'row g-nav', back, next))));
        const opened = all.open;
        all.replaceChildren(el('summary', '', '顯示所有步驟'), el('ol', '', ...g.steps.map((x) => el('li', '', el('b', '', x.t), el('br'), x.b, x.tip && ' ' + x.tip)))); all.open = opened;
      }
      draw();
    },
  };
})(self);
