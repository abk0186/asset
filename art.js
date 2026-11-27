/* Иконки, человечек и сцены эпох. Всё рисуется кодом, без внешних картинок. */
(function () {
  const ICONS = {
    briefcase: '<path d="M9 3.5h6a2 2 0 0 1 2 2V7h3a1 1 0 0 1 1 1v10.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a1 1 0 0 1 1-1h3V5.5a2 2 0 0 1 2-2zM9 7h6V5.5H9V7zM3 12h18v1.6H3z"/>',
    home: '<path d="M12 3.2l9 7.6-1.3 1.5-1.2-1V20a1 1 0 0 1-1 1h-4v-5.5h-3V21H6.5a1 1 0 0 1-1-1v-8.7l-1.2 1L3 10.8z"/>',
    mountain: '<path d="M2.5 20l6.3-10.5 3.7 6 2.6-3.9L21.5 20z"/><circle cx="17.5" cy="6" r="2.4"/>',
    lamp: '<path d="M12 2.2a6.8 6.8 0 0 0-4 12.3V17h8v-2.5a6.8 6.8 0 0 0-4-12.3zM9 18.4h6v1.4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/>',
    moon: '<path d="M14.6 2.6a9.4 9.4 0 1 0 6.8 15.6A7.7 7.7 0 0 1 14.6 2.6z"/><path d="M18.3 6.4l.8 1.7 1.8.2-1.4 1.2.4 1.8-1.6-.9-1.6.9.4-1.8-1.4-1.2 1.8-.2z"/>',
    link: '<path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0z"/><path d="M8.2 20.6a4.8 4.8 0 0 1-3.4-8.2l2.3-2.3a1 1 0 0 1 1.4 1.4l-2.3 2.3a2.8 2.8 0 0 0 4 4l2.3-2.3a1 1 0 0 1 1.4 1.4l-2.3 2.3a4.8 4.8 0 0 1-3.4 1.4zm8.1-6.3a1 1 0 0 1-.7-1.7l2.3-2.3a2.8 2.8 0 0 0-4-4l-2.3 2.3a1 1 0 1 1-1.4-1.4l2.3-2.3a4.8 4.8 0 0 1 6.8 6.8L17 14a1 1 0 0 1-.7.3z"/>',
    star: '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z"/>'
  };
  function icon(name, size, color) {
    return '<svg class="ic" viewBox="0 0 24 24" width="' + (size || 16) + '" height="' + (size || 16) + '" fill="' + (color || 'currentColor') + '" aria-hidden="true">' + ICONS[name] + '</svg>';
  }

  /* Стадия человечка по году */
  function stageFor(st) {
    if (st.rider) return 'rider';
    const y = st.y;
    if (y < 1992) return 'baby';
    if (y < 2003) return 'kid';
    if (y < 2007.5) return 'student';
    if (y < 2019) return 'pro';
    return 'adult';
  }
  const STAGE = {
    baby:    { scale: 0.5,  top: '#9BD0F2', bottom: '#9BD0F2', hair: '#3A2A1E', extra: '' },
    kid:     { scale: 0.66, top: '#FFFFFF', bottom: '#2C3550', hair: '#2A1C12', extra: 'bag' },
    student: { scale: 0.86, top: '#2E9C9A', bottom: '#3D5A8A', hair: '#24170F', extra: 'bag' },
    pro:     { scale: 1,    top: '#22304F', bottom: '#22304F', hair: '#1F140D', extra: 'tie' },
    adult:   { scale: 1,    top: '#5B6B3C', bottom: '#2E3446', hair: '#1F140D', extra: '' },
    rider:   { scale: 1,    top: '#E2632B', bottom: '#30343F', hair: '#1F140D', extra: 'helmet' }
  };
  /* нога: бедро (поворот в тазобедренном) → голень (колено) → стопа (голеностоп); носок смотрит вперёд */
  function leg(side, x, c) {
    return '<g class="pos pos-leg-' + side + '"><g class="leg leg-' + side + '"><rect x="' + x + '" y="72" width="7" height="22" rx="3.5" fill="' + c + '"/>' +
      '<g class="shin"><rect x="' + x + '" y="89" width="7" height="20" rx="3.4" fill="' + c + '"/>' +
      '<g class="foot"><rect x="' + (x - 1) + '" y="106" width="11.5" height="6" rx="3" fill="#2B2B2B"/></g></g></g></g>';
  }
  /* рука: плечо → предплечье (локоть) → кисть */
  function arm(side, x, c, skin) {
    return '<g class="pos pos-arm-' + side + '"><g class="arm arm-' + side + '"><rect x="' + x + '" y="40" width="6.5" height="17" rx="3.2" fill="' + c + '"/>' +
      '<g class="fore"><rect x="' + x + '" y="53" width="6.5" height="16" rx="3.2" fill="' + c + '"/><circle cx="' + (x + 3.2) + '" cy="70" r="3.4" fill="' + skin + '"/></g></g></g>';
  }
  function figure(stage) {
    const s = STAGE[stage] || STAGE.adult;
    const skin = '#EDC29A';
    let extra = '';
    if (s.extra === 'bag') extra = '<rect x="15" y="44" width="11" height="22" rx="4" fill="#D9503F"/>';
    if (s.extra === 'tie') extra = '<path d="M30 42l-3 4 3 14 3-14z" fill="#C8343F"/><path d="M26 41l4 3 4-3" fill="none" stroke="#fff" stroke-width="2"/>';
    const head = s.extra === 'helmet'
      ? '<circle cx="30" cy="24" r="12" fill="#F2F2F2"/><path d="M18 24a12 12 0 0 1 24 0z" fill="#E2632B"/><rect x="21" y="22" width="18" height="7" rx="3.5" fill="#1C2030" opacity=".85"/>'
      : '<circle cx="30" cy="25" r="10.5" fill="' + skin + '"/><path d="M19.5 24c0-8 5-11.5 10.5-11.5S40.5 16 40.5 24c-2-4-6-5.5-10.5-5.5S21.5 20 19.5 24z" fill="' + s.hair + '"/><circle cx="26.2" cy="26.5" r="1.3" fill="#2a1d14"/><circle cx="33.8" cy="26.5" r="1.3" fill="#2a1d14"/><path d="M26.5 30.6q3.5 2.6 7 0" fill="none" stroke="#9a5a3c" stroke-width="1.4" stroke-linecap="round"/>';
    return '<svg class="fig fig-' + stage + '" viewBox="0 0 60 120" width="60" height="120" style="--k:' + s.scale + '">' +
      '<ellipse cx="30" cy="117" rx="16" ry="3" fill="rgba(0,0,0,.18)"/>' +
      '<g class="fig-body">' +
      leg('l', 23, s.bottom) + arm('l', 15, s.top, skin) + leg('r', 30, s.bottom) +
      extra.replace(/^<rect x="15"[^>]*>/, function (m) { return m; }) +
      '<rect x="20" y="38" width="20" height="38" rx="8" fill="' + s.top + '"/>' +
      (s.extra === 'tie' ? extra : '') +
      arm('r', 38.5, s.top, skin) +
      '<rect x="27" y="33" width="6" height="7" fill="' + skin + '"/>' + head +
      '</g></svg>';
  }

  /* Сцены эпох: небо + силуэты. viewBox 1600x600, низ привязан к земле. */
  function clouds(c) {
    return '<g class="clouds" fill="' + c + '">' +
      '<g class="cl cl1"><ellipse cx="220" cy="110" rx="90" ry="26"/><ellipse cx="270" cy="92" rx="55" ry="30"/></g>' +
      '<g class="cl cl2"><ellipse cx="880" cy="70" rx="110" ry="24"/><ellipse cx="930" cy="54" rx="60" ry="28"/></g>' +
      '<g class="cl cl3"><ellipse cx="1350" cy="130" rx="80" ry="22"/><ellipse cx="1390" cy="114" rx="46" ry="24"/></g></g>';
  }
  function houses(x0, n, gap, base, col, roof) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + i * gap, w = 70 + (i % 3) * 14, h = 46 + (i % 2) * 10;
      s += '<rect x="' + x + '" y="' + (base - h) + '" width="' + w + '" height="' + h + '" fill="' + col + '"/>' +
        '<path d="M' + (x - 8) + ' ' + (base - h) + 'L' + (x + w / 2) + ' ' + (base - h - 30) + 'L' + (x + w + 8) + ' ' + (base - h) + 'z" fill="' + roof + '"/>' +
        '<rect x="' + (x + 14) + '" y="' + (base - h + 14) + '" width="14" height="14" fill="#FFE7A8" opacity=".8"/>';
    }
    return s;
  }
  function poplars(xs, base, col) {
    return xs.map(function (x, i) { const h = 120 + (i % 3) * 30; return '<rect x="' + (x - 3) + '" y="' + (base - 30) + '" width="6" height="30" fill="#6B4E32"/><ellipse cx="' + x + '" cy="' + (base - 30 - h / 2) + '" rx="16" ry="' + (h / 2) + '" fill="' + col + '"/>'; }).join('');
  }
  function towers(spec, base, col) {
    return spec.map(function (t) { return '<rect x="' + t[0] + '" y="' + (base - t[2]) + '" width="' + t[1] + '" height="' + t[2] + '" rx="3" fill="' + col + '"/>'; }).join('');
  }
  function bayterek(x, base, col) {
    return '<g fill="' + col + '"><rect x="' + (x - 6) + '" y="' + (base - 250) + '" width="12" height="250"/>' +
      '<path d="M' + (x - 6) + ' ' + (base - 250) + 'C' + (x - 40) + ' ' + (base - 280) + ' ' + (x - 30) + ' ' + (base - 320) + ' ' + (x - 4) + ' ' + (base - 330) + 'L' + (x + 4) + ' ' + (base - 330) + 'C' + (x + 30) + ' ' + (base - 320) + ' ' + (x + 40) + ' ' + (base - 280) + ' ' + (x + 6) + ' ' + (base - 250) + 'z"/></g>' +
      '<circle cx="' + x + '" cy="' + (base - 292) + '" r="26" fill="#F4C64E"/>';
  }
  function palm(x, base, h) {
    return '<path d="M' + x + ' ' + base + 'q-10 -' + (h / 2) + ' 6 -' + h + '" stroke="#5C3B2A" stroke-width="9" fill="none"/>' +
      '<g fill="#2F6B43" transform="translate(' + (x + 6) + ',' + (base - h) + ')"><path d="M0 0q-40 -10 -70 18q35 -12 70 -18z"/><path d="M0 0q40 -12 72 14q-36 -8 -72 -14z"/><path d="M0 0q-10 -36 -46 -48q26 22 46 48z"/><path d="M0 0q14 -38 50 -44q-30 20 -50 44z"/></g>';
  }
  const SCENES = {
    village: { sky: ['#FFD9A8', '#FCEBD3'], svg: function () {
      return clouds('rgba(255,255,255,.75)') +
        '<path d="M0 360L180 250L330 330L520 200L700 320L880 230L1080 330L1260 220L1440 310L1600 260V600H0z" fill="#B7B4C9" opacity=".8"/>' +
        '<path d="M0 430Q300 380 600 420T1200 410T1600 420V600H0z" fill="#B9C98A"/>' +
        poplars([120, 160, 1180, 1220, 1260, 1480], 470, '#6E8F4E') + houses(330, 5, 150, 480, '#F3E3C8', '#B8553F') +
        '<path d="M0 480Q400 455 800 478T1600 470V600H0z" fill="#9DB46F"/>';
    } },
    almaty: { sky: ['#9FCBF0', '#E4F1FC'], svg: function () {
      return clouds('rgba(255,255,255,.85)') +
        '<path d="M0 330L160 170L300 290L470 120L640 280L820 140L1000 290L1180 150L1360 280L1500 190L1600 250V600H0z" fill="#7C8FB0"/>' +
        '<path d="M160 170L200 215L170 210L130 205zM470 120L515 170L470 160L430 165zM820 140L865 190L820 180L780 186zM1180 150L1222 196L1180 188L1140 194z" fill="#fff"/>' +
        towers([[120, 60, 140], [200, 40, 200], [260, 70, 120], [370, 50, 170], [560, 46, 150], [640, 80, 110], [900, 50, 190], [980, 60, 130], [1120, 44, 160], [1200, 70, 120], [1380, 56, 180], [1460, 70, 110]], 470, '#5E6E8C') +
        '<path d="M0 470H1600V600H0z" fill="#8FA06C"/>';
    } },
    la: { sky: ['#FF9E7A', '#FFE0B3'], svg: function () {
      return '<circle cx="1200" cy="250" r="120" fill="#FFD36E" opacity=".95"/>' + clouds('rgba(255,245,235,.6)') +
        '<path d="M0 380Q200 320 420 360T860 340T1300 360T1600 340V600H0z" fill="#C98D6B"/>' +
        '<path d="M0 420H1600V470H0z" fill="#4F8DB5" opacity=".85"/>' +
        palm(220, 480, 210) + palm(300, 480, 170) + palm(1030, 480, 230) + palm(1450, 480, 190) +
        '<path d="M0 470Q400 450 800 470T1600 465V600H0z" fill="#E7C48F"/>';
    } },
    astana: { sky: ['#8EC6EE', '#EAF5FD'], svg: function () {
      return clouds('rgba(255,255,255,.9)') +
        towers([[140, 54, 160], [210, 40, 230], [270, 64, 130], [930, 60, 210], [1010, 44, 260], [1070, 70, 150], [1300, 54, 190], [1380, 66, 140]], 470, '#8094B3') +
        '<path d="M560 470L640 330Q680 300 720 330L800 470z" fill="#A7B6CC"/>' + bayterek(1180, 470, '#F1F3F7') +
        '<path d="M0 470H1600V600H0z" fill="#C7C98F"/>';
    } },
    manchester: { sky: ['#8E9CB0', '#D7DEE7'], svg: function () {
      let rain = '';
      for (let i = 0; i < 46; i++) rain += '<path d="M' + (30 + i * 35) + ' ' + (40 + (i * 53) % 200) + 'l-8 26" stroke="rgba(255,255,255,.45)" stroke-width="2"/>';
      return clouds('rgba(120,130,150,.75)') + '<g class="rain">' + rain + '</g>' +
        '<rect x="1240" y="170" width="34" height="300" fill="#6B3A2E"/>' +
        '<path d="M0 470V350H1600V470z" fill="#8C4A3A"/>' +
        (function () { let w = ''; for (let i = 0; i < 26; i++) w += '<rect x="' + (20 + i * 62) + '" y="372" width="20" height="26" fill="#F3D9A0" opacity=".55"/><rect x="' + (20 + i * 62) + '" y="418" width="20" height="26" fill="#F3D9A0" opacity=".4"/>'; return w; })() +
        '<path d="M0 350l40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30 40 -30 40 30z" fill="#6E3A2F"/>' +
        '<path d="M0 470H1600V600H0z" fill="#6F8A62"/>';
    } },
    karaganda: { sky: ['#D9B98E', '#F1E4CF'], svg: function () {
      return clouds('rgba(255,250,240,.6)') +
        '<path d="M80 470L300 250L520 470zM600 470L760 320L920 470zM1240 470L1420 280L1600 470z" fill="#5A4F48"/>' +
        '<g stroke="#3E3632" stroke-width="7" fill="none"><path d="M1010 470L1060 220L1110 470M1030 360H1090M1020 420H1100M1060 220L1140 300"/></g>' +
        '<circle cx="1060" cy="220" r="26" fill="none" stroke="#3E3632" stroke-width="7"/>' +
        '<path d="M0 470H1600V600H0z" fill="#B49A6E"/>';
    } },
    steppe: { sky: ['#7FB8E8', '#F6EBC9'], svg: function () {
      return clouds('rgba(255,255,255,.9)') +
        '<path d="M0 380L240 330L420 370L700 300L980 360L1250 310L1600 360V600H0z" fill="#A9B7C9" opacity=".7"/>' +
        '<path d="M0 450Q260 400 560 440T1120 420T1600 440V600H0z" fill="#D9B860"/>' +
        '<path d="M0 480Q400 460 800 485T1600 475V600H0z" fill="#C9A54C"/>' +
        '<path d="M300 520Q700 470 1000 500T1600 470" stroke="#9E7C3A" stroke-width="6" fill="none" stroke-dasharray="14 12"/>';
    } },
    now: { sky: ['#F7B27A', '#7D6BC4'], svg: function () {
      return '<circle cx="800" cy="440" r="150" fill="#FFD27A" opacity=".9"/>' + clouds('rgba(255,235,220,.55)') +
        towers([[160, 54, 170], [230, 40, 230], [290, 64, 140], [1250, 64, 150], [1330, 44, 240], [1420, 54, 190]], 470, '#4A3F7A') +
        bayterek(1080, 470, '#3D3470') +
        '<path d="M0 470H1600V600H0z" fill="#5A4E8E"/><path d="M700 600L790 470H810L900 600z" fill="#F7C98B" opacity=".7"/>';
    } }
  };
  function sceneHTML(era) {
    const sc = SCENES[era];
    return '<div class="scene" data-era="' + era + '" style="background:linear-gradient(180deg,' + sc.sky[1] + ' 0%,' + sc.sky[0] + ' 100%)">' +
      '<svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice">' + sc.svg() + '</svg></div>';
  }
  window.ART = { icon: icon, figure: figure, stageFor: stageFor, sceneHTML: sceneHTML, SCENES: SCENES };
})();
