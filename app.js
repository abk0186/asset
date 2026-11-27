(function () {
  const L = window.LIFE, A = window.ART;
  const S = L.stations.slice().sort(function (a, b) { return a.y - b.y; });
  const N = S.length, idx = {};
  S.forEach(function (s, i) { idx[s.id] = i; });
  const LINKS = L.links.map(function (l, k) { return Object.assign({ k: k }, l, { ia: idx[l.a], ib: idx[l.b] }); });
  const hidden = {};
  const $ = function (q) { return document.querySelector(q); };
  const mainColor = function (s) { return s.finale ? '#5A4E8E' : s.shock ? '#9B1C1C' : L.layers[s.layers[0]].color; };
  const mobile = function () { return window.innerWidth < 900; };

  /* ---------- благосостояние (качественная кривая) ---------- */
  function fOfYear(y) {
    if (y <= S[0].y) return 0;
    for (let i = 0; i < N - 1; i++) if (y <= S[i + 1].y) return i + (y - S[i].y) / (S[i + 1].y - S[i].y);
    return N - 1;
  }
  const W = (L.wealth || []).map(function (p) { return { f: fOfYear(p[0]), v: p[1], y: p[0] }; });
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
  const SPm = mono((L.spirit || []).map(function (p) { return fOfYear(p[0]); }), (L.spirit || []).map(function (p) { return p[1]; }));

  /* ---------- график жизни: благосостояние и духовность (неподвижная полоса) ---------- */
  let LC = null;
  function buildChart() {
    let el = $('#lifechart'); if (!el) { el = document.createElement('div'); el.id = 'lifechart'; document.body.appendChild(el); }
    const m = mobile(), w = window.innerWidth, hudH = $('#hud').offsetHeight;
    const h = m ? 54 : Math.round(Math.max(96, Math.min(130, window.innerHeight * 0.135)));
    const top = hudH + (m ? 0 : 6);
    el.style.top = top + 'px'; el.style.height = h + 'px';
    const x0 = m ? 14 : 28, x1 = w - (m ? 14 : 28), yT = m ? 8 : 12, yB = h - (m ? 7 : 12);
    const CX = function (f) { return x0 + (x1 - x0) * f / (N - 1); }, CY = function (v) { return yB - v * (yB - yT); };
    let g = '<svg width="' + w + '" height="' + h + '">' +
      wealthSVG(CX, CY, yB, 'lc') +
      '<path class="sp-line" d="' + SPm.path(CX, CY) + '"/>' +
      '<g id="lcm"><line class="lcm-l" y1="' + (yT - 4) + '" y2="' + (yB + 4) + '"/><circle class="lcm-w" r="' + (m ? 3.5 : 5) + '"/><circle class="lcm-s" r="' + (m ? 3.5 : 5) + '"/></g></svg>' +
      '<div class="lc-legend"><span class="lw">Благосостояние</span><span class="ls">Духовность</span></div>';
    el.innerHTML = g;
    const cr = document.querySelector('.photo-credit'); if (cr) { if (!m) el.appendChild(cr); else document.body.appendChild(cr); cr.classList.toggle('in-chart', !m); }
    LC = { CX: CX, CY: CY, top: top, h: h, bottom: top + h };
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
    const crash = 'M' + X(crashF.a).toFixed(1) + ' ' + Y(WM.at(crashF.a)).toFixed(1) + 'L' + X(crashF.b).toFixed(1) + ' ' + Y(WM.at(crashF.b)).toFixed(1);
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
  function cardInner(s, i) {
    if (s.finale) {
      return '<div class="y">' + s.year + '</div><h3>' + s.title + '</h3>' +
        '<p>' + s.text + '</p><p>' + s.text2 + '</p><p class="takeaway">' + s.takeaway + '</p><div class="dirs">' + s.directions.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '<button class="again" data-go="0">↺ Пройти путь сначала</button></div>';
    }
    return logosHTML(s) + '<div class="y">' + s.year + '</div><h3>' + s.title + '</h3><p>' + s.text + '</p>' +
      (s.placeUnsure ? '<div class="unsure">Город для этой станции нужно уточнить.</div>' : '') +
      (s.lessonLine ? '<div class="lesson-line"><b>Урок:</b> ' + s.lessonLine + '</div>' : '') +
      (s.fork ? forkMini() : '') + (s.hormone ? hormoneHTML(s.hormone) : '') +
      '<div class="tags">' + s.layers.map(function (k) { const ly = L.layers[k]; return '<span class="tag" style="--c:' + ly.color + '">' + A.icon(ly.icon, 12) + ly.short + '</span>'; }).join('') + '</div>' +
      linksHTML(i);
  }
  function layerOff(s) { return !s.finale && s.layers.every(function (k) { return hidden[k]; }); }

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
  $('#layers').innerHTML = Object.keys(L.layers).map(function (k) { const ly = L.layers[k]; return '<span class="chip" data-layer="' + k + '" style="--c:' + ly.color + '">' + A.icon(ly.icon, 15) + ly.name + '</span>'; }).join('');
  document.querySelectorAll('.chip').forEach(function (c) {
    c.addEventListener('click', function () { const k = c.dataset.layer; hidden[k] = !hidden[k]; c.classList.toggle('off', !!hidden[k]); applyLayers(); });
  });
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
  function goTo(i) {
    i = Math.max(0, Math.min(N - 1, i));
    if (mobile()) { const el = document.querySelectorAll('.vcard')[i]; window.scrollTo({ top: el.offsetTop - window.innerHeight * 0.42, behavior: 'smooth' }); return; }
    window.scrollTo({ top: i * maxScroll() / (N - 1), behavior: 'smooth' });
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(Math.round(fCur) + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(Math.round(fCur) - 1); }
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
  const FI = S.findIndex(function (s) { return s.fork; });
  let FORK_H = 60;
  function forkOff(x) {
    if (FI < 0 || mobile()) return 0;
    const xs = X(FI) - 0.85 * GAP, xe = X(FI) + 0.85 * GAP;
    if (x <= xs || x >= xe) return 0;
    const t = (x - xs) / (xe - xs); return FORK_H * (1 - Math.cos(2 * Math.PI * t)) / 2;
  }
  function forkSVG() {
    if (FI < 0) return '';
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
    const scrubH = $('#scrub').offsetHeight;
    connH = Math.round(Math.max(96, Math.min(128, vh * 0.14)));
    connTop = vh - scrubH - connH - 4;
    roadY0 = Math.round(LC.bottom + Math.max(92, Math.min(120, vh * 0.135)));
    FORK_H = 64;
    const band = $('#connband'); band.style.top = connTop + 'px'; band.style.height = connH + 'px';
    charX = Math.round(vw * 0.36);
    document.body.style.height = Math.round((N - 1) * GAP * SK + vh) + 'px';
    const PAD = 2200, W = X(N - 1) + PAD * 2;
    const svg = $('#worldSvg');
    svg.setAttribute('width', W); svg.setAttribute('height', vh); svg.style.left = (-PAD) + 'px';
    let pts = []; for (let x = -PAD; x <= X(N - 1) + PAD; x += 30) pts.push(x + PAD + ',' + Y(x).toFixed(1));
    const road = 'M' + pts.join(' L');
    let h = '<g>' + '<path class="road-base" d="' + road + '"/><path class="road-top" d="' + road + '"/><path class="road-dash" d="' + road + '"/>' +
      '<path id="roadDone" class="road-done" d="' + road + '"/>' + '</g><g transform="translate(' + PAD + ',0)">' +
      forkSVG();
    S.forEach(function (s, i) { h += '<circle class="ctick" cx="' + X(i) + '" cy="' + (connTop + 10) + '" r="3.5" fill="' + mainColor(s) + '"/>'; });
    LINKS.forEach(function (l) { h += '<path class="arc' + (l.main ? ' main' : '') + '" data-k="' + l.k + '" d="' + arcGeom(l).d + '"/>'; });
    svg.innerHTML = h + '</g>';
    const done = $('#roadDone'); const len = done.getTotalLength(); done.style.strokeDasharray = len; done.dataset.len = len; done.dataset.pad = PAD;
    $('#nodes').innerHTML = S.map(function (s, i) {
      const c = mainColor(s), ly = s.finale ? 'star' : L.layers[s.layers[0]].icon;
      return '<div class="node' + (s.layers.length > 1 ? ' multi' : '') + (s.finale ? ' finale' : '') + '" data-i="' + i + '" style="--c:' + c + ';left:' + X(i) + 'px;top:' + (Y(X(i)) - (s.fork ? FORK_H : 0)) + 'px">' + A.icon(ly, 16) + '</div>';
    }).join('');
    $('#cards').innerHTML = S.map(function (s, i) {
      const w = s.finale ? Math.round(Math.min(680, vw * 0.55)) : 330;
      return '<article class="card' + (s.finale ? ' finale' : '') + '" data-i="' + i + '" style="--c:' + mainColor(s) + ';left:' + (X(i) - (s.finale ? 200 : w / 2)) + 'px;top:' + (Y(X(i)) + (s.finale ? 28 : 40)) + 'px' + (s.finale ? ';width:' + w + 'px' : '') + '">' + cardInner(s, i) + '</article>';
    }).join('');
    { const lim = connTop - 26;
      document.querySelectorAll('#cards .card').forEach(function (c) { c.classList.add('act'); c.classList.toggle('tight', c.offsetTop + c.offsetHeight > lim); c.style.maxHeight = (lim - c.offsetTop) + 'px'; c.classList.remove('act'); }); }
    $('#linkLabels').innerHTML = LINKS.filter(function (l) { return l.label; }).map(function (l) {
      return '<div class="llabel' + (l.main ? ' main' : '') + '" data-k="' + l.k + '"><div class="lh">' + A.icon('link', 14) + l.label + '</div><div class="lt">' + l.text + '</div></div>';
    }).join('');
    document.querySelectorAll('.node').forEach(function (n) { n.addEventListener('click', function () { goTo(+n.dataset.i); }); });
    applyLayers(); lastActive = -1;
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
      if (xb < visL + 40 || xa > visR - 40) { el.style.opacity = 0; return; }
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
      return '<article class="vcard' + (s.finale ? ' finale' : '') + '" data-i="' + i + '" style="--c:' + mainColor(s) + '"><div class="vnode">' + A.icon(s.finale ? 'star' : L.layers[s.layers[0]].icon, 14) + '</div>' + cardInner(s, i) + '</article>';
    }).join('');
    if (!$('#vchar')) { const c = document.createElement('div'); c.id = 'vchar'; c.innerHTML = '<div class="fig-wrap"></div>'; document.body.appendChild(c); lastStage = null; }
    requestAnimationFrame(drawVRoad);
    applyLayers(); lastActive = -1;
  }
  function drawVRoad() {
    const v = $('#vlist'), svg = $('#vsvg'), H = v.scrollHeight;
    svg.setAttribute('height', H); svg.style.height = H + 'px';
    const cards = v.querySelectorAll('.vcard');
    const ys = Array.prototype.map.call(cards, function (c) { return c.offsetTop + 30; });
    const RX = 39;
    let h = '<path d="M' + RX + ' 0 V' + H + '" stroke="#8a7d6a" stroke-width="16" stroke-linecap="round" opacity=".85"/><path d="M' + RX + ' 0 V' + H + '" stroke="#F6E7C4" stroke-width="2" stroke-dasharray="10 10"/>';
    if (FI >= 0) { const fy = ys[FI], a = fy - 150, b = fy + 150;
      const fd = 'M' + RX + ' ' + a + 'C' + (RX + 30) + ' ' + (a + 70) + ' ' + (RX + 30) + ' ' + (b - 70) + ' ' + RX + ' ' + b;
      h += '<path d="' + fd + '" stroke="#3b3236" stroke-width="12" fill="none" stroke-linecap="round"/><path d="' + fd + '" stroke="#C0504D" stroke-width="2" fill="none" stroke-dasharray="6 8"/>'; }
    if (false) LINKS.forEach(function (l) {
      const a = ys[l.ia], b = ys[l.ib], bulge = Math.max(4, RX - 12 - Math.min(26, (b - a) / 160));
      h += '<path class="arc" data-k="' + l.k + '" d="M' + (RX - 10) + ' ' + a + 'C' + (RX - 10 - bulge * 1.6) + ' ' + a + ' ' + (RX - 10 - bulge * 1.6) + ' ' + b + ' ' + (RX - 10) + ' ' + b + '" style="stroke-width:2"/>';
    });
    svg.innerHTML = h;
  }
  function frameMobile() {
    const mid = window.scrollY + window.innerHeight * 0.52;
    const cards = document.querySelectorAll('.vcard'); let best = 0, bd = 1e9;
    if (window.scrollY < 60) return 0;
    cards.forEach(function (c, i) { const d = Math.abs(c.offsetTop + 30 - mid); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  /* ---------- активная станция ---------- */
  function setActive(i) {
    if (i === lastActive) return; lastActive = i;
    document.querySelectorAll('.card,.vcard').forEach(function (c) { c.classList.toggle('act', +c.dataset.i === i); });
    document.querySelectorAll('.node').forEach(function (c) { c.classList.toggle('act', +c.dataset.i === i); });
    const ls = linksFor(i).map(function (l) { return l.k; });
    const groups = linksFor(i).map(function (l) { return l.group; }).filter(Boolean);
    document.querySelectorAll('.arc,.sarc').forEach(function (a) {
      const k = +a.dataset.k, l = LINKS[k];
      const hot = ls.indexOf(k) >= 0 || (l.group && groups.indexOf(l.group) >= 0);
      a.classList.toggle('hot', hot); a.classList.toggle('dim', ls.length > 0 && !hot);
    });
  }
  function applyLayers() {
    document.querySelectorAll('.card,.vcard,.node').forEach(function (c) { c.classList.toggle('layer-off', layerOff(S[+c.dataset.i])); });
    scrub.querySelectorAll('.sdot').forEach(function (d) { d.style.opacity = layerOff(S[+d.dataset.i]) ? .15 : 1; });
  }

  /* ---------- перетаскивание человечка и ручки ---------- */
  function dragger(el, getScale, axis) {
    let start = null;
    el.addEventListener('pointerdown', function (e) { start = { x: e.clientX, y: e.clientY, s: window.scrollY }; el.setPointerCapture(e.pointerId); document.body.classList.add('moved'); e.preventDefault(); });
    el.addEventListener('pointermove', function (e) { if (!start) return; const d = axis === 'y' ? e.clientY - start.y : e.clientX - start.x; window.scrollTo(0, start.s + d * getScale()); });
    el.addEventListener('pointerup', function () { start = null; });
    el.addEventListener('pointercancel', function () { start = null; });
  }
  dragger($('#char'), function () { return SK * 1.4; }, 'x');
  dragger(handle, function () { return mobile() ? (document.documentElement.scrollHeight - innerHeight) / (SX1 - SX0) : maxScroll() / (SX1 - SX0); }, 'x');
  scrub.addEventListener('click', function (e) { if (e.target.classList.contains('sdot')) return; const i = Math.round((e.clientX - SX0) / (SX1 - SX0) * (N - 1)); goTo(i); });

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
      const vc = $('#vchar'); if (vc) { const mv = Math.abs(window.scrollY - prevF) > 0.5; vc.classList.toggle('walking', mv); prevF = window.scrollY; }
    } else {
      fromScroll();
      fCur += (fTarget - fCur) * 0.14; if (Math.abs(fTarget - fCur) < 0.0005) fCur = fTarget;
      f = fCur; i = setHUD(f); frameDesktop(f);
      handle.style.left = sx(f) + 'px';
      const moving = Math.abs(f - prevF) > 0.0008; prevF = f;
      const ch = $('#char'); ch.classList.toggle('walking', moving); if (moving) ch.classList.toggle('back', fTarget < fCur - 0.001);
    }
    setActive(i);
    requestAnimationFrame(loop);
  }
  function build() { buildScrub(); if (mobile()) buildMobile(); else buildDesktop(); lastStage = null; lastEra && sceneEls[lastEra].classList.remove('on'); lastEra = null; }
  let rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 150); });
  build(); requestAnimationFrame(loop);

  $('#go').addEventListener('click', function () { $('#intro').classList.add('hide'); });
  window.addEventListener('wheel', function () { $('#intro').classList.add('hide'); }, { passive: true, once: true });
  if (/[?&]nointro/.test(location.search)) $('#intro').classList.add('hide');
  const m = location.search.match(/[?&]at=([\w]+)/);
  if (m) setTimeout(function () { const i = /^\d+$/.test(m[1]) ? +m[1] : idx[m[1]]; if (mobile()) { const el = document.querySelectorAll('.vcard')[i]; window.scrollTo(0, el.offsetTop - innerHeight * 0.42); } else window.scrollTo(0, i * maxScroll() / (N - 1)); }, 60);
  window.__LIFE_READY = true;
})();
