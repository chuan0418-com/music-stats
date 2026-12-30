/* 匯出教學：一步一步的示意畫面。按紅框會走到同一步的下一個畫面，「下一步」直接跳到下一步。帳戶皆為虛構。 */
(function (root) {
  'use strict';
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return e; };

  // ---------- 示意畫面的零件；hit 是這一步要按的地方 ----------
  let go = () => {}, tap = () => {};
  const part = (hit, cls, ...kids) => {
    const e = el(hit ? 'button' : 'div', cls + (hit ? ' hit' : ''), ...kids);
    if (hit) {
      e.type = 'button';
      e.onclick = (ev) => {
        if (e.classList.contains('done')) return; e.classList.add('done');
        const r = e.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, w = el('span', 'rip'), i = el('i'); w.append(i); w.setAttribute('aria-hidden', 'true');
        i.style.cssText = `width:${d}px;height:${d}px;left:${(ev.detail ? ev.clientX - r.left : r.width / 2) - d / 2}px;top:${(ev.detail ? ev.clientY - r.top : r.height / 2) - d / 2}px`;
        e.append(w); setTimeout(() => { if (e.isConnected) tap(); }, 300);
      };
    }
    return e;
  };
  const upload = () => [el('div', 'm-file', el('span', 'm-zip', 'ZIP'), el('span', '', '下載的檔案')), el('div', 'm-down', '↓'), part(true, 'm-drop', '匯入檔案')];

  // ---------- Google 帳戶與 Google 匯出的示意畫面（尺寸與配色依 2026 年 12 月的實際介面，不使用任何標誌） ----------
  // 圖示：Material Icons（Apache-2.0）
  const ICON = {
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    help: 'M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z',
    apps: 'M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z',
    file: 'M6 2c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6H6zm7 7V3.5L18.5 9H13z',
    list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
    down: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    cloud: 'M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z',
    minus: 'M7 11v2h10v-2H7zm5-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    right: 'M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
    play: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z',
    mark: 'M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z',
    event: 'M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z',
    person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    drop: 'M7 10l5 5 5-5z',
    gear: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
    pin: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
    edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    redo: 'M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
    bell: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
    eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
    trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    go: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
    card: 'M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z',
    tag: 'M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z',
    find: 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    ext: 'M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
    mail: 'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
  };
  const ic = (n, cls) => { const N = 'http://www.w3.org/2000/svg', e = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('class', 'ic ' + (cls || '')); e.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); e.append(p); return e; };
  const ava = (me, hit) => part(hit, 'gx-ava ' + (me ? 'c' : ''), me ? '音' : '王');
  const box = (on) => el('span', 'gx-box' + (on ? ' on' : ''), ic('check'));
  const link = (t, hit) => part(hit, 'gx-link', t);
  const chip = (icon, t, hit) => part(hit, 'gx-chip', ic(icon), t);
  const pill = (t, hit) => part(hit, 'gx-pill', t);
  const page = (o, ...k) => el('div', 'gx' + (o.plain ? ' plain' : ''), el('div', 'gx-top', el('span', '', 'Google 帳戶'), ic('help'), ic('apps'), ava(o.me, o.ava)), o.title && el('div', 'gx-title', ic('back'), el('span', '', o.title)), el('div', 'gx-sheet', ...k));
  const step = (n, t, ...k) => el('section', 'gx-step', el('header', '', el('i', '', n), el('b', '', t), typeof k[0] === 'string' && el('small', '', k.shift())), ...k);

  const YT = 'YouTube 和 YouTube Music', DATA = root.GUIDE_DATA;
  const PICT = { 已儲存: 'mark', 日曆: 'event', 地圖: 'pin', '地圖 (你的地點)': 'pin', 我的地圖: 'pin', 郵件: 'mail', 聯絡人: 'person', 個人資料: 'person' };
  const prod = (icon, t, sub, on, hit, ...chips) => { const e = part(hit, 'gx-check', el('span', 'sr', '選取 ' + t), box(on)); return el('div', 'gx-prod', icon ? ic(icon, 'p') : el('span', 'p l', t.replace(/^Google /, '')[0]), el('div', 'w', el('b', '', t), el('span', '', sub)), e, el('div', 'gx-chips', ...(chips.length ? chips : [chip('file', '多種格式')]))); };
  // 匯出頁：n＝已選取數、yt＝YouTube 是否勾選、kinds＝內容按鈕的文字、hit＝這一步要按的地方
  const takeout = ({ n, me, yt = n > 0, kinds = '包含所有 YouTube 資料', hit }) => {
    const all = n > 1;
    return page({ me, title: 'Google 匯出', ava: hit === 'ava' },
      el('p', 'gx-lead', '您的帳戶，資料歸您。', el('br'), '您可以匯出 Google 帳戶中的內容，做為備份資料或用於 Google 以外的服務。'),
      el('h4', '', '建立新的匯出作業'),
      step('1', '選取要納入的資料', `已選取 ${n} 個，共 ${DATA.products.length} 個`,
        el('div', 'gx-ph', el('b', '', '產品'), link(all ? '取消全選' : '全選', hit === 'none')),
        ...DATA.products.slice(0, -1).map(([t, d, f, ...x]) => prod(PICT[t] || '', t, d, all, false, ...[f, ...x].map((c, i) => chip(i ? (c === '進階設定' ? 'gear' : 'list') : 'file', c)))),
        prod('play', YT, '觀看記錄、搜尋記錄、影片、留言，以及您在 YouTube 和 YouTube Music 上建立的其他內容', yt, hit === 'yt', chip('file', '多種格式', hit === 'fmt'), chip('list', kinds, hit === 'kinds')),
        el('footer', '', pill('下一步', hit === 'next'))),
      step('2', '選擇檔案類型、匯出的頻率和目標'), el('section', 'gx-step', el('header', 'x', '匯出進度')));
  };
  const accounts = () => el('div', 'gx-acc', el('div', 'gx-x', ic('close')), el('div', 'gx-list',
    el('div', '', ava(), el('span', '', '王小明', el('small', '', 'user@example.com'))), el('div', '', el('span', 'gx-ava b', '小'), el('span', '', '王小明', el('small', '', 'user2@example.com'))),
    part(true, '', el('span', 'gx-ava c', '音'), el('span', '', '我的音樂頻道'), el('em', '', '品牌帳戶')), el('div', '', ic('person', 'o'), el('span', '', '所有品牌帳戶'), ic('right', 'o'))));
  const dialog = (cls, title, sub, body, hit) => el('div', 'gx-dlg ' + cls, el('h4', '', title), el('div', 'gx-db', el('small', '', sub), ...body), el('div', 'gx-da', link('取消'), link('確定', hit)));
  const fmt = (t, sub, v, hit, menu) => el('div', 'gx-fmt' + (hit || menu ? ' at' : ''), el('span', '', t, el('small', '', sub)), part(hit, 'gx-sel', v, ic('drop')), menu);
  const formats = (v, hit) => dialog('wide', `「${YT}」的匯出選項`, '選擇封存檔案的格式', [
    ...DATA.formats.map(([t, d, f]) => (t === '觀看記錄' ? fmt(t, d, v, hit === 'sel', hit === 'json' && el('div', 'gx-menu', el('span', '', 'HTML'), part(true, '', 'JSON'))) : fmt(t, d, f)))], hit === 'ok');
  const contents = (on, hit) => dialog('', YT + ' 內容選項', '選擇要匯出的特定 YouTube 資料', [link(on === 'all' ? '取消全選' : '全選', hit === 'none'), ...DATA.kinds.map((k) => part(hit === k, 'gx-opt', box(on === 'all' || on === k), k))], hit === 'ok');
  const row = (icon, t, sub, hit) => part(hit, 'gx-row', icon && ic(icon, 'o'), el('span', '', el('b', '', t), sub && el('small', '', sub)));

  const letter = (subject, from, title, body, cta) => el('div', 'gx mail', el('div', 'gx-bar', ic('back'), ic('mail')), el('div', 'gx-sheet', el('h3', '', subject), el('div', 'gx-from', el('span', 'gx-ava b', ic('person')), el('span', '', el('b', '', from), el('small', '', '寄給 我'))), el('div', 'gx-letter', el('p', 'h', title), ...body, part(true, 'gx-old', cta))));

  // Spotify 的信件為英文，內容與樣式依實際信件
  const spMail = (subject, title, body, cta) => el('div', 'gx mail', el('div', 'gx-bar', ic('back'), ic('mail')), el('div', 'gx-sheet', el('h3', '', subject), el('div', 'gx-from', el('span', 'gx-ava b', ic('person')), el('span', '', el('b', '', 'Spotify'), el('small', '', '寄給 我'))),
    el('div', 'sm', el('b', 'sm-top', 'Spotify'), el('h2', '', title), ...body.map((x) => el('p', '', ...[].concat(x))), part(true, 'sm-btn', cta), el('div', 'sm-foot', el('p', '', 'Can we help you? ', el('b', '', 'Support Site'), ' | ', el('b', '', 'Ask the Community')), el('p', '', el('b', '', 'Terms of Use'), ' | ', el('b', '', 'Privacy Policy'), ' | ', el('b', '', 'Contact Us'))))));

  // ---------- Spotify 的示意畫面（依 2026 年 12 月的實際介面，不使用標誌） ----------
  const spTop = () => [el('div', 'sx-top', el('b', '', 'Spotify')), el('div', 'sx-ask', el('span', '', '你需要哪方面的協助？'), el('em', '', '詢問')), el('small', 'sx-ai', '搜尋功能使用 AI 技術。')];
  const player = (hit) => el('div', 'sx play', el('div', 'sx-bar', el('b', '', 'Spotify'), ic('home', 'r'), ic('find', 'r'), ic('bell'), part(hit, 'sx-ava', '王')),
    el('div', 'sx-tabs', el('span', 'on', '所有'), el('span', '', '音樂'), el('span', '', 'Podcast'), el('span', '', '有聲書')),
    el('div', 'sx-tiles', ...['已按讚的歌曲', '通勤', '讀書用', '雨天', '運動', '最近發現'].map((t, i) => el('div', '', el('i', 't' + i), t))), el('h3', '', '專為你精心打造'),
    el('div', 'sx-row', ...['每週新發現', 'Daily Mix 1', 'Daily Mix 2'].map((t, i) => el('div', '', el('i', 't' + (i + 2)), t))), el('h3', '', '電台推薦'), el('div', 'sx-row', ...['電台 1', '電台 2', '電台 3'].map((t, i) => el('div', '', el('i', 't' + (5 - i)), t))));
  const playerMenu = () => el('div', 'sx-menu', part(true, '', '帳戶', ic('ext')), ...[['個人檔案'], ['最近播放'], ['支援', 1], ['下載', 1], ['設定'], ['登出']].map(([t, x]) => el('div', '', t, x && ic('ext'))), el('hr'), el('b', '', '最新消息'), el('small', '', '已查看所有內容'));
  const ACCOUNT = [
    ['付款', ['file', '付款紀錄'], ['card', '付款方式與帳單'], ['tag', '兌換']], ['帳戶', ['edit', '編輯個人資訊'], ['redo', '恢復播放清單'], ['home', '地址']],
    ['安全性與隱私權', ['apps', '管理 App'], ['bell', '通知設定'], ['eye', '帳戶隱私權'], ['list', '登入方式'], ['trash', '刪除帳戶'], ['go', '全部登出']], ['廣告宣傳', ['edit', '廣告偏好設定']], ['說明', ['help', 'Spotify 客戶支援']],
  ];
  const account = () => el('div', 'sx', ...spTop(), el('div', 'sx-plan', el('span', '', '你的方案'), el('b', '', 'Premium')), ...ACCOUNT.map(([h, ...r]) => el('section', 'sx-group', el('h3', '', h), ...r.map(([i, t]) => part(t === '帳戶隱私權', 'sx-item', el('i', '', ic(i)), el('span', '', t), ic('right'))))));
  const items = (...t) => el('ul', '', ...t.map((x) => el('li', '', x)));
  const toggle = (t) => el('div', 'sx-toggle', el('i'), t);
  const PACK = {
    a: ['帳戶資料', '你的帳戶資料已經就緒', items('播放清單', '過去一年的串流播放記錄', '「你的音樂庫」儲存項目的清單', '搜尋查詢', '粉絲、關注帳戶及已封鎖帳戶的數量', '付款及訂閱資料', '使用者資料', '客戶服務記錄', 'Family 方案資料', '推測資料', '輸入的語音', 'Podcast 互動', 'Spotify For Artists 資料', '精確位置資料', '輸入內容/提示', '品味檔案', '年度總回顧資料', '訊息資料')],
    e: ['長期串流播放記錄', '你的長期串流播放記錄已就緒', el('p', 'g', '長期串流播放記錄會全程記錄你的帳戶資訊，包含曲目資訊，及串流內容的時間及方式。')],
    t: ['技術日誌資訊', '你的技術日誌資訊已就緒', el('p', 'g', '為提供 Spotify 服務並排解問題所蒐集的帳戶相關技術日誌資訊，以及可能的資料揭露對象。')],
  };
  const pack = (k, on, hit, ready) => { const [t, done, body] = PACK[k]; return el('section', 'sx-pack', ready ? part(hit, 'sx-head', ic('down', 'ring'), el('h3', '', done)) : part(hit, 'sx-head', el('span', 'sx-box' + (on ? ' on' : ''), ic('check')), el('h3', '', t)), body.cloneNode(true), ready && el('p', '', '我們已傳送包含下載資料套件連結的電子郵件給你。如果你沒有找到該電子郵件，請務必檢查垃圾郵件資料夾。'), ready && el('b', 'sx-re', '重寄電子郵件')); };
  // sel＝已勾選的套件、hit＝這一步要按的地方、ready＝已準備完成
  const privacy = ({ sel = '', hit = '', ready }) => el('div', 'sx', ...spTop(), el('h2', '', '帳戶隱私權'), el('p', '', '我們希望您能輕鬆管理及瞭解您的帳戶隱私權，並按照自己的喜好使用 Spotify 服務。'), el('p', '', '此頁面上的控制項可讓您：'), items('控制您在 Spotify 上看到和聽到的客製化廣告。', '控制 Spotify 處理的 Facebook 相關資料。', '下載您的 Spotify 個人資料副本。'),
    el('h3', 'l', '管理您的資料'), el('p', '', '您可從裝置或直接從 Spotify 服務使用更多資料控制項。'),
    el('section', 'sx-card', el('h3', '', '客製化廣告'), el('p', '', '下方切換鍵可控制 Spotify 服務的客製化廣告，以及 Spotify 在其他平台投放給你的廣告。'), el('p', '', 'Spotify 投放給你的廣告可能會使用以下資訊：'), items('你的 Spotify 註冊資訊', 'Spotify 推測你所在的大致位置', '你的 Spotify 即時使用資訊'), el('p', '', '如果關閉客製化廣告，Spotify 顯示的廣告內容將不會參考以下資訊：'), items('你的 Spotify 使用概況', '從第三方廣告合作夥伴取得的個人興趣'), el('p', '', '你隨時都可以變更此設定。'), toggle('處理我的個人資料以顯示客製化廣告')),
    el('section', 'sx-card', el('h3', '', 'Facebook 資料'), el('p', '', '如果選擇不讓 Spotify 處理您的 Facebook 資料，我們將停止處理任何與 Spotify 分享的 Facebook 資料。'), toggle('處理我的 Facebook 資料')),
    el('h3', 'l', '下載你的資料'), el('p', '', '使用「下載你的資料」工具，即可申請個人資料的副本。你可以個別下載或一次全部下載所有三個不同的資料套件。請在下方查看套件包含的項目及選擇想要下載的套件。'),
    ...['a', 'e', 't'].map((k) => pack(k, sel.includes(k), hit === k, ready && k !== 't')), el('div', 'sx-go', part(hit === 'go', 'sx-btn' + (sel && !ready ? '' : ' off'), '申請資料')));

  const PRIVACY = [
    ['個人化與活動', ['person', '個人化設定', '選擇是否要在特定 Google 服務中享有個人化體驗'], ['list', '我的活動', '查看及管理使用特定 Google 服務時儲存在 Google 帳戶中的記錄'], ['pin', '時間軸', '選擇是否要在每部裝置上自動儲存造訪地點和路線']],
    ['個人化廣告', ['person', '我的廣告中心', 'Google 服務上的個人化廣告'], ['gear', '合作夥伴廣告設定', 'Google 合作夥伴網站和應用程式的廣告選項']],
    ['資料共用', ['', '第三方應用程式和服務', '追蹤您帳戶與第三方應用程式和服務之間的連結']],
    ['其他設定', ['mark', 'Google Fit 隱私權', '管理 Google 帳戶中的 Fit 資料，以及查看已連結裝置和服務的隱私權設定'], ['person', 'Voice Match', '允許 Google 在所有 Google 產品中辨識您的聲音'], ['mail', 'Google 服務的電子郵件', '查看及取消訂閱來自 Google 服務的電子郵件，例如電子報、產品使用秘訣等。']],
    ['工具', ['', 'Google 資訊主頁', '管理各項 Google 服務儲存的內容'], ['cloud', '下載您的資料'], ['minus', '移除不再使用的服務中的資料']],
    ['', ['person', '移除與您相關的結果', '在 Google 搜尋結果出現您個人資訊時收到通知，並要求 Google 移除您不希望公開的搜尋結果'], ['file', '規劃自己數位遺產的處理方式'], ['close', '刪除您的 Google 帳戶']],
  ];

  const GUIDES = {
    youtube: {
      name: 'YouTube／YouTube Music', wait: '通常當天可下載',
      // f＝畫面序列。id 相同代表同一頁，只更新內容並保留捲動位置；o＝疊在上面的對話框或選單
      steps: [
        { t: '前往 Google 匯出', b: '按下方按鈕開啟。也可以從 Google 帳戶的「資料和隱私權」頁面，選擇「下載您的資料」。', link: ['開啟 Google 匯出', 'https://takeout.google.com/'],
          f: [{ id: 'privacy', v: () => page({ plain: true }, el('h3', '', '資料和隱私權'), ...PRIVACY.flatMap(([h, ...r]) => [el('h4', '', h), el('div', 'gx-group', ...r.map(([i, t, d]) => row(i, t, d, t === '下載您的資料')))])) }] },
        { t: '確認帳戶', b: '按右上角的頭像，確認目前是聽音樂時使用的帳戶。若使用品牌帳戶，請在選單中切換。', tip: '品牌帳戶的名稱右側會標示「品牌帳戶」。',
          f: [{ id: 'take', v: () => takeout({ n: 63, hit: 'ava' }) }, { id: 'take', v: () => takeout({ n: 63 }), oid: 'acc', o: accounts }] },
        { t: '取消全選', b: '系統預設選取所有產品，請在「產品」右側按「取消全選」。', f: [{ id: 'take', v: () => takeout({ n: 63, me: 1, hit: 'none' }) }] },
        { t: '選取 YouTube', b: '將清單捲動至最下方，勾選「YouTube 和 YouTube Music」。', f: [{ id: 'take', v: () => takeout({ n: 0, me: 1, hit: 'yt' }) }] },
        { t: '將格式改為 JSON', b: '按「多種格式」，捲動至「觀看記錄」，將 HTML 改為 JSON，再按「確定」。', tip: 'HTML 格式同樣支援，但讀取較慢。',
          f: [{ id: 'take', v: () => takeout({ n: 1, me: 1, hit: 'fmt' }) }, ...[['HTML', 'sel'], ['HTML', 'json'], ['JSON', 'ok']].map(([v, h]) => ({ id: 'take', v: () => takeout({ n: 1, me: 1 }), oid: 'fmt', o: () => formats(v, h) }))] },
        { t: '只保留觀看記錄', b: '按「包含所有 YouTube 資料」，先按「取消全選」，再勾選「觀看記錄」，最後按「確定」。',
          f: [{ id: 'take', v: () => takeout({ n: 1, me: 1, hit: 'kinds' }) }, ...[['all', 'none'], ['', '觀看記錄'], ['觀看記錄', 'ok']].map(([v, h]) => ({ id: 'take', v: () => takeout({ n: 1, me: 1 }), oid: 'kinds', o: () => contents(v, h) }))] },
        { t: '建立匯出作業', b: '按「下一步」，檔案類型選擇 .zip，再按「建立匯出作業」。', tip: '本網站不支援 .tgz 格式。',
          f: [{ id: 'take', v: () => takeout({ n: 1, me: 1, kinds: '已選取 1 個類型', hit: 'next' }) },
            { id: 'type', v: () => page({ me: 1, title: 'Google 匯出' }, step('1', '選取要納入的資料', '已選取 1 個，共 63 個'), step('2', '選擇檔案類型、匯出的頻率和目標', ...[['傳送方式', '以電子郵件傳送下載連結'], ['匯出類型', '一次性封存'], ['檔案類型', '.zip']].map(([k, v]) => el('div', 'gx-set', el('b', '', k), el('span', '', v, ic('drop')))), el('footer', '', pill('建立匯出作業', true))), el('section', 'gx-step', el('header', 'x', '匯出進度'))) }] },
        { t: '開啟通知信', b: '檔案準備完成後，會收到主旨為「您的 Google 資料已可供下載」的電子郵件。請按信中的「管理 Google 匯出要求」。', tip: '寄件者為 Google 匯出 <noreply@google.com>。',
          f: [{ id: 'mail', v: () => letter('您的 Google 資料已可供下載', 'Google 匯出', '您的帳戶，資料歸您。', [el('p', '', '您要求的 Google 資料副本已建立完畢。'), el('p', '', '下載內容將包含下列服務的資料：'), el('ul', '', el('li', '', YT))], '管理 Google 匯出要求') }] },
        { t: '下載檔案', b: '在匯出作業的頁面按「下載」。', tip: '下載期限約為建立後 7 天，頁面上會顯示確切時間。',
          f: [{ id: 'dl', v: () => page({ me: 1, title: YT }, el('section', 'gx-step pad', el('small', '', '摘要'), el('b', 'd', '已完成'), el('p', '', YT + ' · 下載期限：7 天內'), link('查看報告'), el('hr'), el('small', '', '將資料備份至下載連結'), el('p', 'g', '您要求匯出的檔案大小總共是 小於 1 MB。'), el('p', '', '請勿將備份資料下載到公用電腦，也不要把這些資料儲存在其他人可以查看的地方。'), el('footer', '', chip('down', '下載', true)))) }] },
        { t: '匯入檔案', b: '無須解壓縮。若有多個 ZIP 檔，請一併選取。', end: true, m: upload },
      ],
    },
    spotify: {
      name: 'Spotify', wait: '最長需 30 天',
      steps: [
        { t: '前往 Spotify 帳戶', b: '按下方按鈕可直接開啟「帳戶隱私權」頁面。也可以在網頁播放器按右上角的頭像，選擇「帳戶」。', link: ['開啟帳戶隱私權', 'https://www.spotify.com/account/privacy/'], f: [{ id: 'play', v: () => player(true) }, { id: 'play', v: () => player(false), oid: 'acc', o: playerMenu }] },
        { t: '開啟帳戶隱私權', b: '在「安全性與隱私權」區塊中，選擇「帳戶隱私權」。', f: [{ id: 'account', v: account }] },
        { t: '選取帳戶資料（選用）', b: '捲動至「下載你的資料」，勾選「帳戶資料」。內容為過去一年的紀錄，約 5 天可下載，可先匯入使用。', tip: '只需要完整紀錄時，可略過此步驟。', f: [{ id: 'priv', v: () => privacy({ hit: 'a' }) }] },
        { t: '選取長期串流播放記錄', b: '勾選「長期串流播放記錄」。內容包含註冊至今的完整紀錄，最長需 30 天。', tip: '英文介面的名稱為 Extended streaming history。', f: [{ id: 'priv', v: () => privacy({ sel: 'a', hit: 'e' }) }] },
        { t: '送出申請', b: '捲動至頁面下方，按「申請資料」。', f: [{ id: 'priv', v: () => privacy({ sel: 'ae', hit: 'go' }) }] },
        { t: '確認電子郵件', b: '開啟主旨為「Confirm your Spotify data request」的信件，按「CONFIRM」。完成確認後，Spotify 才會開始準備資料。', tip: '信件為英文。確認連結有期限，請儘早完成。若未收到，請檢查垃圾郵件匣。', f: [{ id: 'mail1', v: () => spMail('Confirm your Spotify data request', 'We received a request to download some data', [['We just need to verify this email address to continue with the request. To go ahead, click ', el('b', '', 'CONFIRM'), ' below. Note that this link expires in 14 days.'], ["If you didn't initiate this request please follow ", el('u', '', 'these steps to secure your account immediately'), '.']], 'Confirm') }] },
        { t: '等待資料就緒', b: '準備完成後，「帳戶隱私權」頁面會顯示「已就緒」，並分別寄送下載連結。', tip: '若找不到信件，可在此頁面按「重寄電子郵件」。', ics: true, f: [{ id: 'priv2', v: () => privacy({ ready: true, hit: 'e' }) }] },
        { t: '下載檔案', b: '開啟主旨為「Your extended streaming history is ready to download」的信件，按「DOWNLOAD」取得 ZIP 檔。連結有效期限為 14 天。', tip: '帳戶資料的主旨為「Your account data is ready to download」。', f: [{ id: 'mail2', v: () => spMail('Your extended streaming history is ready to download', 'Your extended streaming history is ready to download', ['We have compiled the extended streaming history information you requested and it is now ready to download. The file will be available to download for the next 14 days.', ['If you have also requested your account data and/or technical log files, you will be notified separately when those data packages are ready to download.']], 'Download') }] },
        { t: '匯入檔案', b: '無須解壓縮。帳戶資料與長期串流播放記錄可分次匯入，重複的紀錄不會重複計算。', end: true, m: upload },
      ],
    },
  };

  // ---------- Apple 的示意畫面（版面依網路教學 2021 年的截圖，不使用標誌） ----------
  const axPage = (...k) => el('div', 'ax', el('div', 'ax-top', el('b', '', '資料與隱私權')), ...k);
  const axItem = (title, sub, on, hit) => part(hit, 'ax-item', box(on), el('span', '', title, sub && el('small', '', sub)));
  const axButtons = (label, hit) => el('div', 'ax-btns', el('span', 'ax-btn off', '返回'), part(hit, 'ax-btn', label));
  const axSign = () => axPage(el('div', 'ax-sign', el('i', 'ax-lock'), el('h3', '', '請用您的 Apple 帳戶登入'), el('div', 'ax-field', el('span', '', 'Apple 帳戶'), part(true, 'ax-arrow', el('span', 'sr', '登入'), ic('right')))));
  const axManage = () => axPage(el('h2', '', '管理您的資料'),
    el('section', '', el('h3', '', '取得資料拷貝'), el('p', '', '從 Apple 的 App 與服務下載資料拷貝。這當中可能包含您的購買項目或 App 使用記錄，以及您儲存在 Apple 的資料。'), part(true, 'ax-link', '要求拷貝您的資料 ›')),
    el('section', '', el('h3', '', '更正資料'), el('p', '', '如果您認為 Apple 上儲存的任何個人資訊不正確，我們可以協助您更新資訊。'), el('span', 'ax-link', '瞭解如何更正您的資料 ›')));
  const axChoose = (on, hit) => () => axPage(el('h2', '', '取得資料拷貝'), el('p', '', '您下載的內容將不包含 App、書籍、電影、電視節目或音樂購買項目。'),
    el('div', 'ax-list', axItem('Apple 媒體服務資訊', '包含 App Store、iTunes Store、Apple Books、Apple Music、Podcast 活動', on, hit === 'media'),
      ...['Apple 帳戶與裝置資訊', 'Apple Online Store 與直營店活動', '「錢包」活動', 'AppleCare 支援記錄、維修要求與更多資訊', 'Game Center 活動'].map((t) => axItem(t))),
    axButtons('繼續', hit === 'next'));
  const axSize = () => axPage(el('h2', '', '選擇檔案大小上限'), el('p', '', '請選擇最方便您下載的檔案大小上限。我們會將您的資料分割為此大小或更小的檔案。'),
    el('div', 'ax-select', '1 GB', ic('drop')), el('div', 'ax-card', el('b', '', '1 個 App 或服務'), el('small', '', '檔案以不超過 1 GB 的大小可下載。')), axButtons('完成要求', true));
  const axMail = () => el('div', 'ax', el('div', 'ax-top', ic('back'), ic('mail')), el('h2', 'mid', '您的下載已準備就緒'),
    el('p', '', '您要求取得的資料已可下載。該資料在您的「資料與隱私權」頁面將可供下載。'),
    el('div', 'ax-card', el('b', '', '1 個 App 或服務'), el('small', '', 'Apple 媒體服務資訊')), part(true, 'ax-link', '取得您的資料 ›'), el('p', '', '順頌時祺', el('br'), 'Apple 支援'));
  const axDownload = () => axPage(el('h2', '', '下載您的資料'), el('p', '', el('b', '', '1 個 App 或服務')),
    el('div', 'ax-list', el('div', 'ax-item', el('span', '', 'Apple 媒體服務資訊'), part(true, 'ax-dl', el('span', 'sr', '下載'), ic('down')))));
  GUIDES.apple = {
    name: 'Apple Music', wait: '最長需 7 天',
    steps: [
      { t: '登入 Apple 資料與隱私權', b: '按下方按鈕開啟，使用聽音樂的 Apple 帳戶登入。', link: ['開啟 Apple 資料與隱私權', 'https://privacy.apple.com/'], f: [{ id: 'ax-sign', v: axSign }] },
      { t: '要求資料拷貝', b: '在「取得資料拷貝」區塊，按「要求拷貝您的資料」。', f: [{ id: 'ax-manage', v: axManage }] },
      { t: '選取 Apple 媒體服務資訊', b: '只勾選「Apple 媒體服務資訊」，捲動至頁面下方按「繼續」。', tip: '英文介面的名稱為 Apple Media Services information。', f: [{ id: 'ax-choose', v: axChoose(false, 'media') }, { id: 'ax-choose', v: axChoose(true, 'next') }] },
      { t: '送出申請', b: '檔案大小上限保留預設值即可，按「完成要求」。', f: [{ id: 'ax-size', v: axSize }] },
      { t: '開啟通知信', b: '資料準備完成後會收到電子郵件，按信中的「取得您的資料」。', tip: '若找不到信件，請檢查垃圾郵件匣。', f: [{ id: 'ax-mail', v: axMail }] },
      { t: '下載檔案', b: '按項目右側的下載按鈕。若分成多個檔案，請全部下載。', f: [{ id: 'ax-dl', v: axDownload }] },
      { t: '匯入檔案', b: '無須解壓縮，直接選取下載的 ZIP。', end: true, m: upload },
    ],
  };

  // ---------- 轉場 ----------
  const EASE = 'cubic-bezier(.2,0,0,1)', still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const anim = (e, frames, ms, o) => (still() ? null : e.animate(frames, { duration: ms, easing: EASE, fill: 'both', ...o }));
  const leave = (e, frames, ms) => { e.classList.add('leaving'); e.inert = true; const a = anim(e, frames, ms); if (a) a.finished.then(() => e.remove(), () => {}); else e.remove(); };
  let token = 0;
  function glide(box, to) { // 把清單捲到指定位置
    const my = ++token, from = box.scrollTop, end = Math.max(0, Math.min(to, box.scrollHeight - box.clientHeight)), d = end - from;
    if (Math.abs(d) < 2) return; if (still()) { box.scrollTop = end; return; }
    const ms = Math.min(2200, 420 + Math.abs(d) * 0.6), t0 = performance.now();
    const tick = (t) => { if (my !== token || !box.isConnected) return; const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; box.scrollTop = from + d * e; if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function screen() {
    const box = el('div', 'm-screen'); let base = null, over = null, id = '', oid = '', watch = null;
    const cue = el('button', 'cue', el('span', ''), ic('drop')); cue.type = 'button'; cue.hidden = true; box.append(cue);
    const scroller = (e) => e && (e.querySelector('.gx-sheet') || e);
    function show(fr, dir) {
      box.querySelectorAll('.leaving').forEach((e) => e.remove());
      const v = fr.v(), next = v instanceof Node ? v : el('div', 'm-pad', ...v);
      next.classList.add('m-page');
      if (base && id === fr.id) { const y = scroller(base).scrollTop; base.replaceWith(next); scroller(next).scrollTop = y; }
      else {
        if (base) { leave(base, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-36 * dir}px)` }], 220); anim(next, [{ opacity: 0, transform: `translateX(${48 * dir}px)` }, { opacity: 1, transform: 'none' }], 420, { delay: 60 }); }
        box.append(next);
      }
      base = next; id = fr.id;
      const o = fr.o ? el('div', 'm-over ' + fr.oid, el('div', 'm-scrim'), fr.o()) : null, same = over && o && oid === fr.oid;
      if (same) { const y = (over.querySelector('.gx-db') || {}).scrollTop; over.replaceWith(o); if (y) o.querySelector('.gx-db').scrollTop = y; }
      else {
        if (over) leave(over, [{ opacity: 1 }, { opacity: 0 }], 170);
        if (o) {
          box.append(o); anim(o.firstChild, [{ opacity: 0 }, { opacity: 1 }], 240);
          anim(o.lastChild, fr.oid === 'acc' ? [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'translateY(26px) scale(.9)' }, { opacity: 1, transform: 'none' }], 340);
        }
      }
      over = o; oid = o ? fr.oid : ''; base.inert = !!o;
      const drop = o && o.querySelector('.gx-menu'); if (drop) anim(drop, [{ opacity: 0, transform: 'scaleY(.3)' }, { opacity: 1, transform: 'none' }], 200);
      guide(o ? o.querySelector('.gx-db') : scroller(base));
    }
    // 要按的地方不在畫面上時，提示往哪個方向捲；捲到了才顯示紅框
    function guide(list) {
      if (watch) watch(); watch = null; cue.hidden = true; token++;
      const hit = box.querySelector('.m-over:not(.leaving) .hit, .m-page:not(.leaving) .hit'); if (!hit || !list || !list.contains(hit)) return;
      const spot = () => { let y = 0; for (let e = hit; e && e !== list; e = e.offsetParent) y += e.offsetTop; return y; }; // 不受轉場位移影響
      const check = () => {
        if (!list.clientHeight) return; // 教學頁還沒顯示，量不到位置
        const y = spot(), h = hit.offsetHeight, below = y + h > list.scrollTop + list.clientHeight - 6, above = y < list.scrollTop + 2, off = below || above, had = !cue.hidden && document.activeElement === cue;
        cue.hidden = !off; cue.classList.toggle('up', above); cue.firstChild.textContent = above ? '往上捲動' : '往下捲動'; hit.classList.toggle('far', off);
        if (had && !off) hit.focus({ preventScroll: true });
      };
      cue.onclick = () => glide(list, spot() - list.clientHeight * 0.45);
      list.addEventListener('scroll', check, { passive: true }); const sized = new ResizeObserver(check); sized.observe(list); watch = () => { list.removeEventListener('scroll', check); sized.disconnect(); }; check();
    }
    return { box, show, cue };
  }

  root.Guide = {
    mount(host, { ics, load, save }) {
      let who = null, at = 0, frame = 0, ui = null;
      try { const s = JSON.parse(load() || 'null'); if (s && GUIDES[s.who] && GUIDES[s.who].steps[s.at]) ({ who, at } = s); } catch { /* 舊資料壞了就從頭來 */ }
      const pick = el('div', 'g-pick'), stage = el('div', 'g-stage'), all = el('details', 'g-all');
      pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', '選擇平台'); host.replaceChildren(pick, stage, all);
      for (const [k, g] of Object.entries(GUIDES)) { const b = el('button', '', el('b', '', g.name), el('span', '', g.wait)); b.type = 'button'; b.dataset.k = k; b.onclick = () => { if (k !== who) { who = k; at = frame = 0; build(); keep(); } }; pick.append(b); }
      const keep = () => save(JSON.stringify({ who, at }));
      const frames = (s) => s.f || [{ id: who + GUIDES[who].steps.indexOf(s), v: s.m }];

      // 每一步的說明文字。兩個平台的所有步驟疊在同一格預留高度，按鈕才不會隨文字長短移動
      const wording = (g, i) => {
        const s = g.steps[i], link = s.link && el('a', 'btn dark', s.link[0]); if (link) { link.href = s.link[1]; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        const cal = s.ics && el('button', 'btn dark', '加入行事曆提醒'); if (cal) { cal.type = 'button'; cal.onclick = ics; }
        return [el('p', 'g-count', `第 ${i + 1} 步，共 ${g.steps.length} 步`), el('h2', '', s.t), el('p', 'g-body', s.b), ...[s.tip && el('p', 'g-tip', s.tip), (link || cal) && el('div', 'row g-act', link || cal)].filter(Boolean)];
      };
      const spare = (g, i) => { const d = el('div', 'g-words g-spare', ...wording(g, i)); d.setAttribute('aria-hidden', 'true'); d.inert = true; return d; };

      function build() { // 換平台時重建
        [...pick.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === who)); stage.hidden = all.hidden = !who; if (!who) return;
        const g = GUIDES[who], scr = screen(), words = el('div', 'g-words'), head = el('div', 'g-head'), nav = el('div', 'row g-nav');
        const dots = el('div', 'g-dots', ...g.steps.map((x, i) => { const b = el('button', '', el('i')); b.type = 'button'; b.setAttribute('aria-label', `第 ${i + 1} 步：${x.t}`); b.onclick = () => move(i); return b; }));
        const back = el('button', 'btn line g-back', '上一步'), next = el('button', 'btn dark g-next', '下一步'); back.type = next.type = 'button'; back.onclick = () => move(at - 1); next.onclick = () => go(); nav.append(back, next);
        words.setAttribute('aria-live', 'polite');
        stage.replaceChildren(dots, head, el('div', 'g-main', el('div', 'g-text', ...Object.values(GUIDES).flatMap((x) => x.steps.map((_, i) => spare(x, i))), words), el('figure', 'mock', scr.box, el('figcaption', '', '示意圖，按紅框處繼續。實際項目依帳戶而異。')), nav));
        all.replaceChildren(el('summary', '', '顯示所有步驟'), el('ol', '', ...g.steps.map((x) => el('li', '', el('b', '', x.t), el('br'), x.b, x.tip && ' ' + x.tip))));
        ui = { scr, words, head, dots, back, next }; update(1);
      }
      function update(dir) {
        const g = GUIDES[who], s = g.steps[at], fs = frames(s), last = at === g.steps.length - 1;
        ui.scr.show(fs[frame], dir);
        if (frame === 0) {
          [...ui.dots.children].forEach((b, i) => { b.className = i < at ? 'past' : ''; if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
          ui.words.replaceChildren(...wording(g, at));
          ui.head.replaceChildren(el('p', 'g-count', `第 ${at + 1} 步，共 ${g.steps.length} 步`), el('h2', '', s.t));
          [...ui.words.children].forEach((e, i) => anim(e, [{ opacity: 0, transform: `translateX(${22 * dir}px)` }, { opacity: 1, transform: 'none' }], 320, { delay: i * 45 }));
          ui.back.disabled = at === 0; ui.next.textContent = last ? '前往匯入' : '下一步'; ui.next.className = 'btn g-next ' + (s.link || s.ics ? 'line' : 'dark');
        }
      }
      const focusHit = () => { const h = ui.scr.cue.hidden ? ui.scr.box.querySelector('.hit') : ui.scr.cue; if (h) h.focus({ preventScroll: true }); };
      function move(n) { const to = Math.max(0, Math.min(GUIDES[who].steps.length - 1, n)), dir = to < at ? -1 : 1; if (to === at && !frame) return; at = to; frame = 0; keep(); update(dir); }
      go = () => { if (at === GUIDES[who].steps.length - 1) location.hash = '#home'; else move(at + 1); };
      tap = () => { if (frame < frames(GUIDES[who].steps[at]).length - 1) { frame++; update(1); focusHit(); } else if (at === GUIDES[who].steps.length - 1) go(); else { move(at + 1); focusHit(); } };
      build();
    },
  };
})(self);
