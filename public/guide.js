/* 匯出教學：一步一步的示意畫面。按紅框會走到同一步的下一個畫面，「下一步」直接跳到下一步。帳戶皆為虛構。 */
(function (root) {
  'use strict';
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return e; };

  // ---------- 示意畫面的零件；hit 是這一步要按的地方 ----------
  let go = () => {}, tap = () => {};
  const part = (hit, cls, ...kids) => {
    const e = el(hit ? 'button' : 'div', cls + (hit ? ' hit' : ''), ...kids);
    if (hit) { e.type = 'button'; e.onclick = () => { if (e.classList.contains('done')) return; e.classList.add('done'); setTimeout(tap, 280); }; }
    return e;
  };
  const row = (label, on, hit, sub) => part(hit, 'm-row' + (on ? ' on' : ''), el('span', 'm-box'), el('span', '', label, sub && el('small', '', sub)));
  const btn = (label, hit, main) => part(hit, 'm-btn' + (main ? ' main' : ''), label);
  const line = (...k) => el('div', 'm-line', ...k);
  const head = (t, ...k) => el('div', 'm-head', el('b', '', t), ...k);
  const mail = (from, subject, hit, label) => [head('收件匣'), el('div', 'm-mail', el('small', '', from), el('b', '', subject)), line(btn(label, hit, true))];
  const upload = () => [el('div', 'm-file', el('span', 'm-zip', 'ZIP'), el('span', '', '下載的檔案')), el('div', 'm-down', '↓'), part(true, 'm-drop', '匯入檔案')];

  // ---------- Google 帳戶與 Google 匯出的示意畫面（依 2026 年 12 月的實際介面） ----------
  const G = {
    page: (title, ...k) => el('div', 'gx', el('div', 'gx-top', el('span', '', 'Google 帳戶'), el('span', 'gx-ava', '王')), title && el('div', 'gx-title', el('span', '', '←'), title), el('div', 'gx-body', ...k)),
    card: (...k) => el('div', 'gx-card', ...k),
    item: (t, sub, hit) => part(hit, 'gx-item', el('b', '', t), sub && el('small', '', sub)),
    step: (n, t, note, ...k) => el('div', 'gx-card', el('div', 'gx-step', el('i', '', n), el('span', '', t), note && el('small', '', note)), ...k),
    link: (t, hit) => part(hit, 'gx-link', t),
    chip: (t, hit) => part(hit, 'gx-chip', t),
    btn: (t, hit) => part(hit, 'gx-btn', t),
    prod: (t, sub, on, hit, ...chips) => el('div', 'gx-prod' + (on ? ' on' : ''), el('div', '', el('b', '', t), el('small', '', sub)), part(hit, 'gx-box' + (on ? ' on' : ''), el('span', 'sr', '選取 ' + t)), chips.length > 0 && el('div', 'gx-chips', ...chips)),
    opt: (t, on, hit) => part(hit, 'gx-opt' + (on ? ' on' : ''), el('span', 'gx-box' + (on ? ' on' : '')), t),
    dialog: (title, sub, body, hit) => el('div', 'gx dim', el('div', 'gx-dlg', el('b', 'gx-dt', title), el('small', '', sub), el('div', 'gx-db', ...body), el('div', 'gx-da', el('span', 'gx-link', '取消'), G.link('確定', hit)))),
    fmt: (t, v, hit) => el('div', 'gx-fmt', el('span', '', t), part(hit, 'gx-sel', v, el('i', '', '▾'))),
  };
  const YT = 'YouTube 和 YouTube Music', YTS = '觀看記錄、搜尋記錄、影片、留言，以及您在 YouTube 和 YouTube Music 上建立的其他內容';
  const pick1 = (...k) => G.page('Google 匯出', G.step('1', '選取要納入的資料', '已選取 1 個，共 63 個', ...k));
  const KINDS = ['music (library and uploads)', '影片', '播放清單', '觀看記錄', '訂閱內容', '頻道'];
  const kinds = (on, hit, all, ok) => G.dialog(YT + ' 內容選項', '選擇要匯出的特定 YouTube 資料', [G.link(on === 'all' ? '取消全選' : '全選', all), ...KINDS.map((k) => G.opt(k, on === 'all' || on === k, hit === k))], ok);
  const formats = (v, hit, open, ok) => G.dialog(`「${YT}」的匯出選項`, '選擇封存檔案的格式', [G.fmt('播放清單', 'CSV'), G.fmt('音樂庫歌曲', 'CSV'), G.fmt('觀看記錄', v, hit), open && el('div', 'gx-menu', el('span', '', 'HTML'), part(true, '', 'JSON'))], ok);

  const GUIDES = {
    youtube: {
      name: 'YouTube／YouTube Music', wait: '通常當天可下載',
      steps: [
        { t: '前往 Google 匯出', b: '按下方按鈕開啟。也可以從 Google 帳戶的「資料和隱私權」頁面，選擇「下載您的資料」。', link: ['開啟 Google 匯出', 'https://takeout.google.com/'],
          m: [() => G.page('', el('div', 'gx-h', '資料和隱私權'), el('small', 'gx-sec', '工具'), G.card(G.item('Google 資訊主頁', '管理各項 Google 服務儲存的內容'), G.item('下載您的資料', '', true), G.item('移除不再使用的服務中的資料')))] },
        { t: '確認帳戶', b: '按右上角的頭像，確認目前是聽音樂時使用的帳戶。若使用品牌帳戶，請在選單中切換。', tip: '品牌帳戶的名稱右側會標示「品牌帳戶」。',
          m: [() => el('div', 'gx', el('div', 'gx-top', el('span', '', 'Google 帳戶'), part(true, 'gx-ava', '王')), el('div', 'gx-title', el('span', '', '←'), 'Google 匯出'), el('div', 'gx-body', el('p', 'gx-lead', '您的帳戶，資料歸您。'), el('small', 'gx-sec', '建立新的匯出作業'), G.step('1', '選取要納入的資料', '已選取 63 個，共 63 個'))),
            () => G.page('', el('div', 'gx-card gx-acc', el('div', '', el('span', 'gx-ava', '王'), el('span', '', '王小明', el('small', '', 'user@example.com'))), el('div', '', el('span', 'gx-ava b', '小'), el('span', '', '小明的第二個帳戶', el('small', '', 'user2@example.com'))), part(true, '', el('span', 'gx-ava c', '音'), el('span', '', '我的音樂頻道'), el('em', '', '品牌帳戶'))))] },
        { t: '取消全選', b: '系統預設選取所有產品，請在「產品」右側按「取消全選」。', m: [() => G.page('Google 匯出', G.step('1', '選取要納入的資料', '已選取 63 個，共 63 個', el('div', 'gx-ph', '產品', G.link('取消全選', true)), G.prod('已儲存', '在 Google 搜尋和地圖中已儲存連結的集合。', true), G.prod('日曆', 'iCalendar 格式的日曆資料。', true)))] },
        { t: '選取 YouTube', b: '捲動至清單最下方，勾選「YouTube 和 YouTube Music」。', m: [() => G.page('Google 匯出', G.step('1', '選取要納入的資料', '已選取 0 個，共 63 個', G.prod(YT, YTS, false, true, G.chip('多種格式'), G.chip('包含所有 YouTube 資料')), el('div', 'gx-end', G.btn('下一步'))))] },
        { t: '將格式改為 JSON', b: '按「多種格式」，捲動至「觀看記錄」，將 HTML 改為 JSON，再按「確定」。', tip: 'HTML 格式同樣支援，但讀取較慢。',
          m: [() => pick1(G.prod(YT, YTS, true, false, G.chip('多種格式', true), G.chip('包含所有 YouTube 資料'))), () => formats('HTML', true), () => formats('HTML', false, true), () => formats('JSON', false, false, true)] },
        { t: '只保留觀看記錄', b: '按「包含所有 YouTube 資料」，先按「取消全選」，再勾選「觀看記錄」，最後按「確定」。',
          m: [() => pick1(G.prod(YT, YTS, true, false, G.chip('多種格式'), G.chip('包含所有 YouTube 資料', true))), () => kinds('all', '', true), () => kinds('', '觀看記錄'), () => kinds('觀看記錄', '', false, true)] },
        { t: '建立匯出作業', b: '按「下一步」，檔案類型選擇 .zip，再按「建立匯出作業」。', tip: '本網站不支援 .tgz 格式。',
          m: [() => pick1(G.prod(YT, YTS, true, false, G.chip('多種格式'), G.chip('已選取 1 個類型')), el('div', 'gx-end', G.btn('下一步', true))),
            () => G.page('Google 匯出', G.step('2', '選擇檔案類型、匯出的頻率和目標', '', el('div', 'gx-fmt', el('span', '', '傳送方式'), el('span', '', '以電子郵件傳送下載連結')), el('div', 'gx-fmt', el('span', '', '匯出類型'), el('span', '', '一次性封存')), el('div', 'gx-fmt', el('span', '', '檔案類型'), el('b', '', '.zip')), el('div', 'gx-end', G.btn('建立匯出作業', true))))] },
        { t: '開啟通知信', b: '檔案準備完成後，會收到主旨為「您的 Google 資料已可供下載」的電子郵件。請按信中的「管理 Google 匯出要求」。', tip: '寄件者為 Google 匯出 <noreply@google.com>。',
          m: [() => el('div', 'gx mail', el('b', 'gx-dt', '您的 Google 資料已可供下載'), el('div', 'gx-from', el('span', 'gx-ava b', 'G'), el('span', '', el('b', '', 'Google 匯出'), el('small', '', '寄給 我'))), G.card(el('p', 'gx-lead', '您的帳戶，資料歸您。'), el('p', '', '下載內容將包含下列服務的資料：'), el('p', '', '• ' + YT), el('div', 'gx-mid', G.btn('管理 Google 匯出要求', true))))] },
        { t: '下載檔案', b: '在匯出作業的頁面按「下載」。', tip: '下載期限約為建立後 7 天，頁面上會顯示確切時間。',
          m: [() => G.page(YT, G.card(el('small', 'gx-sec', '摘要'), el('b', '', '已完成'), el('small', '', YT + '・下載期限：7 天內'), el('hr'), el('small', 'gx-sec', '將資料備份至下載連結'), el('p', '', '請勿將備份資料下載到公用電腦。'), el('div', 'gx-end', G.chip('下載', true))))] },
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
      let who = null, at = 0, frame = 0;
      try { const s = JSON.parse(load() || 'null'); if (s && GUIDES[s.who] && GUIDES[s.who].steps[s.at]) ({ who, at } = s); } catch { /* 舊資料壞了就從頭來 */ }
      const pick = el('div', 'g-pick'), stage = el('div', 'g-stage'), all = el('details', 'g-all');
      pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', '選擇平台');
      box.replaceChildren(pick, stage, all);
      const move = (n, focus) => { frame = 0; at = Math.max(0, Math.min(GUIDES[who].steps.length - 1, n)); save(JSON.stringify({ who, at })); draw(); if (focus) { const f = stage.querySelector(focus); if (f) f.focus({ preventScroll: true }); } };

      function draw() {
        pick.replaceChildren(...Object.entries(GUIDES).map(([k, g]) => { const b = el('button', '', el('b', '', g.name), el('span', '', g.wait)); b.type = 'button'; b.setAttribute('aria-pressed', k === who); b.onclick = () => { if (k !== who) { who = k; move(0); } pick.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); stage.scrollIntoView({ block: 'nearest' }); }; return b; }));
        stage.hidden = all.hidden = !who; if (!who) return;
        const g = GUIDES[who], s = g.steps[at], last = at === g.steps.length - 1;
        go = () => { if (last) location.hash = '#home'; else move(at + 1, '.g-next'); };
        const shots = Array.isArray(s.m) ? s.m : [() => s.m()], screen = el('div', 'm-screen');
        const show = () => { const k = shots[frame](); screen.replaceChildren(...(Array.isArray(k) ? k : [k])); screen.classList.toggle('full', !Array.isArray(k)); };
        tap = () => { if (frame < shots.length - 1) { frame++; show(); const h = screen.querySelector('.hit'); if (h) h.focus({ preventScroll: true }); } else go(); };
        show();
        const dots = el('div', 'g-dots', ...g.steps.map((x, i) => { const b = el('button', i < at ? 'past' : ''); b.type = 'button'; b.setAttribute('aria-label', `第 ${i + 1} 步：${x.t}`); if (i === at) b.setAttribute('aria-current', 'step'); b.onclick = () => move(i, '[aria-current]'); return b; }));
        const back = el('button', 'btn line', '上一步'); back.type = 'button'; back.disabled = at === 0; back.onclick = () => move(at - 1, at > 1 ? '.g-back' : '.g-next'); back.classList.add('g-back');
        const next = el('button', 'btn dark g-next', last ? '前往匯入' : '下一步'); next.type = 'button'; next.onclick = go;
        const link = s.link && el('a', 'btn dark g-link', s.link[0]); if (link) { link.href = s.link[1]; link.target = '_blank'; link.rel = 'noopener noreferrer'; next.classList.replace('dark', 'line'); }
        const cal = s.ics && el('button', 'btn dark', '加入行事曆提醒'); if (cal) { cal.type = 'button'; cal.onclick = ics; next.classList.replace('dark', 'line'); }
        const words = el('div', 'g-words', el('p', 'g-count', `第 ${at + 1} 步，共 ${g.steps.length} 步`), el('h2', '', s.t), el('p', 'g-body', s.b), s.tip && el('p', 'g-tip', s.tip), (link || cal) && el('div', 'row', link || cal));
        words.setAttribute('aria-live', 'polite');
        const mock = el('figure', 'mock', screen, el('figcaption', '', '示意圖，按紅框處繼續'));
        stage.replaceChildren(dots, el('div', 'g-main', mock, el('div', '', words, el('div', 'row g-nav', back, next))));
        const opened = all.open;
        all.replaceChildren(el('summary', '', '顯示所有步驟'), el('ol', '', ...g.steps.map((x) => el('li', '', el('b', '', x.t), el('br'), x.b, x.tip && ' ' + x.tip)))); all.open = opened;
      }
      draw();
    },
  };
})(self);
