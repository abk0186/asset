(function () {
  const L = window.LIFE, A = window.ART;
  const S = L.stations.slice().sort(function (a, b) { return a.y - b.y; });
  const N = S.length, idx = {};
  S.forEach(function (s, i) { idx[s.id] = i; });
  const LINKS = L.links.map(function (l, k) { return Object.assign({ k: k }, l, { ia: idx[l.a], ib: idx[l.b] }); });
  const $ = function (q) { return document.querySelector(q); };
  const kindOf = function (s) { return s.finale ? null : ((L.kindOf || {})[s.id] || 'growth'); };
  const mainColor = function (s) { return s.finale ? '#5A4E8E' : L.kinds[kindOf(s)].color; };
  const iconOf = function (s) { return s.finale ? 'star' : (s.layers[0] ? L.layers[s.layers[0]].icon : 'star'); };
  /* фильтры */
  const hasLink = S.map(function (s, i) { return LINKS.some(function (l) { return l.ia === i || l.ib === i; }); });
  let filt = 'all';
  function inFilter(i, f) {
    f = f || filt; const s = S[i];
    if (f === 'all' || s.finale) return true;
    if (f === 'links') return hasLink[i];
    return L.filters[f].ids.indexOf(s.id) >= 0;
  }
  function linkInFilter(l) { if (filt === 'all' || filt === 'links') return true; return inFilter(l.ia) && inFilter(l.ib) && !S[l.ia].finale; }
  let pres = false;
  const mobile = function () { return window.innerWidth < 900; };

  /* ---------- благосостояние (качественная кривая) ---------- */
  function fOfYear(y) {
    if (y <= S[0].y) return 0;
    for (let i = 0; i < N - 1; i++) if (y <= S[i + 1].y) return i + (y - S[i].y) / (S[i + 1].y - S[i].y);
    return N - 1;
  }
  function extend(arr) { arr = (arr || []).slice(); const last = arr[arr.length - 1]; if (last && last[0] < S[N - 1].y) arr.push([S[N - 1].y, last[1]]); return arr; }
  const W = extend(L.wealth).map(function (p) { return { f: fOfYear(p[0]), v: p[1], y: p[0] }; });
  const CRASH = { a: 2016.1, b: 2016.32 };
  function mono(xs, ys) {
    const n = xs.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = (d[i - 1] * d[i] <= 0) ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], t = a * a + b * b; if (t > 9) { const k = 3 / Math.sqrt(t); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
    return {
      path: function (X, Y) {
        let str = 'M' + X(xs[0]).toFixed(1) + ' ' + Y(ys[0]).toFixed(1);
        for (let i = 0; i < n - 1; i++) { const h = xs[i + 1] - xs[i];
          str += 'C' + X(xs[i] + h / 3).toFixed(1) + ' ' + Y(ys[i] + m[i] * h / 3).toFixed(1) + ' ' + X(xs[i + 1] - h / 3).toFixed(1) + ' ' + Y(ys[i + 1] - m[i + 1] * h / 3).toFixed(1) + ' ' + X(xs[i + 1]).toFixed(1) + ' ' + Y(ys[i + 1]).toFixed(1); }
        return str;
      },
      at: function (x) {
        if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
        let i = 0; while (x > xs[i + 1]) i++;
        const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
      }
    };
  }
  const WM = mono(W.map(function (p) { return p.f; }), W.map(function (p) { return p.v; }));
  const crashF = { a: fOfYear(CRASH.a), b: fOfYear(CRASH.b) };
  const SPP = extend(L.spirit);
  const SPm = mono(SPP.map(function (p) { return fOfYear(p[0]); }), SPP.map(function (p) { return p[1]; }));

  /* ---------- график жизни: благосостояние и духовность (неподвижная полоса) ---------- */
  let LC = null;
  function buildChart() {
    let el = $('#lifechart'); if (!el) { el = document.createElement('div'); el.id = 'lifechart'; document.body.appendChild(el); }
    const m = mobile(), w = window.innerWidth, hudH = $('#hud').offsetHeight;
    const h = m ? 54 : pres ? Math.round(Math.max(72, Math.min(110, window.innerHeight * 0.105))) : Math.round(Math.max(80, Math.min(130, window.innerHeight * 0.125)));
    const top = hudH + (m ? 0 : 6);
    el.style.top = top + 'px'; el.style.height = h + 'px';
    const x0 = m ? 14 : 28, x1 = w - (m ? 14 : 28), yT = m ? 8 : 12, yB = h - (m ? 7 : 12);
    const CX = function (f) { return x0 + (x1 - x0) * f / (N - 1); }, CY = function (v) { return yB - v * (yB - yT); };
    let g = '<svg width="' + w + '" height="' + h + '">' +
      wealthSVG(CX, CY, yB, 'lc') +
      '<path class="sp-line" d="' + SPm.path(CX, CY) + '"/>' +
      '<g id="lcm"><line class="lcm-l" y1="' + (yT - 4) + '" y2="' + (yB + 4) + '"/><circle class="lcm-w" r="' + (m ? 3.5 : 5) + '"/><circle class="lcm-s" r="' + (m ? 3.5 : 5) + '"/></g></svg>' +
      '';
    el.innerHTML = g;
    let lg = $('#lineBtns'); if (!lg) { lg = document.createElement('div'); lg.id = 'lineBtns'; lg.className = 'lc-legend'; lg.setAttribute('aria-label', 'Подсветить линию'); document.body.appendChild(lg); }
    lg.innerHTML = lineBtns('lb') + '<button class="lreset" data-line="">Все линии</button>'; lg.style.top = (top + (m ? 3 : 8)) + 'px';
    if (document.body.dataset.line) setLine(document.body.dataset.line, true);
    const cr = document.querySelector('.photo-credit'); if (cr) { if (!m) el.appendChild(cr); else document.body.appendChild(cr); cr.classList.toggle('in-chart', !m); }
    LC = { CX: CX, CY: CY, top: top, h: h, bottom: top + h };
  }
  /* ---------- три линии: подсветка одной линии ---------- */
  const LINE_ORDER = ['links', 'wealth', 'spirit'];
  function lineBtns(cls) { return LINE_ORDER.map(function (k) { return '<button class="' + cls + ' ln-' + k + '" data-line="' + k + '" aria-pressed="false">' + L.lines.items[k].name + '</button>'; }).join(''); }
  function setLine(k, keep) {
    if (k && !keep && document.body.dataset.line === k) k = '';
    if (k) document.body.dataset.line = k; else delete document.body.dataset.line;
    document.querySelectorAll('[data-line]').forEach(function (b) { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.line === k && !!k); });
  }
  function linesIntroHTML(withActions) {
    const T = L.lines;
    return '<div class="intro-date">' + T.title + '</div>' + overviewSVG(mobile() ? 'phone' : true) +
      '<div class="lines-cols"><div>' + T.intro.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>' +
      '<ul class="three">' + LINE_ORDER.map(function (k) { return '<li class="ln-' + k + '"><b>' + T.items[k].name + '.</b> ' + T.items[k].text + '</li>'; }).join('') + '</ul></div>' +
      '<p class="lines-take">' + T.takeaway + '</p>' +
      (withActions ? '<div class="lines-show"><span>Подсветить на дороге:</span>' + lineBtns('lb big') + '</div><button id="go2">Пойти по дороге →</button>' : '');
  }
  /* обзор всей жизни: три линии целиком, 1986 → сейчас (ось — станции, как у графика вверху) */
  function overviewSVG(compact) {
    const ph = compact === 'phone', w = ph ? 520 : 900, h = ph ? 205 : compact ? 170 : 200, x0 = 16, x1 = w - 16, yT = 14, yB = h - 26;
    const X = function (f) { return x0 + (x1 - x0) * f / (N - 1); }, Y = function (v) { return yB - v * (yB - yT); };
    let g = '<line class="ov-axis" x1="' + x0 + '" y1="' + yB + '" x2="' + x1 + '" y2="' + yB + '"/>';
    const keys = [1986, 2003, 2009, 2016, 2022]; let lastX = -99;
    keys.forEach(function (yy) { const i = S.findIndex(function (s) { return Math.floor(s.y) >= yy; }); if (i < 0) return; const x = X(i); if (x - lastX < 40) return; lastX = x;
      g += '<line class="ov-tick" x1="' + x.toFixed(1) + '" y1="' + yT + '" x2="' + x.toFixed(1) + '" y2="' + (yB + 4) + '"/><text class="ov-yr" x="' + x.toFixed(1) + '" y="' + (h - 8) + '" text-anchor="' + (i ? 'middle' : 'start') + '">' + yy + '</text>'; });
    g += '<text class="ov-yr" x="' + x1 + '" y="' + (h - 8) + '" text-anchor="end">сейчас</text>';
    g += '<g class="ov-c">' + LINKS.map(function (l, n) { const xa = X(Math.min(l.ia, l.ib)), xb = X(Math.max(l.ia, l.ib)), hh = Math.min(yB - yT - 4, 12 + (xb - xa) * 0.42);
      return '<path class="ov-arc' + (l.main ? ' main' : '') + '" pathLength="1" style="animation-delay:' + (0.2 + n * 0.035).toFixed(2) + 's" d="M' + xa.toFixed(1) + ' ' + yB + 'C' + xa.toFixed(1) + ' ' + (yB - hh * 1.33).toFixed(1) + ' ' + xb.toFixed(1) + ' ' + (yB - hh * 1.33).toFixed(1) + ' ' + xb.toFixed(1) + ' ' + yB + '"/>'; }).join('') + '</g>';
    g += '<g class="ov-w">' + wealthSVG(X, Y, yB, 'ov').replace(/class="w-line"/, 'class="w-line" pathLength="1"').replace(/class="w-crash"/, 'class="w-crash" pathLength="1"') + '</g>';
    g += '<g class="ov-s"><path class="ov-s-line" pathLength="1" d="' + SPm.path(X, Y) + '"/></g>';
    return '<figure class="ov' + (ph ? ' ph' : '') + '"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Три линии через всю жизнь, 1986 — сейчас">' + g + '</svg>' +
      '<figcaption><span class="ln-links">Связи</span> — петли: люди и события из прошлого, которые вернулись позже (каждая петля — связь между событиями на этом сайте). <span class="ln-wealth">Благосостояние</span> и <span class="ln-spirit">духовность</span> — как на графике вверху; красным — обвалы 2016 и 2022.</figcaption></figure>';
  }
  /* мини-схема всех связей на сайте (по данным links) */
  function linksMini() {
    const w = 900, h = 96, base = h - 16, X = function (i) { return 12 + (w - 24) * i / (N - 1); };
    let g = '<line x1="12" y1="' + base + '" x2="' + (w - 12) + '" y2="' + base + '" stroke="#c9c1ad" stroke-width="3" stroke-linecap="round"/>';
    LINKS.forEach(function (l) { const a = X(l.ia), b = X(l.ib), hh = Math.min(base - 6, 10 + (b - a) * 0.22);
      g += '<path class="sarc' + (l.main ? ' main' : '') + '" d="M' + a.toFixed(1) + ' ' + base + 'C' + a.toFixed(1) + ' ' + (base - hh).toFixed(1) + ' ' + b.toFixed(1) + ' ' + (base - hh).toFixed(1) + ' ' + b.toFixed(1) + ' ' + base + '"/>'; });
    S.forEach(function (s, i) { g += '<circle cx="' + X(i).toFixed(1) + '" cy="' + base + '" r="3" fill="' + mainColor(s) + '"/>'; });
    const yrs = [[0, S[0].year.replace(/^.*(\d{4})$/, '$1')], [N - 1, 'сейчас']];
    yrs.forEach(function (p) { g += '<text x="' + X(p[0]) + '" y="' + (h - 2) + '" text-anchor="' + (p[0] ? 'end' : 'start') + '" class="lm-t">' + p[1] + '</text>'; });
    return '<svg class="links-mini" viewBox="0 0 ' + w + ' ' + h + '" aria-label="Все связи между событиями">' + g + '</svg><p class="ls-note2">Все связи между событиями на моей дороге.</p>';
  }
  /* слайды-вступление в режиме презентации: все три → связи → духовность → благосостояние как следствие */
  let linesStep = -1;
  const LSTEPS = [null, 'links', 'spirit', 'wealth'];
  function showLinesStep(s) {
    linesStep = s; const on = s >= 0; document.body.classList.toggle('lines-on', on); document.body.style.setProperty('--hud-b', Math.round($('#hud').getBoundingClientRect().bottom) + 'px');
    if (!on) { setLine(''); const pc = $('#presCount'); if (pc && lastActive >= 0) pc.textContent = (lastActive + 1) + ' / ' + N; return; }
    const T = L.lines, k = LSTEPS[s];
    setLine(k || '');
    let h = '<div class="ls-kicker">' + T.title + ' · ' + (s + 1) + ' / 4</div>';
    if (!k) h += '<h2>' + T.title + '</h2>' + T.intro.map(function (p) { return '<p>' + p + '</p>'; }).join('') +
      '<ul class="three">' + LINE_ORDER.map(function (q) { return '<li class="ln-' + q + '"><b>' + T.items[q].name + '</b></li>'; }).join('') + '</ul>';
    else h += '<h2 class="ln-' + k + '">' + T.items[k].name + (k === 'wealth' ? ' — как следствие' : '') + '</h2><p>' + T.items[k].text + '</p>' +
      (k === 'wealth' ? '<p class="ls-note">' + T.crashNote + '</p><p class="lines-take">' + T.takeaway + '</p>' : '');
    $('#linesSlide').innerHTML = '<div class="ls-card">' + h + overviewSVG(false) + '</div>';
    const pc = $('#presCount'); if (pc) pc.textContent = 'Вступление ' + (s + 1) + ' / 4';
    const pb = $('#presBar'); if (pb) pb.style.width = '0%';
  }
  function frameChart(f) {
    if (!LC) return;
    const g = document.getElementById('lcm'); if (!g) return;
    const x = LC.CX(f);
    g.setAttribute('transform', 'translate(' + x.toFixed(1) + ',0)');
    g.querySelector('.lcm-w').setAttribute('cy', LC.CY(WM.at(f)).toFixed(1));
    g.querySelector('.lcm-s').setAttribute('cy', LC.CY(SPm.at(f)).toFixed(1));
    g.classList.toggle('down', f > crashF.a - .05 && f < crashF.b + .35);
  }
  function wealthSVG(X, Y, base, cls) {
    const line = WM.path(X, Y);
    const area = line + 'L' + X(W[W.length - 1].f).toFixed(1) + ' ' + base + 'L' + X(W[0].f).toFixed(1) + ' ' + base + 'Z';
    let crash = 'M' + X(crashF.a).toFixed(1) + ' ' + Y(WM.at(crashF.a)).toFixed(1) + 'L' + X(crashF.b).toFixed(1) + ' ' + Y(WM.at(crashF.b)).toFixed(1);
    (L.wealthDips || []).forEach(function (p) { const fa = fOfYear(p[0]), fb = fOfYear(p[1]); let s = ''; for (let k = 0; k <= 8; k++) { const f = fa + (fb - fa) * k / 8; s += (k ? 'L' : 'M') + X(f).toFixed(1) + ' ' + Y(WM.at(f)).toFixed(1); } crash += s; });
    return '<g class="wealth ' + (cls || '') + '"><path class="w-area" d="' + area + '"/><path class="w-line" d="' + line + '"/><path class="w-crash" d="' + crash + '"/></g>';
  }
  function sparkHTML() {
    const w = 260, h = 70, X = function (f) { return 6 + (w - 12) * f / (N - 1); }, Y = function (v) { return h - 8 - v * (h - 18); };
    const fx = X(idx.bankrupt);
    return '<div class="spark"><div class="spark-t">Благосостояние: рост, обвал в 2016, снова рост</div><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%">' + wealthSVG(X, Y, h - 4, 'mini') +
      '<circle cx="' + fx + '" cy="' + Y(WM.at(crashF.b)) + '" r="4" fill="#D64545"/></svg></div>';
  }

  function hormoneHTML(hm) {
    const w = 270, h = 96, top = 6, bot = 70, vmax = 8.6, Y = function (v) { return bot - (bot - top) * v / vmax; };
    const xs = [46, 142, 232];
    const fmt = function (v) { return v.toFixed(2).replace('.', ','); };
    let g = '<rect x="14" width="' + (w - 22) + '" y="' + Y(hm.hi) + '" height="' + (Y(hm.lo) - Y(hm.hi)) + '" fill="rgba(31,158,105,.12)" rx="4"/>' +
      '<line x1="14" x2="' + (w - 8) + '" y1="' + Y(hm.lo) + '" y2="' + Y(hm.lo) + '" stroke="#1F9E69" stroke-width="1.2" stroke-dasharray="4 3"/>' +
      '<text x="18" y="' + (Y(hm.hi) + 12) + '" text-anchor="start" class="h-ref">норма ' + fmt(hm.lo) + '–' + fmt(hm.hi) + '</text>' +
      '<line x1="14" x2="' + (w - 8) + '" y1="' + bot + '" y2="' + bot + '" stroke="#d9d2c3" stroke-width="1"/>';
    g += '<polyline fill="none" stroke="#5b6476" stroke-width="1.6" points="' + hm.points.map(function (p, i) { return xs[i] + ',' + Y(p.v); }).join(' ') + '"/>';
    hm.points.forEach(function (p, i) {
      const low = p.v < hm.lo, x = xs[i];
      g += '<circle cx="' + x + '" cy="' + Y(p.v) + '" r="5.5" fill="' + (low ? '#D64545' : '#1F9E69') + '" stroke="#fff" stroke-width="1.5"/>' +
        '<text x="' + x + '" y="' + (Y(p.v) - 9) + '" text-anchor="middle" class="h-val" style="fill:' + (low ? '#D64545' : '#157a51') + '">' + fmt(p.v) + '</text>' +
        '<text x="' + x + '" y="' + (bot + 14) + '" text-anchor="middle" class="h-t">' + p.t + '</text>';
    });
    return '<div class="spark"><div class="spark-t">' + hm.label + '</div><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%">' + g + '</svg>' +
      (hm.caption ? '<div class="h-cap">' + hm.caption + '</div>' : '') + '</div>';
  }

  /* ---------- общие куски карточек ---------- */
  function logosHTML(s) {
    let h = '';
    if (s.logos) h += '<div class="logos">' + s.logos.map(function (k) { const g = L.logos[k]; return '<div class="logo" style="background:' + g.bg + '" title="' + g.name + '"><img src="' + g.src + '" alt="' + g.name + '"></div>'; }).join('') + '</div>';
    if (s.badge) h += '<div class="badge">' + s.badge + '</div>';
    if (s.fork && s.title !== 'Поворот не туда') h += '<div class="wt-pill">↯ Поворот не туда</div>';
    return h;
  }
  function linksFor(i) { return LINKS.filter(function (l) { return (l.ia === i || l.ib === i); }); }
  function linkText(l) { return l.text || LINKS.find(function (x) { return x.group === l.group && x.text; }).text; }
  function linkLabel(l) { return l.label || LINKS.find(function (x) { return x.group === l.group && x.label; }).label; }
  function linksHTML(i) {
    const ls = linksFor(i); if (!ls.length) return '';
    const seen = {};
    return '<div class="links">' + ls.map(function (l) {
      const other = l.ia === i ? l.ib : l.ia, o = S[other];
      const key = (l.group || l.k) + '-' + other; if (seen[key]) return ''; seen[key] = 1;
      return '<div class="lk" title="' + linkText(l) + '">' + A.icon('link', 14) + '<span><b>' + linkLabel(l) + '</b></span><button data-go="' + other + '">' + (other > i ? '→ ' : '← ') + o.year.replace(/^.* (\d{4})$/, '$1') + '</button></div>';
    }).join('') + '</div>';
  }
  function forkMini() {
    return '<svg class="fork-mini" viewBox="0 0 280 70" aria-hidden="true"><path d="M0 52H280" stroke="#8a7d6a" stroke-width="12"/><path d="M0 52H280" stroke="#F6E7C4" stroke-width="2" stroke-dasharray="10 10"/>' +
      '<path d="M50 52C90 52 100 14 140 14S190 52 230 52" stroke="#3b3236" stroke-width="10" fill="none"/><path d="M50 52C90 52 100 14 140 14S190 52 230 52" stroke="#C0504D" stroke-width="2" fill="none" stroke-dasharray="5 6"/>' +
      '<text x="140" y="8" text-anchor="middle" class="fm-t">поворот не туда</text><text x="278" y="68" text-anchor="end" class="fm-t ok">назад на дорогу</text></svg>';
  }
  function textHTML(s) {
    let t = s.text; const hl = (L.highlight || {})[s.id];
    if (hl && t.indexOf(hl) >= 0) t = t.replace(hl, '<mark class="hl">' + hl + '</mark>');
    return t;
  }
  function postsHTML(s) {
    const ps = (L.posts || {})[s.id]; if (!ps) return '';
    return '<div class="posts">' + ps.map(function (p) { return '<a class="ig" href="' + p.url + '" target="_blank" rel="noopener">' + p.label + ' ↗</a>'; }).join('') + '</div>';
  }
  function tagsHTML(s) {
    const k = kindOf(s), kd = L.kinds[k];
    let h = '<span class="tag kind" style="--c:' + kd.color + '"><i class="kdot"></i>' + kd.name + '</span>';
    Object.keys(L.filters).forEach(function (f) { if (f !== 'links' && L.filters[f].ids.indexOf(s.id) >= 0) h += '<span class="tag ftag">' + L.filters[f].name + '</span>'; });
    return '<div class="tags">' + h + '</div>';
  }
  function cardInner(s, i) {
    if (s.rules) {
      return '<div class="rules-wrap"><div class="rules-main"><div class="y">' + s.year + '</div><h3>' + s.title + '</h3><ol class="rules">' +
        s.items.map(function (r) { return typeof r === 'string' ? '<li>' + r + '</li>' : '<li><b class="rh">' + r.h + '</b><span class="rt">' + r.t + '</span></li>'; }).join('') + '</ol></div>' +
        '<div class="qr-pair">' + s.qrs.map(function (q) { return '<a class="qr-box" href="' + q.url + '" target="_blank" rel="noopener"><img src="' + q.src + '" alt="QR-код: ' + q.cap + '" width="180" height="180"><div class="qr-cap">' + q.cap + '</div></a>'; }).join('') + '</div></div>' +
        '<button class="again" data-go="0">↺ Пройти путь сначала</button>';
    }
    if (s.finale) {
      return '<div class="y">' + s.year + '</div><h3>' + s.title + '</h3>' +
        '<p>' + s.text + '</p><p>' + s.text2 + '</p><p class="takeaway">' + s.takeaway + '</p><div class="dirs">' + s.directions.map(function (d) { const g = (s.dirGo || {})[d]; return g != null && idx[g] != null ? '<button class="dir" data-go="' + idx[g] + '">' + d + ' →</button>' : '<span>' + d + '</span>'; }).join('') + '<button class="again" data-go="0">↺ Пройти путь сначала</button></div>';
    }
    return logosHTML(s) + '<div class="y">' + s.year + '</div><h3>' + s.title + '</h3>' + (s.text ? '<p>' + textHTML(s) + '</p>' : '') +
      (s.points ? '<ul class="pts">' + s.points.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' : '') +
      (s.placeUnsure ? '<div class="unsure">Город для этой станции нужно уточнить.</div>' : '') +
      (s.lessonLine ? [].concat(s.lessonLine).map(function (t) { return '<div class="lesson-line"><b>Урок:</b> ' + t + '</div>'; }).join('') : '') +
      (s.fork ? forkMini() : '') + (s.hormone ? hormoneHTML(s.hormone) : '') +
      postsHTML(s) + tagsHTML(s) + linksHTML(i);
  }


  /* ---------- сцены и HUD ---------- */
  const eras = Array.from(new Set(S.map(function (s) { return s.era; })));
  const PHOTO = { village: 'kordai', almaty: 'almaty', la: 'la', astana: 'astana', manchester: 'manchester', karaganda: 'karaganda', africa: 'africa', mecca: 'mecca', steppe: 'steppe', usa: 'usa', now: 'now' };
  $('#scenes').innerHTML = eras.map(function (e) { return '<div class="scene photo" data-era="' + e + '"></div>'; }).join('');
  { const cr = document.createElement('a'); cr.className = 'photo-credit'; cr.href = 'https://github.com/abk0186/asset/blob/main/CREDITS.md'; cr.target = '_blank'; cr.rel = 'noopener'; cr.textContent = 'Фото: Wikimedia Commons'; document.body.appendChild(cr); }
  function ensureImg(era) {
    const el = sceneEls[era]; if (!el || el.dataset.loaded) return;
    el.dataset.loaded = 1;
    const src = 'img/' + PHOTO[era] + (window.innerWidth < 900 ? '-m' : '') + '.webp';
    const im = new Image(); im.decoding = 'async';
    im.onload = function () { el.style.backgroundImage = 'url(' + src + ')'; el.classList.add('ready'); };
    im.src = src;
  }
  const sceneEls = {}; document.querySelectorAll('.scene').forEach(function (e) { sceneEls[e.dataset.era] = e; });
  $('#layers').innerHTML = '<button class="chip on" data-f="all">Всё</button>' + Object.keys(L.filters).map(function (k) { return '<button class="chip" data-f="' + k + '">' + L.filters[k].name + '</button>'; }).join('');
  document.querySelectorAll('.chip').forEach(function (c) {
    c.addEventListener('click', function () { setFilter(c.dataset.f === filt ? 'all' : c.dataset.f); });
  });
  function setFilter(f) {
    filt = f;
    document.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c.dataset.f === f); });
    document.body.classList.toggle('filtered', f !== 'all'); document.body.dataset.filt = f;
    applyLayers();
    if (mobile()) { requestAnimationFrame(drawVRoad); }
    const cur = lastActive < 0 ? 0 : lastActive;
    if (!inFilter(cur)) step(1, true);
  }
  function plural(n) { const a = n % 10, b = n % 100; if (a === 1 && b !== 11) return 'год'; if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return 'года'; return 'лет'; }
  let lastEra = null, lastStage = null, lastActive = -1;
  function setHUD(f) {
    const i = Math.max(0, Math.min(N - 1, Math.round(f)));
    const i0 = Math.floor(Math.max(0, Math.min(N - 1, f))), i1 = Math.min(N - 1, i0 + 1), t = f - i0;
    const s = S[i];
    let year = S[i0].y + (S[i1].y - S[i0].y) * Math.max(0, Math.min(1, t));
    if (s.finale && Math.abs(f - i) < .3) year = 2026.9;
    $('#yr').textContent = s.finale ? '2026' : Math.floor(year);
    const age = Math.max(0, Math.floor(year - 1986.07));
    $('#age').textContent = age + ' ' + plural(age);
    $('#place').textContent = L.places[s.place].name + (s.placeUnsure ? ' (?)' : '');
    if (s.era !== lastEra) { if (lastEra) sceneEls[lastEra].classList.remove('on'); sceneEls[s.era].classList.add('on'); lastEra = s.era; }
    for (let k = Math.max(0, i - 1); k <= Math.min(N - 1, i + 3); k++) ensureImg(S[k].era);
    const st = A.stageFor(s);
    if (st !== lastStage) { document.querySelectorAll('.fig-wrap').forEach(function (w) { w.innerHTML = A.figure(st); }); lastStage = st; }
    return i;
  }

  /* ---------- скраб (вся жизнь в одной полосе) ---------- */
  const scrub = $('#scrubSvg'), handle = $('#handle');
  let SW = 0, SX0 = 0, SX1 = 0;
  function sx(i) { return SX0 + (SX1 - SX0) * i / (N - 1); }
  function buildScrub() {
    SW = window.innerWidth; SX0 = mobile() ? 18 : 60; SX1 = SW - SX0;
    const base = mobile() ? 58 : 24;
    let h = '';
    h += '<line x1="' + SX0 + '" x2="' + SX1 + '" y1="' + base + '" y2="' + base + '" stroke="#c9c2b3" stroke-width="3" stroke-linecap="round"/>';
    if (mobile()) LINKS.forEach(function (l) {
      const a = sx(l.ia), b = sx(l.ib), hh = Math.min(base - 8, 8 + (b - a) * 0.22);
      h += '<path class="sarc' + (l.main ? ' main' : '') + '" data-k="' + l.k + '" d="M' + a + ' ' + base + 'C' + a + ' ' + (base - hh) + ' ' + b + ' ' + (base - hh) + ' ' + b + ' ' + base + '"/>';
    });
    let lastY = -99, lastX = -999; const endX = sx(N - 1);
    S.forEach(function (s, i) {
      const x = sx(i);
      h += '<circle class="sdot" data-i="' + i + '" cx="' + x + '" cy="' + base + '" r="' + (mobile() ? 4 : 5.5) + '" fill="' + mainColor(s) + '" stroke="#fff" stroke-width="1.5"/>';
      const yy = Math.floor(s.y);
      if (!mobile() && (yy - lastY >= 3 || i === 0) && !s.finale && x - lastX >= 38 && endX - x >= 50) { h += '<text class="stick" x="' + x + '" y="' + (base + 20) + '" text-anchor="middle">' + yy + '</text>'; lastY = yy; lastX = x; }
    });
    if (!mobile()) h += '<text class="stick" x="' + sx(N - 1) + '" y="' + (base + 20) + '" text-anchor="middle">сейчас</text>';
    scrub.innerHTML = h;
    handle.style.top = (base - (mobile() ? 13 : 15)) + 'px';
    scrub.querySelectorAll('.sdot').forEach(function (d) { d.addEventListener('click', function () { goTo(+d.dataset.i); }); });
  }

  /* ---------- позиционирование и скролл ---------- */
  const GAP = 390, SK = 1.15;
  let fTarget = 0, fCur = 0, vh = window.innerHeight, vw = window.innerWidth;
  function maxScroll() { return Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }
  function fromScroll() {
    if (mobile()) return;
    fTarget = window.scrollY / ((maxScroll()) / (N - 1));
  }
  let navTo = -1, navT = 0;
  function goTo(i) {
    i = Math.max(0, Math.min(N - 1, i));
    if (!inFilter(i)) setFilter('all');
    navTo = i; navT = Date.now();
    $('#intro').classList.add('hide');
    if (linesStep >= 0) showLinesStep(-1);
    if (mobile()) { const el = document.querySelectorAll('.vcard')[i]; window.scrollTo({ top: el.offsetTop - window.innerHeight * 0.42, behavior: 'smooth' }); return; }
    window.scrollTo({ top: i * maxScroll() / (N - 1), behavior: pres ? 'auto' : 'smooth' });
  }
  function curIdx() { if (navTo >= 0 && Date.now() - navT < 1200) return navTo; return mobile() ? Math.max(0, lastActive) : Math.round(fTarget); }
  function step(d, stay) {
    if (pres && linesStep >= 0) { const s = linesStep + d; if (s > 3) { showLinesStep(-1); goTo(0); } else showLinesStep(Math.max(0, s)); return; }
    if (pres && d < 0 && curIdx() === 0 && !stay) { showLinesStep(3); return; }
    let i = curIdx() + d;
    if (stay && d > 0) i = curIdx();
    while (i >= 0 && i < N && !inFilter(i)) i += d > 0 ? 1 : -1;
    if (i < 0 || i >= N) { if (stay) { i = curIdx(); while (i >= 0 && !inFilter(i)) i--; if (i < 0) return; } else return; }
    goTo(i);
  }
  window.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key, inBtn = e.target && /^(BUTTON|A|INPUT|TEXTAREA)$/.test(e.target.tagName);
    if (k === 'Escape') { if (document.body.classList.contains('chap-open')) toggleChapters(false); else if (pres) setPres(false); return; }
    if (k === 'p' || k === 'P' || k === 'з' || k === 'З') { if (!mobile()) { e.preventDefault(); setPres(!pres); } return; }
    if (document.body.classList.contains('chap-open')) return;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey && !inBtn)) { e.preventDefault(); step(1); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey && !inBtn)) { e.preventDefault(); step(-1); }
    else if (k === 'Home') { e.preventDefault(); goTo(0); }
    else if (k === 'End') { e.preventDefault(); goTo(N - 1); }
  });
  document.addEventListener('click', function (e) { const b = e.target.closest('[data-go]'); if (b) goTo(+b.dataset.go); });

  /* ---------- DESKTOP: горизонтальная дорога ---------- */
  let roadY0 = 0, charX = 0;
  function X(i) { return i * GAP; }
  function Y(x) { return roadY0 + 20 * Math.sin(x / 430) + 10 * Math.sin(x / 170); }
  let connTop = 0, connH = 0;
  /* связи — отдельной полосой под карточками: дуги свисают вниз */
  function arcGeom(l) {
    const xa = X(l.ia), xb = X(l.ib), d = xb - xa, y0 = connTop + 10;
    const hmax = (connH - 16) / 0.75;
    const h = l.main ? hmax : Math.min(hmax * 0.92, 26 + d * 0.045) + (l.k % 3) * 7;
    return { xa: xa, xb: xb, y0: y0, h: Math.min(h, hmax), d: 'M' + xa + ' ' + y0 + 'C' + xa + ' ' + (y0 + Math.min(h, hmax)) + ' ' + xb + ' ' + (y0 + Math.min(h, hmax)) + ' ' + xb + ' ' + y0 };
  }
  function bez(g, t) { const u = 1 - t; return { x: u * u * u * g.xa + 3 * u * u * t * g.xa + 3 * u * t * t * g.xb + t * t * t * g.xb, y: g.y0 + 3 * u * t * g.h }; }
  /* «поворот не туда»: может быть несколько станций */
  const FIS = S.map(function (s, i) { return s.fork ? i : -1; }).filter(function (i) { return i >= 0; });
  let FORK_H = 60;
  function forkOff(x) {
    if (!FIS.length || mobile()) return 0;
    let m = 0;
    FIS.forEach(function (FI) { const xs = X(FI) - 0.85 * GAP, xe = X(FI) + 0.85 * GAP;
      if (x > xs && x < xe) { const t = (x - xs) / (xe - xs); m = Math.max(m, FORK_H * (1 - Math.cos(2 * Math.PI * t)) / 2); } });
    return m;
  }
  function forkSVG() { return FIS.map(forkOne).join(''); }
  function forkOne(FI) {
    const xs = X(FI) - 0.85 * GAP, xe = X(FI) + 0.85 * GAP; let pts = [];
    for (let x = xs; x <= xe + 0.1; x += 12) pts.push(x.toFixed(1) + ',' + (Y(x) - forkOff(x)).toFixed(1));
    const d = 'M' + pts.join(' L');
    const sx = xs + 70, sy = Y(sx) - forkOff(sx);
    return '<g class="fork"><path class="fork-base" d="' + d + '"/><path class="fork-top" d="' + d + '"/><path class="fork-dash" d="' + d + '"/>' +
      '<g transform="translate(' + (sx - 18) + ',' + (sy - 74) + ')"><rect x="16" y="22" width="4" height="46" fill="#4a3b36"/><path d="M0 0H62L74 13L62 26H0z" fill="#7A2E2E"/><text x="8" y="17" class="fork-sign">не туда</text></g></g>';
  }
  function buildDesktop() {
    vh = window.innerHeight; vw = window.innerWidth;
    buildChart();
    const scrubH = pres ? 40 : $('#scrub').offsetHeight;
    connH = Math.round(Math.max(96, Math.min(128, vh * 0.14)));
    connTop = vh - scrubH - connH - 4;
    roadY0 = Math.round(LC.bottom + (pres ? Math.max(70, Math.min(96, vh * 0.1)) : Math.max(80, Math.min(120, vh * 0.125))));
    FORK_H = 64;
    const band = $('#connband'); band.style.top = connTop + 'px'; band.style.height = connH + 'px';
    charX = Math.round(vw * (pres ? 0.5 : 0.36));
    document.body.style.height = Math.round((N - 1) * GAP * SK + vh) + 'px';
    const PAD = 2200, W = X(N - 1) + PAD * 2;
    const svg = $('#worldSvg');
    svg.setAttribute('width', W); svg.setAttribute('height', vh); svg.style.left = (-PAD) + 'px';
    let pts = []; for (let x = -PAD; x <= X(N - 1) + PAD; x += 30) pts.push(x + PAD + ',' + Y(x).toFixed(1));
    const road = 'M' + pts.join(' L');
    let h = '<g>' + '<path class="road-base" d="' + road + '"/><path class="road-top" d="' + road + '"/><path class="road-dash" d="' + road + '"/>' +
      '<path id="roadDone" class="road-done" d="' + road + '"/>' + '</g><g transform="translate(' + PAD + ',0)">' +
      forkSVG();
    S.forEach(function (s, i) { h += '<circle class="ctick" data-i="' + i + '" cx="' + X(i) + '" cy="' + (connTop + 10) + '" r="3.5" fill="' + mainColor(s) + '"/>'; });
    LINKS.forEach(function (l) { h += '<path class="arc' + (l.main ? ' main' : '') + '" data-k="' + l.k + '" d="' + arcGeom(l).d + '"/>'; });
    svg.innerHTML = h + '</g>';
    const done = $('#roadDone'); const len = done.getTotalLength(); done.style.strokeDasharray = len; done.dataset.len = len; done.dataset.pad = PAD;
    $('#nodes').innerHTML = S.map(function (s, i) {
      const c = mainColor(s), ly = iconOf(s);
      return '<div class="node' + (s.layers.length > 1 ? ' multi' : '') + (s.finale ? ' finale' : '') + '" data-i="' + i + '" style="--c:' + c + ';left:' + X(i) + 'px;top:' + (Y(X(i)) - (s.fork ? FORK_H : 0)) + 'px">' + A.icon(ly, 16) + '</div>';
    }).join('');
    $('#cards').innerHTML = S.map(function (s, i) {
      const w = cardW(s);
      const left = s.rules ? X(i) - charX + (vw - w) / 2 : pres ? X(i) - w / 2 : X(i) - (s.finale ? 200 : w / 2);
      return '<article class="card' + (s.finale ? ' finale' : '') + (s.rules ? ' rules-card' : '') + '" data-i="' + i + '" style="--c:' + mainColor(s) + ';left:' + left + 'px;top:' + (Y(X(i)) + (s.finale ? 28 : 40)) + 'px;width:' + w + 'px">' + cardInner(s, i) + '</article>';
    }).join('');
    { const lim0 = connTop - 26, limEnd = vh - (pres ? 40 : $('#scrub').offsetHeight) - 14;
      document.querySelectorAll('#cards .card').forEach(function (c) { const s = S[+c.dataset.i], lim = s.rules ? limEnd : lim0;
        c._base = { left: parseFloat(c.style.left), top: c.offsetTop, w: parseFloat(c.style.width), lim: lim, x: X(+c.dataset.i) };
        c.style.maxHeight = (lim - c.offsetTop) + 'px'; c.classList.toggle('preview-cut', c.scrollHeight > c.clientHeight + 1); }); }
    $('#linkLabels').innerHTML = LINKS.filter(function (l) { return l.label; }).map(function (l) {
      return '<div class="llabel' + (l.main ? ' main' : '') + '" data-k="' + l.k + '"><div class="lh">' + A.icon('link', 14) + l.label + '</div><div class="lt">' + l.text + '</div></div>';
    }).join('');
    document.querySelectorAll('.node').forEach(function (n) { n.addEventListener('click', function () { goTo(+n.dataset.i); }); });
    applyLayers(); lastActive = -1;
  }
  function cardW(s) {
    if (s.rules) return Math.round(Math.min(pres ? 1400 : 1080, vw * (pres ? 0.8 : 0.74)));
    if (pres) return Math.round(s.finale ? Math.min(1100, vw * 0.7) : Math.min(1100, vw * 0.6));
    return s.finale ? Math.round(Math.min(680, vw * 0.55)) : 356;
  }
  function l2main(el) { const l = LINKS[+el.dataset.k]; return !!(l && l.main); }
  function frameDesktop(f) {
    const xc = f * GAP;
    $('#world').style.transform = 'translate3d(' + (charX - xc) + 'px,0,0)';
    const ch = $('#char'); ch.style.left = charX + 'px'; const fo = forkOff(xc); ch.style.top = (Y(xc) + 8 - fo) + 'px'; document.body.classList.toggle('wrong', fo > 25);
    const done = $('#roadDone'); const pad = +done.dataset.pad, len = +done.dataset.len;
    done.style.strokeDashoffset = len - (xc + pad) * 1.0006;
    frameChart(f);
    document.body.classList.toggle('crash', f > crashF.a - .02 && f < crashF.b + .6);
    const visL = xc - charX, visR = visL + vw;
    const act = Math.round(f);
    document.querySelectorAll('.llabel').forEach(function (el) {
      const l = LINKS[+el.dataset.k], g = arcGeom(l);
      let chain = [l];
      if (l.group) chain = LINKS.filter(function (x) { return x.group === l.group; });
      const xa = X(chain[0].ia), xb = X(chain[chain.length - 1].ib);
      el._show = false;
      if (xb < visL + 40 || xa > visR - 40 || !linkInFilter(l)) { el.style.opacity = 0; return; }
      const tx = Math.max(Math.max(xa, visL + 170), Math.min((xa + xb) / 2, Math.min(xb, visR - 170)));
      let seg = chain.find(function (c) { return X(c.ia) <= tx && X(c.ib) >= tx; }) || chain[0];
      const gg = arcGeom(seg);
      let lo = 0, hi = 1; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (bez(gg, m).x < tx) lo = m; else hi = m; }
      const p = bez(gg, lo);
      const hot = chain.some(function (c) { return c.ia === act || c.ib === act; });
      el.style.left = p.x + 'px'; el._show = true;
      el.classList.toggle('hot', hot);
      el._x = p.x; el._y = p.y; el._hot = hot;
    });
    /* раздвигаем подписи, чтобы не накладывались */
    const vis = Array.prototype.filter.call(document.querySelectorAll('.llabel'), function (el) { return el._show; });
    vis.sort(function (a, b) { return (l2main(b) - l2main(a)) || (b._hot - a._hot) || (b._y - a._y); });
    const placed = [];
    const bandLo = connTop + 4, bandHi = connTop + connH - 3;
    vis.forEach(function (el) {
      const w = el.offsetWidth, hh = el.offsetHeight;
      let x = Math.max(visL + w / 2 + 10, Math.min(visR - w / 2 - 10, el._x));
      const hitAt = function (yy) { return placed.find(function (r) { return Math.abs(r.x - x) < (r.w + w) / 2 + 8 && yy > r.y - r.h - 5 && yy - hh < r.y + 5; }); };
      const lo = bandLo + hh, hi = bandHi;
      /* прячем подпись, не давая ей вылезти из полосы (старая позиция + выросшая высота) */
      const hide = function () { const ty = parseFloat(el.style.top) || hi; el.style.top = Math.min(hi, Math.max(lo, ty)) + 'px'; el.style.left = x + 'px'; el.style.opacity = 0; };
      if (lo > hi) { if (!el._hot) { hide(); return; } }
      let y0 = Math.max(lo, Math.min(hi, el._y + hh / 2)), y = null;
      const cands = [y0]; for (let k = 1; k < 14; k++) { cands.push(y0 - k * 12, y0 + k * 12); }
      for (const c of cands) { if (c < lo || c > hi) continue; if (!hitAt(c)) { y = c; break; } }
      if (y === null) {
        if (!el._hot) { hide(); return; }
        /* горячая подпись без места — пробуем сдвинуть вбок */
        for (const dx of [w * .6, -w * .6, w * 1.2, -w * 1.2]) { const xx = Math.max(visL + w / 2 + 10, Math.min(visR - w / 2 - 10, x + dx)); const ox = x; x = xx; if (!hitAt(y0)) { y = y0; break; } x = ox; }
        if (y === null) { hide(); return; }
      }
      el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.opacity = 1;
      placed.push({ x: x, y: y, w: w, h: hh });
    });
  }

  /* ---------- MOBILE: вертикальная дорога ---------- */
  function buildMobile() {
    document.body.style.height = '';
    buildChart();
    const hudH = $('#hud').offsetHeight + LC.h; document.documentElement.style.setProperty('--hudH', hudH + 'px');
    const v = $('#vlist');
    v.innerHTML = '<svg id="vsvg"></svg>' + S.map(function (s, i) {
      return '<article class="vcard' + (s.finale ? ' finale' : '') + (s.rules ? ' rules-card' : '') + '" data-i="' + i + '" style="--c:' + mainColor(s) + '"><div class="vnode">' + A.icon(iconOf(s), 14) + '</div>' + cardInner(s, i) + '</article>';
    }).join('');
    v.insertAdjacentHTML('afterbegin', '<div class="vlegend">' + legendHTML() + '</div>');
    if (!$('#vchar')) { const c = document.createElement('div'); c.id = 'vchar'; c.innerHTML = '<div class="fig-wrap"></div>'; document.body.appendChild(c); bindVchar(c); lastStage = null; }
    requestAnimationFrame(drawVRoad);
    applyLayers(); lastActive = -1;
  }
  function drawVRoad() {
    const v = $('#vlist'), svg = $('#vsvg'), H = v.scrollHeight;
    svg.setAttribute('height', H); svg.style.height = H + 'px';
    const cards = v.querySelectorAll('.vcard');
    const ys = Array.prototype.map.call(cards, function (c) { return c.offsetParent ? c.offsetTop + 30 : -1; });
    const RX = 39;
    let h = '<path d="M' + RX + ' 0 V' + H + '" stroke="#8a7d6a" stroke-width="16" stroke-linecap="round" opacity=".85"/><path d="M' + RX + ' 0 V' + H + '" stroke="#F6E7C4" stroke-width="2" stroke-dasharray="10 10"/>';
    FIS.forEach(function (FI) { if (!(ys[FI] > 0)) return; const fy = ys[FI], a = fy - 150, b = fy + 150;
      const fd = 'M' + RX + ' ' + a + 'C' + (RX + 30) + ' ' + (a + 70) + ' ' + (RX + 30) + ' ' + (b - 70) + ' ' + RX + ' ' + b;
      h += '<path d="' + fd + '" stroke="#3b3236" stroke-width="12" fill="none" stroke-linecap="round"/><path d="' + fd + '" stroke="#C0504D" stroke-width="2" fill="none" stroke-dasharray="6 8"/>'; });
    if (false) LINKS.forEach(function (l) {
      const a = ys[l.ia], b = ys[l.ib], bulge = Math.max(4, RX - 12 - Math.min(26, (b - a) / 160));
      h += '<path class="arc" data-k="' + l.k + '" d="M' + (RX - 10) + ' ' + a + 'C' + (RX - 10 - bulge * 1.6) + ' ' + a + ' ' + (RX - 10 - bulge * 1.6) + ' ' + b + ' ' + (RX - 10) + ' ' + b + '" style="stroke-width:2"/>';
    });
    svg.innerHTML = h;
  }
  function frameMobile() {
    const mid = window.scrollY + window.innerHeight * 0.52;
    const cards = document.querySelectorAll('.vcard'); let best = 0, bd = 1e9;
    if (window.scrollY < 60) { let k = 0; while (k < N - 1 && !inFilter(k)) k++; return k; }
    cards.forEach(function (c, i) { if (!c.offsetParent) return; const d = Math.abs(c.offsetTop + 30 - mid); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  /* ---------- активная станция ---------- */
  function setActive(i) {
    if (i === lastActive) return; lastActive = i;
    document.body.classList.toggle('at-rules', !!S[i].rules);
    document.querySelectorAll('#chap li[data-i]').forEach(function (li) { li.classList.toggle('cur', +li.dataset.i === i); });
    const pc = $('#presCount'); if (pc) pc.textContent = (i + 1) + ' / ' + N;
    const pb = $('#presBar'); if (pb) pb.style.width = (100 * i / (N - 1)) + '%';
    document.querySelectorAll('.card,.vcard').forEach(function (c) { const on = +c.dataset.i === i; if (!on && c.classList.contains('act') && c.classList.contains('card')) unfitCard(c); c.classList.toggle('act', on); });
    if (!mobile()) { fitCard(i); const ac = document.querySelector('#cards .card.act'); $('#cards').classList.toggle('wide-act', !!ac && ac._base && parseFloat(ac.style.width) > ac._base.w + 20); }
    document.querySelectorAll('.node').forEach(function (c) { c.classList.toggle('act', +c.dataset.i === i); });
    const ls = linksFor(i).map(function (l) { return l.k; });
    const groups = linksFor(i).map(function (l) { return l.group; }).filter(Boolean);
    document.querySelectorAll('.arc,.sarc').forEach(function (a) {
      const k = +a.dataset.k, l = LINKS[k];
      const hot = ls.indexOf(k) >= 0 || (l.group && groups.indexOf(l.group) >= 0);
      a.classList.toggle('hot', hot); a.classList.toggle('dim', ls.length > 0 && !hot);
      a.classList.toggle('f-off', !linkInFilter(l));
    });
  }
  function applyLayers() {
    document.querySelectorAll('.card,.node').forEach(function (c) { c.classList.toggle('layer-off', !inFilter(+c.dataset.i)); });
    document.querySelectorAll('.vcard').forEach(function (c) { c.classList.toggle('f-hide', !inFilter(+c.dataset.i)); });
    document.querySelectorAll('.ctick').forEach(function (c) { c.style.opacity = inFilter(+c.dataset.i) ? 1 : .15; });
    scrub.querySelectorAll('.sdot').forEach(function (d) { d.style.opacity = inFilter(+d.dataset.i) ? 1 : .15; });
    document.querySelectorAll('.arc,.sarc').forEach(function (a) { a.classList.toggle('f-off', !linkInFilter(LINKS[+a.dataset.k])); });
    document.querySelectorAll('#chap li[data-i]').forEach(function (li) { li.classList.toggle('f-out', !inFilter(+li.dataset.i)); });
    lastActive = -1;
  }
  function legendHTML() { return Object.keys(L.kinds).map(function (k) { return '<span style="--c:' + L.kinds[k].color + '"><i></i>' + L.kinds[k].name + '</span>'; }).join(''); }
  /* режим презентации: подгоняем размер текста активной карточки */
  function fitCard(i) {
    const c = document.querySelector('#cards .card[data-i="' + i + '"]'); if (!c || !c._base) return;
    const s = S[i], b = c._base;
    const fits = function () { return c.scrollHeight <= c.clientHeight + 1; };
    const hasSpark = !!c.querySelector('.spark');
    const place = function (w, fz, tight, ext, cols) {
      c.classList.toggle('cols', !!cols);
      const left = s.rules ? b.left - (w - b.w) / 2 : (s.finale && !pres) ? b.left : b.x - w / 2;
      c.style.width = w + 'px'; c.style.left = left + 'px'; c.style.setProperty('--fz', fz);
      c.classList.toggle('tight', !!tight); c.classList.toggle('ext', !!ext);
      const lim = ext ? vh - (pres ? 40 : $('#scrub').offsetHeight) - 8 : b.lim;
      c.style.maxHeight = (lim - b.top) + 'px';
      return fits();
    };
    if (s.rules) {
      /* сначала на своём месте (шрифт не мельче 0.92), потом шире и выше — поверх дороги */
      const sz = [1.8, 1.65, 1.5, 1.38, 1.26, 1.15, 1.05, 1, .92, .85, .78, .72];
      const hud = $('#hud') ? $('#hud').getBoundingClientRect().bottom : 60, bt = b.top;
      const wA = Math.min(vw - 32, Math.max(b.w, vw * 0.9)), wB = vw - 24;
      const pos = [[bt, b.w], [bt - 60, wA], [bt - 120, wA], [hud + 8, wA], [hud + 8, wB]].filter(function (p, k) { return k === 0 || p[0] >= hud + 8; });
      const tryAt = function (p, f) { b.top = p[0]; c.style.top = p[0] + 'px'; const ok = place(p[1], f, false, false); b.top = bt; document.body.classList.toggle('rules-up', ok && p[0] < bt - 20); return ok; };
      for (let k = 0; k < sz.length && sz[k] >= .92; k++) if (tryAt(pos[0], sz[k])) return;
      for (let k = 0; k < sz.length; k++) if (sz[k] <= 1) for (let q = 0; q < pos.length; q++) if (tryAt(pos[q], sz[k])) return;
      return; }
    const cx = pres ? vw / 2 : charX;
    const wMax = Math.max(b.w, Math.min(pres ? vw - 40 : 2 * cx - 16, (s.finale && !pres) ? vw - charX + 192 : 1e9));
    const ws = [b.w]; [440, 520, 600, 680, 760, 860, 980, 1100, 1250].forEach(function (w) { if (w > b.w && w <= wMax) ws.push(w); });
    const fzs = pres ? [2, 1.85, 1.7, 1.56, 1.44, 1.32, 1.2, 1.1, 1, .92, .85] : [1, .94, .88];
    const tights = pres ? [true] : [false, true];
    if (pres) { for (let f = 0; f < fzs.length; f++) for (let k = 0; k < ws.length; k++) { if (fzs[f] > 1.3 && ws[k] > b.w) continue; if (place(ws[k], fzs[f], true, false)) return; if (hasSpark && ws[k] >= 600 && place(ws[k], fzs[f], true, false, true)) return; } }
    else { for (let t = 0; t < tights.length; t++) for (let f = 0; f < fzs.length; f++) for (let k = 0; k < ws.length; k++) { if (place(ws[k], fzs[f], tights[t], false)) return; if (hasSpark && ws[k] >= 600 && place(ws[k], fzs[f], tights[t], false, true)) return; } }
    /* крайний случай: разрешаем карточке зайти на полосу связей */
    const last = [fzs[fzs.length - 1], .82, .76];
    for (let f = 0; f < last.length; f++) if (place(ws[ws.length - 1], last[f], true, true, hasSpark && ws[ws.length - 1] >= 600)) return;
  }
  function unfitCard(c) {
    const b = c._base; if (!b) return;
    c.style.width = b.w + 'px'; c.style.left = b.left + 'px'; c.style.top = b.top + 'px'; c.style.removeProperty('--fz'); c.style.maxHeight = (b.lim - b.top) + 'px';
    c.classList.remove('tight', 'ext', 'cols'); if (S[+c.dataset.i].rules) document.body.classList.remove('rules-up');
  }
  function setPres(on) {
    pres = !!on; document.body.classList.toggle('pres', pres);
    if (!pres) showLinesStep(-1); else if (!/[?&]at=/.test(location.search) && curIdx() === 0) setTimeout(function () { showLinesStep(0); }, 0);
    $('#presBtn').setAttribute('aria-pressed', pres);
    $('#intro').classList.add('hide');
    const keep = curIdx();
    build(); lastActive = -1;
    setTimeout(function () { window.scrollTo(0, keep * maxScroll() / (N - 1)); fTarget = fCur = keep; }, 30);
  }
  /* главы */
  function buildChapters() {
    let h = '<div class="chap-head"><b>Главы</b><button id="chapClose" aria-label="Закрыть">✕</button></div><div class="chap-legend">' + legendHTML() + '</div><ol>';
    S.forEach(function (s, i) {
      const ch = (L.chapters || {})[s.id]; if (ch) h += '<li class="chap-t">' + ch + '</li>';
      h += '<li data-i="' + i + '"><i style="--c:' + mainColor(s) + '"></i><span class="cy">' + (s.finale ? 'сейчас' : Math.floor(s.y)) + '</span><span class="ct">' + s.title + '</span></li>';
    });
    $('#chap').innerHTML = h + '</ol>';
    $('#chap').addEventListener('click', function (e) {
      if (e.target.closest('#chapClose')) { toggleChapters(false); return; }
      const li = e.target.closest('li[data-i]'); if (!li) return;
      toggleChapters(false); goTo(+li.dataset.i);
    });
  }
  function toggleChapters(on) {
    document.body.classList.toggle('chap-open', on);
    if (on) { const cur = document.querySelector('#chap li.cur'); if (cur) cur.scrollIntoView({ block: 'center' }); }
  }

  /* ---------- перетаскивание человечка и ручки ---------- */
  /* Pointer Events + запасной вариант на touch-событиях (iOS Safari): пока тянем — страница не прокручивается */
  function dragger(el, onStart, onMove, onEnd) {
    let st = null;
    const begin = function (x, y) { st = { x: x, y: y, s: window.scrollY, moved: false }; document.body.classList.add('moved', 'dragging'); if (onStart) onStart(st, x, y); };
    const move = function (x, y) { if (!st) return; if (Math.abs(x - st.x) + Math.abs(y - st.y) > 3) st.moved = true; onMove(st, x, y); };
    const end = function () { if (!st) return; const s0 = st; st = null; document.body.classList.remove('dragging'); if (onEnd) onEnd(s0); };
    el.addEventListener('pointerdown', function (e) { if (e.button > 0) return; begin(e.clientX, e.clientY); try { el.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
    el.addEventListener('pointermove', function (e) { if (st) { move(e.clientX, e.clientY); e.preventDefault(); } });
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('touchstart', function (e) { const t = e.touches[0]; if (!st) begin(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    el.addEventListener('touchmove', function (e) { if (!st) return; const t = e.touches[0]; move(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', function (e) { end(); e.preventDefault(); }, { passive: false });
    el.addEventListener('touchcancel', end);
  }
  /* компьютер: человечек тянется по горизонтали */
  dragger($('#char'), null, function (st, x) { window.scrollTo(0, st.s + (x - st.x) * SK * 1.4); });
  /* полоса внизу: палец ставит ручку в точку, отпустили — встаём на ближайшую станцию */
  function scrubFrac(x) { return Math.max(0, Math.min(1, (x - SX0) / Math.max(1, SX1 - SX0))); }
  const scrubTo = function (st, x) { window.scrollTo(0, scrubFrac(x) * maxScroll()); st.lastX = x; };
  dragger($('#scrub'), function (st, x) { const sd = document.elementFromPoint(x, st.y); st.dot = sd && sd.classList && sd.classList.contains('sdot') ? +sd.dataset.i : null; if (st.dot == null) scrubTo(st, x); },
    function (st, x) { if (st.moved) scrubTo(st, x); },
    function (st) {
      if (!st.moved && st.dot != null) return goTo(st.dot);
      const fr = scrubFrac(st.lastX != null ? st.lastX : st.x);
      if (mobile()) { const cs = document.querySelectorAll('.vcard'); const y = fr * maxScroll() + innerHeight * 0.42; let best = 0, bd = 1e9;
        cs.forEach(function (c, k) { if (!c.offsetParent) return; const d = Math.abs(c.offsetTop - y); if (d < bd) { bd = d; best = k; } }); goTo(best); }
      else goTo(Math.round(fr * (N - 1)));
    });
  /* телефон: человечек на вертикальной дороге тянется вверх-вниз */
  function bindVchar(c) { dragger(c, null, function (st, x, y) { window.scrollTo(0, st.s + (y - st.y) * 3); }); }

  /* ---------- цикл ---------- */
  let prevF = 0, walkT = 0;
  let lastHudH = 0;
  function loop() {
    { const hh = $('#hud').offsetHeight; if (hh !== lastHudH) { const first = !lastHudH; lastHudH = hh; if (!first) build(); } }
    let i, f;
    if (mobile()) {
      i = frameMobile(); f = i;
      const mx = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const pf = window.scrollY / mx;
      handle.style.left = (SX0 + (SX1 - SX0) * pf) + 'px';
      fCur = i; setHUD(i); frameChart(i); document.body.classList.toggle('wrong', !!S[i].fork);
      const vc = $('#vchar'); if (vc) { const mv = Math.abs(window.scrollY - prevF) > 0.5; if (mv) walkT = performance.now(); vc.classList.toggle('walking', performance.now() - walkT < 220); prevF = window.scrollY; }
    } else {
      fromScroll();
      fCur += (fTarget - fCur) * 0.14; if (Math.abs(fTarget - fCur) < 0.0005) fCur = fTarget;
      f = fCur; i = setHUD(f); frameDesktop(f);
      handle.style.left = sx(f) + 'px';
      const moving = Math.abs(f - prevF) > 0.0008; prevF = f;
      const ch = $('#char'); if (moving) walkT = performance.now(); ch.classList.toggle('walking', performance.now() - walkT < 220); if (moving) ch.classList.toggle('back', fTarget < fCur - 0.001);
    }
    setActive(i);
    requestAnimationFrame(loop);
  }
  function build() { buildScrub(); if (mobile()) buildMobile(); else buildDesktop(); lastStage = null; lastEra && sceneEls[lastEra].classList.remove('on'); lastEra = null; }
  let rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 150); });
  buildChapters();
  $('#chapBtn').addEventListener('click', function () { toggleChapters(!document.body.classList.contains('chap-open')); });
  $('#chapShade').addEventListener('click', function () { toggleChapters(false); });
  $('#presBtn').addEventListener('click', function () { setPres(!pres); });
  $('#presExit').addEventListener('click', function () { setPres(false); });
  $('#legend').innerHTML = legendHTML();
  build(); requestAnimationFrame(loop);
  if (/[?&]pres/.test(location.search) && !mobile()) setTimeout(function () { const mm = location.search.match(/[?&]at=([\w]+)/); if (mm) { navTo = /^\d+$/.test(mm[1]) ? +mm[1] : idx[mm[1]]; navT = Date.now(); } setPres(true); }, 20);

  $('#introLines').innerHTML = linesIntroHTML(true);
  function closeIntro() { const it = $('#intro'); it.classList.add('hide'); it.classList.remove('step2'); if (!introReopened) goTo(0); introReopened = false; }
  let introReopened = false;
  function openLinesIntro() { $('#introLines').innerHTML = linesIntroHTML(true); $('#intro').classList.remove('hide'); $('#intro').classList.add('step2'); $('#intro').scrollTop = 0; }
  $('#go').addEventListener('click', openLinesIntro);
  $('#skip').addEventListener('click', function () { introReopened = false; closeIntro(); });
  $('#linesBtn').addEventListener('click', function () { introReopened = $('#intro').classList.contains('hide'); openLinesIntro(); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('#go2')) { closeIntro(); return; }
    const b = e.target.closest('button[data-line]'); if (!b) return;
    setLine(b.dataset.line);
    const ov = document.querySelector('#introLines .ov'); if (ov && b.closest('#intro')) { ov.classList.remove('redraw'); void ov.offsetWidth; ov.classList.add('redraw'); }
  });
  window.addEventListener('wheel', function () { if (!$('#intro').classList.contains('step2')) $('#intro').classList.add('hide'); }, { passive: true, once: true });
  if (/[?&]nointro/.test(location.search)) $('#intro').classList.add('hide');
  const m = location.search.match(/[?&]at=([\w]+)/);
  if (m) setTimeout(function () { navTo = -1; const i = /^\d+$/.test(m[1]) ? +m[1] : idx[m[1]]; if (mobile()) { const el = document.querySelectorAll('.vcard')[i]; window.scrollTo(0, el.offsetTop - innerHeight * 0.42); } else window.scrollTo(0, i * maxScroll() / (N - 1)); }, 60);
  window.__LIFE_JUMP = function (i) { navTo = -1; if (linesStep >= 0) showLinesStep(-1); if (mobile()) { const el = document.querySelectorAll('.vcard')[i]; window.scrollTo(0, el.offsetTop - innerHeight * 0.42); } else { window.scrollTo(0, i * maxScroll() / (N - 1)); fTarget = fCur = i; } };
  window.__LIFE_READY = true;
})();
