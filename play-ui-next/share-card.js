// DLook share image: a 1200 x 1600 PNG of one work, drawn on a canvas.
// Shared by DLook Lite and the main extension; it uses no chrome.* API.
// Needs the qrcode-generator global (vendor/qrcode.js).
(function (root) {
  const W = 1200, H = 1600, P = 72;
  const C = { blue: '#2c64e8', gold: '#efc243', ink: '#172033', sub: '#5b6577', bg: '#f3f6fb', dark: '#141a2a' };
  const FONT_BY = { 'zh-CN': '"PingFang SC","Microsoft YaHei"', ja: '"Hiragino Sans","Yu Gothic UI","Meiryo"', ko: '"Apple SD Gothic Neo","Malgun Gothic"',
    th: '"Thonburi","Leelawadee UI","Noto Sans Thai"', en: '"Segoe UI","Helvetica Neue"' };
  let FONT;
  const yen = v => Number.isFinite(v) ? '¥' + Math.round(v).toLocaleString('ja-JP') : '—';
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  // Latin words stay whole; CJK breaks per character. Ellipsis only when text is cut.
  function wrap(ctx, text, maxWidth, maxLines) {
    const tokens = String(text).match(/[A-Za-z0-9.:'\-]+|[\s\S]/gu) || [];
    const lines = []; let line = ''; let i = 0;
    for (; i < tokens.length; i++) {
      const next = line + tokens[i];
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        if (lines.length === maxLines) break;
        line = tokens[i].trim();
      } else line = next;
    }
    if (i === tokens.length) { if (line) lines.push(line); return lines; }
    let last = lines[maxLines - 1];
    while (last.length && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = last + '…';
    return lines;
  }

  function drawQR(ctx, text, x, y, size) {
    const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
    const n = qr.getModuleCount(), cell = size / n;
    ctx.fillStyle = C.ink;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
      if (qr.isDark(r, c)) ctx.fillRect(x + c * cell, y + r * cell, cell + 0.5, cell + 0.5);
  }


  // ---- per-language copy; keys match both extensions' language codes ----
  const I18N = {
    'zh-CN': { translator: '翻译', genre: '分类', share: 'DLsite 作品分享', scan: '扫码查看作品', rating: '评分', sales: '销量', release: '发售', circle: '社团', voice: '声优',
      scenario: '剧本', illust: '插画', music: '音乐', language: '语言', price: '价格', now: '现价', recorded: 'DLook 记录史低', low: '史低价',
      newLow: '新史低', until: d => '优惠截至 ' + d, footer: d => '价格与史低数据来自 dlook.site · 生成于 ' + d, off: n => n + '% OFF',
      age: { 1: '全年龄', 2: 'R15', 3: 'R18' },
      category: { game: '游戏', comic: '漫画', illust: 'CG · 插画', novel: '小说', movie: '视频 · 动画', audio: '音声 · ASMR', music: '音乐', tool: '工具 · 软件', etc: '其他' },
      floor: { home: '全年龄', maniax: '男性向', pro: '商业 PC · R18', books: '商业书籍', girls: '女性向 TL/BL', bl: 'BL 同人', garumani: '女性向全年龄' } },
    en: { translator: 'Translator', genre: 'Genres', share: 'Shared from DLsite', scan: 'Scan to view', rating: 'Rating', sales: 'Sales', release: 'Release', circle: 'Circle', voice: 'Voice',
      scenario: 'Scenario', illust: 'Illustration', music: 'Music', language: 'Languages', price: 'Price', now: 'Now', recorded: 'DLook recorded low', low: 'At record low',
      newLow: 'New low', until: d => 'Sale ends ' + d, footer: d => 'Prices and record lows by dlook.site · ' + d, off: n => n + '% OFF',
      age: { 1: 'All ages', 2: 'R15', 3: 'R18' },
      category: { game: 'Games', comic: 'Manga', illust: 'CG & illustrations', novel: 'Novels', movie: 'Video', audio: 'Voice & ASMR', music: 'Music', tool: 'Tools', etc: 'Other' },
      floor: { home: 'All ages', maniax: 'Adult', pro: 'PC games R18', books: 'Books', girls: 'Female TL/BL', bl: 'BL doujin', garumani: 'Female all ages' } },
    ja: { translator: '翻訳', genre: 'ジャンル', share: 'DLsite 作品シェア', scan: 'スキャンして作品を見る', rating: '評価', sales: '販売数', release: '販売日', circle: 'サークル', voice: '声優',
      scenario: 'シナリオ', illust: 'イラスト', music: '音楽', language: '対応言語', price: '価格', now: '現在価格', recorded: 'DLook 記録最安値', low: '最安値',
      newLow: '最安値更新', until: d => d + ' まで', footer: d => '価格・最安値データ：dlook.site · ' + d + ' 作成', off: n => n + '%OFF',
      age: { 1: '全年齢', 2: 'R15', 3: '18禁' },
      category: { game: 'ゲーム', comic: 'マンガ', illust: 'CG・イラスト', novel: 'ノベル', movie: '動画', audio: 'ボイス・ASMR', music: '音楽', tool: 'ツール', etc: 'その他' },
      floor: { home: '全年齢', maniax: '男性向け', pro: '美少女ゲーム', books: 'ブックス', girls: '女性向け', bl: 'BL', garumani: '乙女' } },
    ko: { translator: '번역', genre: '장르', share: 'DLsite 작품 공유', scan: '스캔하여 작품 보기', rating: '평점', sales: '판매수', release: '발매일', circle: '서클', voice: '성우',
      scenario: '시나리오', illust: '일러스트', music: '음악', language: '언어', price: '가격', now: '현재가', recorded: 'DLook 기록 최저가', low: '최저가',
      newLow: '최저가 갱신', until: d => d + ' 까지', footer: d => '가격 및 최저가 데이터: dlook.site · ' + d, off: n => n + '% OFF',
      age: { 1: '전연령', 2: 'R15', 3: 'R18' },
      category: { game: '게임', comic: '만화', illust: 'CG · 일러스트', novel: '노벨', movie: '동영상', audio: '보이스 · ASMR', music: '음악', tool: '툴', etc: '기타' },
      floor: { home: '전연령', maniax: '남성향', pro: 'PC 게임 R18', books: '북스', girls: '여성향 TL/BL', bl: 'BL', garumani: '여성향 전연령' } },
    th: { translator: 'ผู้แปล', genre: 'หมวดหมู่', share: 'แชร์ผลงานจาก DLsite', scan: 'สแกนเพื่อดูผลงาน', rating: 'คะแนน', sales: 'ยอดขาย', release: 'วันขาย', circle: 'เซอร์เคิล', voice: 'นักพากย์',
      scenario: 'บท', illust: 'ภาพประกอบ', music: 'ดนตรี', language: 'ภาษา', price: 'ราคา', now: 'ราคาปัจจุบัน', recorded: 'ราคาต่ำสุดที่ DLook บันทึก', low: 'ต่ำสุด',
      newLow: 'ต่ำสุดใหม่', until: d => 'สิ้นสุด ' + d, footer: d => 'ข้อมูลราคาจาก dlook.site · ' + d, off: n => 'ลด ' + n + '%',
      age: { 1: 'ทุกวัย', 2: 'R15', 3: 'R18' },
      category: { game: 'เกม', comic: 'มังงะ', illust: 'CG · ภาพประกอบ', novel: 'นิยาย', movie: 'วิดีโอ', audio: 'เสียง · ASMR', music: 'ดนตรี', tool: 'เครื่องมือ', etc: 'อื่นๆ' },
      floor: { home: 'ทุกวัย', maniax: 'สำหรับผู้ชาย', pro: 'เกม PC R18', books: 'หนังสือ', girls: 'สำหรับผู้หญิง TL/BL', bl: 'BL', garumani: 'สำหรับผู้หญิง ทุกวัย' } },
  };
  const LANG_NAMES = { JPN: '日本語', ENG: 'English', CHI: '中文', CHI_HANS: '简体中文', CHI_HANT: '繁體中文', KO_KR: '한국어',
    SPA: 'Español', GER: 'Deutsch', FRE: 'Français', IND: 'Bahasa Indonesia', ITA: 'Italiano', POR: 'Português',
    SWE: 'Svenska', THA: 'ไทย', VIE: 'Tiếng Việt' };

  function chip(ctx, x, y, text, { fill = '#eef2fa', color = C.sub, bold = false, size = 28, h = 54, stroke } = {}) {
    ctx.font = `${bold ? 700 : 500} ${size}px ${FONT}`;
    const w = ctx.measureText(text).width + 40;
    rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 20, y + h / 2 + 1);
    return w;
  }

  // R18 covers are shared blurred: only colour blocks remain.
  const isAdult = item => String(item.ageCategory) === '3';
  const COVER_BLUR = 22;          // px on the 760px-wide cover
  const COVER_DIM = 0.18;         // darken so the blur reads as intentional
  function drawBlurred(ctx, image, x, y, w, h) {
    // Draw past the clip so the blur never pulls in transparent edges.
    const m = COVER_BLUR * 3;
    ctx.filter = 'blur(1px)';
    const filters = ctx.filter === 'blur(1px)';
    ctx.filter = 'none';
    if (filters) {
      ctx.filter = `blur(${COVER_BLUR}px)`;
      ctx.drawImage(image, x - m, y - m, w + m * 2, h + m * 2);
      ctx.filter = 'none';
    } else {
      // Canvas filters are missing (older Safari): downscale, then smooth upscale.
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(w / 24)); small.height = Math.max(1, Math.round(h / 24));
      const sc = small.getContext('2d');
      sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = 'high';
      sc.drawImage(image, 0, 0, small.width, small.height);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(small, x - m, y - m, w + m * 2, h + m * 2);
    }
    ctx.fillStyle = `rgba(0,0,0,${COVER_DIM})`;
    ctx.fillRect(x - m, y - m, w + m * 2, h + m * 2);
  }

  function renderShareCard(ctx, item, { cover, logo, qrText, language = 'zh-CN' }) {
    const t = I18N[language] || I18N['zh-CN'];
    FONT = `${FONT_BY[language] || FONT_BY.en},"PingFang SC","Microsoft YaHei","Hiragino Sans","Noto Sans CJK SC",system-ui,sans-serif`;
    const fmtDate = (value, withTime) => new Date(value).toLocaleString(language + '-u-ca-gregory', withTime
      ? { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' } : { year: 'numeric', month: '2-digit', day: '2-digit' });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createLinearGradient(0, 0, 0, 760);
    glow.addColorStop(0, '#e7efff'); glow.addColorStop(1, '#ffffff');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 760);

    // logo, top-left
    if (logo) ctx.drawImage(logo, P, 56, 168, 53);
    // DLook wordmark baseline is at 34/38 of the logo height; put the subtitle on the same line.
    ctx.font = `500 26px ${FONT}`; ctx.fillStyle = C.sub; ctx.textBaseline = 'alphabetic';
    ctx.fillText(t.share + ' · ' + item.id, P + 190, 56 + 53 * 34 / 38);

    // cover, left under the logo (4:3)
    const cx = P, cy = 144, cw = 760, ch = 570;
    ctx.save(); rr(ctx, cx, cy, cw, ch, 30); ctx.clip();
    ctx.fillStyle = C.bg; ctx.fillRect(cx, cy, cw, ch);
    if (cover) {
      const s = Math.max(cw / cover.width, ch / cover.height);
      const dw = cover.width * s, dh = cover.height * s, dx = cx + (cw - dw) / 2, dy = cy + (ch - dh) / 2;
      if (isAdult(item)) drawBlurred(ctx, cover, dx, dy, dw, dh);
      else ctx.drawImage(cover, dx, dy, dw, dh);
    }
    ctx.restore();

    // QR card, top-right
    const qw = 268, qx = W - P - qw, qy = cy;   // top edge level with the cover
    ctx.save(); ctx.shadowColor = 'rgba(30,50,110,.16)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 8;
    rr(ctx, qx, qy, qw, 322, 28); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    drawQR(ctx, qrText, qx + 20, qy + 20, qw - 40);
    ctx.font = `600 26px ${FONT}`; ctx.fillStyle = C.ink; ctx.textAlign = 'center';
    ctx.fillText(t.scan, qx + qw / 2, qy + 286); ctx.textAlign = 'left';

    // stat tiles under the QR, ending level with the cover
    const stats = [
      [t.rating, Number.isFinite(item.rating?.stars) ? '★ ' + item.rating.stars.toFixed(2) : '—'],
      [t.sales, Number.isFinite(item.salesCount) ? item.salesCount.toLocaleString(language) : '—'],
      [t.release, item.releaseDate || '—'],
    ];
    // three 68px rows between the QR card (ends cy+322) and the cover's bottom edge (cy+ch)
    stats.forEach(([label, value], i) => {
      const y = cy + ch - 228 + i * 80;
      rr(ctx, qx, y, qw, 68, 20); ctx.fillStyle = C.bg; ctx.fill();
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.font = `700 ${value.length > 8 ? 25 : 30}px ${FONT}`; ctx.fillStyle = C.ink; ctx.fillText(value, qx + qw - 22, y + 35);
      const room = qw - 44 - ctx.measureText(value).width - 14;
      ctx.textAlign = 'left';
      let size = 24; ctx.font = `500 ${size}px ${FONT}`;
      while (size > 17 && ctx.measureText(label).width > room) ctx.font = `500 ${--size}px ${FONT}`;
      ctx.fillStyle = C.sub; ctx.fillText(wrap(ctx, label, room, 1)[0], qx + 22, y + 35);
      ctx.textAlign = 'left';
    });

    // title (max 2 lines)
    let y = 770;
    ctx.font = `800 52px ${FONT}`; ctx.fillStyle = C.ink; ctx.textBaseline = 'top';
    for (const line of wrap(ctx, item.title, W - P * 2, 2)) { ctx.fillText(line, P, y); y += 68; }

    // people (max 3 rows)
    y += 18;
    const people = [];
    // Community translations: the circle is the original's, the translator shares its row.
    // dlook.site sends the translator as { id, name }; DLsite pages may pass a plain name.
    const translator = typeof item.translator === 'string' ? item.translator : item.translator?.name || '';
    if (item.circle?.name) people.push([t.circle, item.circle.name + (translator ? `  ·  ${t.translator} ${translator}` : '')]);
    else if (translator) people.push([t.translator, translator]);
    for (const [k, label] of ['voice', 'scenario', 'illust', 'music'].map(k => [k, t[k]]))
      if (item.creators?.[k]?.length) people.push([label, item.creators[k].slice(0, 4).join(' / ')]);
    // Genre tags need room above the price panel: then only the two most useful people rows.
    const genres = Array.isArray(item.genres) ? item.genres.filter(name => typeof name === 'string' && name.trim()) : [];
    people.splice(genres.length ? 2 : 3);
    // label column fits the longest label in this language
    ctx.font = `500 30px ${FONT}`;
    const LW = Math.max(100, ...people.slice(0, 3).map(([l]) => ctx.measureText(l).width + 28), ctx.measureText(t.language).width + 28, ctx.measureText(t.genre).width + 28);
    for (const [label, value] of people.slice(0, 3)) {
      ctx.font = `500 30px ${FONT}`; ctx.fillStyle = C.sub; ctx.fillText(label, P, y);
      ctx.fillStyle = C.ink; ctx.fillText(wrap(ctx, value, W - P * 2 - LW, 1)[0], P + LW, y);
      y += 44;
    }

    // tags
    y += 20; let x = P;
    const age = t.age[item.ageCategory];
    for (const tag of [t.category[item.category] || item.categoryName, t.floor[item.floor?.id] || item.floor?.name, age].filter(Boolean))
      x += chip(ctx, x, y, tag, item.ageCategory === '3' && tag === age
        ? { fill: '#e5344a', color: '#fff', bold: true } : { fill: C.blue, color: '#fff', bold: true }) + 14;

    // Rows below the tags stop above the price panel; whatever does not fit is left out.
    const limit = H - 120 - 228 - 16;
    let next = y + 54 + 14;

    // language editions on their own row
    const langs = (item.languages || []).filter(code => LANG_NAMES[code]);
    const shown = langs.includes('CHI_HANS') || langs.includes('CHI_HANT') ? langs.filter(code => code !== 'CHI') : langs;
    if (shown.length) {
      y = next; x = P + LW;
      ctx.font = `500 30px ${FONT}`; ctx.fillStyle = C.sub; ctx.textBaseline = 'middle'; ctx.fillText(t.language, P, y + 24);
      for (const code of shown) {
        ctx.font = `600 26px ${FONT}`;
        if (x + ctx.measureText(LANG_NAMES[code]).width + 36 > W - P) { x = P + LW; y += 60; }
        x += chip(ctx, x, y, LANG_NAMES[code], { fill: '#fff', color: C.blue, bold: true, size: 26, h: 48, stroke: '#c9d8fb' }) + 12;
      }
      next = y + 48 + 14;
    }

    // DLsite genre tags (when the caller has them), up to the space left
    if (genres.length && next + 44 <= limit) {
      y = next; x = P + LW;
      ctx.font = `500 30px ${FONT}`; ctx.fillStyle = C.sub; ctx.textBaseline = 'middle'; ctx.fillText(t.genre, P, y + 22);
      for (const name of genres) {
        const text = '# ' + name.trim();
        ctx.font = `500 24px ${FONT}`;
        const w = ctx.measureText(text).width + 40;
        if (x + w > W - P) {
          if (y + 52 + 44 > limit) break;
          x = P + LW; y += 52;
        }
        x += chip(ctx, x, y, text, { fill: '#eef3ff', color: '#2f4a7a', size: 24, h: 44 }) + 10;
      }
    }

    // price panel, anchored to the bottom
    const p = item.price || {};
    const discounted = p.discountPercent > 0 && p.current < p.original;
    const atLow = discounted && (p.isHistoricalLow || p.current <= p.historicalLow);
    const newLow = atLow && p.newLowUntil && Date.parse(p.newLowUntil) > Date.now();
    const state = newLow ? 'new-low' : atLow ? 'low' : 'record';
    const ph = 228, py = H - 120 - ph, px0 = P + 40;
    rr(ctx, P, py, W - P * 2, ph, 34);
    ctx.fillStyle = state === 'new-low' ? C.dark : state === 'low' ? '#fff6da' : '#edf2ff'; ctx.fill();
    const soft = state === 'new-low' ? '#b9c2d6' : C.sub;
    ctx.textBaseline = 'alphabetic';
    ctx.font = `500 28px ${FONT}`; ctx.fillStyle = soft; ctx.fillText(discounted ? t.now : t.price, px0, py + 64);
    ctx.font = `800 88px ${FONT}`; ctx.fillStyle = state === 'record' ? C.blue : state === 'low' ? '#a67800' : C.gold;
    const now = yen(p.current); ctx.fillText(now, px0, py + 168);
    if (discounted) {
      let px = px0 + ctx.measureText(now).width + 24;
      ctx.font = `500 32px ${FONT}`; ctx.fillStyle = soft;
      const was = yen(p.original); ctx.fillText(was, px, py + 164);
      const ww = ctx.measureText(was).width; ctx.fillRect(px, py + 152, ww, 2); px += ww + 18;
      chip(ctx, px, py + 122, t.off(p.discountPercent), { fill: '#e8423f', color: '#fff', bold: true });
    }
    const rx = W - P - 40;
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    if (atLow) {
      ctx.font = `800 32px ${FONT}`;
      const label = newLow ? t.newLow : t.low, w = ctx.measureText(label).width + 48;
      rr(ctx, rx - w, py + 34, w, 60, 30); ctx.fillStyle = C.gold; ctx.fill();
      ctx.fillStyle = C.dark; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, rx - w / 2, py + 65);
      ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    } else if (Number.isFinite(p.historicalLow)) {
      ctx.font = `500 28px ${FONT}`; ctx.fillStyle = soft; ctx.fillText(t.recorded, rx, py + 64);
      ctx.font = `800 ${discounted ? 38 : 50}px ${FONT}`; ctx.fillStyle = C.ink;
      ctx.fillText(yen(p.historicalLow) + (p.historicalLowOff ? '  ' + t.off(p.historicalLowOff) : ''), rx, py + 132);
    }
    if (discounted && p.saleEnd) {
      ctx.font = `500 26px ${FONT}`; ctx.fillStyle = soft; ctx.fillText(t.until(fmtDate(p.saleEnd, true)), rx, py + 190);
    }

    // footer
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `500 24px ${FONT}`; ctx.fillStyle = '#8a93a5';
    ctx.fillText(t.footer(fmtDate(Date.now())), P, H - 60);
    ctx.textAlign = 'right'; ctx.fillStyle = C.blue; ctx.font = `700 26px ${FONT}`;
    ctx.fillText('dlook.site', W - P, H - 60); ctx.textAlign = 'left';
  }

  // Returns a 1200 x 1600 canvas. cover and logo are loaded images (or null);
  // qrText is the link the QR code opens.
  function render(item, { cover = null, logo = null, qrText, language = 'zh-CN' }) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    renderShareCard(canvas.getContext('2d'), item, { cover, logo, qrText, language: I18N[language] ? language : 'en' });
    return canvas;
  }

  root.DLookShareCard = { render, width: W, height: H };
})(typeof globalThis !== 'undefined' ? globalThis : this);
