/* =====================================================================
 * app.js — UI for the Malayalam calendar
 * ===================================================================== */
(function () {
  'use strict';

  var P = window.Panchang, F = window.Festivals;
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    y: new Date().getFullYear(),
    m: new Date().getMonth() + 1,
    sel: null,                 // {y,m,d}
    lang: localStorage.getItem('mlcal.lang') || 'ml',
    placeId: localStorage.getItem('mlcal.place') || 'ekm',
    days: [], ann: [], offset: 0
  };

  // Run work off the critical path.
  function idle(fn) {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 2000 });
    else setTimeout(fn, 50);
  }

  function place() {
    return P.PLACES.filter(function (p) { return p.id === state.placeId; })[0] || P.PLACES[6];
  }
  function isML() { return state.lang === 'ml'; }
  function nm(pair) { return isML() ? pair[0] : pair[1]; }

  var T = {
    tabCal:  ['കലണ്ടർ', 'Calendar'],
    tabToday:['ഇന്ന്', 'Today'],
    tabStar: ['ജന്മനക്ഷത്രം', 'Birth Star'],
    tabAbout:['വിവരം', 'About'],
    nakshatra:['നക്ഷത്രം', 'Nakshatra'],
    tithi:['തിഥി', 'Tithi'],
    paksha:['പക്ഷം', 'Paksha'],
    yoga:['യോഗം', 'Yoga'],
    karana:['കരണം', 'Karana'],
    sunrise:['സൂര്യോദയം', 'Sunrise'],
    sunset:['സൂര്യാസ്തമയം', 'Sunset'],
    rahu:['രാഹുകാലം', 'Rahu Kalam'],
    gulika:['ഗുളികകാലം', 'Gulika Kalam'],
    yama:['യമകണ്ടകം', 'Yamaganda'],
    abhijit:['അഭിജിത്ത് മുഹൂർത്തം', 'Abhijit Muhurtham'],
    chandra:['ചന്ദ്രരാശി', 'Moon Rasi'],
    surya:['സൂര്യരാശി', 'Sun Rasi'],
    lunarmonth:['ചാന്ദ്രമാസം', 'Lunar Month'],
    till:['വരെ', 'till'],
    shukla:['ശുക്ലപക്ഷം', 'Shukla Paksha'],
    krishna:['കൃഷ്ണപക്ഷം', 'Krishna Paksha'],
    festivals:['വിശേഷങ്ങൾ', 'Special days'],
    panchangam:['പഞ്ചാംഗം', 'Panchangam'],
    inauspicious:['അശുഭ സമയം', 'Inauspicious periods'],
    legendMajor:['ആഘോഷം', 'Festival'],
    legendVrata:['വ്രതം', 'Vratam'],
    legendTemple:['ആചാരം', 'Observance'],
    bsTitle:['ജന്മനക്ഷത്രം കണ്ടെത്തുക', 'Birth Star Finder'],
    bsSub:['ജനനത്തീയതി നൽകി നക്ഷത്രവും മലയാള പിറന്നാളും അറിയുക',
           'Enter a birth date to get the janma nakshatra and Malayalam birthdays'],
    lbDate:['ജനനത്തീയതി', 'Date of birth'],
    lbTime:['ജനന സമയം (നിർബന്ധമല്ല)', 'Time of birth (optional)'],
    lbPlace:['ജനന സ്ഥലം', 'Place of birth'],
    bGo:['നക്ഷത്രം കണ്ടെത്തുക', 'Find my star'],
    janma:['ജന്മനക്ഷത്രം', 'Janma Nakshatra'],
    pada:['പാദം', 'Pada'],
    birthday:['വരുന്ന നക്ഷത്ര പിറന്നാളുകൾ', 'Upcoming star birthdays'],
    born:['ജനിച്ച ദിവസം', 'Born on'],
    install:['ഈ ആപ്പ് ഫോണിൽ ഇൻസ്റ്റാൾ ചെയ്യുക', 'Install this app on your phone'],
    tabMoon:['ചന്ദ്രൻ', 'Moon'],
    moonPhase:['ചന്ദ്രദശ', 'Moon phase'],
    illum:['പ്രകാശം', 'Illuminated'],
    moonAge:['ചന്ദ്രവയസ്സ്', 'Moon age'],
    moonrise:['ചന്ദ്രോദയം', 'Moonrise'],
    moonset:['ചന്ദ്രാസ്തമയം', 'Moonset'],
    days:['ദിവസം', 'days'],
    lunation:['ഈ ചാന്ദ്രമാസം', 'This lunation'],
    newMoon:['കറുത്തവാവ്', 'New Moon'],
    firstQ:['വളർപിറ അഷ്ടമി', 'First Quarter'],
    fullMoon:['വെളുത്തവാവ്', 'Full Moon'],
    lastQ:['തേയ്പിറ അഷ്ടമി', 'Last Quarter'],
    nextNew:['അടുത്ത കറുത്തവാവ്', 'Next New Moon'],
    upcomingVavu:['വരുന്ന വാവുകൾ', 'Upcoming Pournami & Amavasi'],
    eclipses:['വരുന്ന ഗ്രഹണങ്ങൾ', 'Upcoming eclipses'],
    today2:['ഇന്ന്', 'today'],
    inDays:['ദിവസത്തിനുള്ളിൽ', 'in'],
    daysAgo:['ദിവസം മുൻപ്', 'days ago'],
    blTitle:['സൂക്ഷിച്ച പിറന്നാളുകൾ', 'Saved birthdays'],
    blSub:['ഓർമപ്പെടുത്തലുകൾ ഈ ഫോണിൽ മാത്രം സൂക്ഷിക്കുന്നു', 'Reminders are stored only on this phone'],
    notifLbl:['പിറന്നാൾ അറിയിപ്പുകൾ', 'Birthday notifications'],
    lbName:['പേര് (ഓർമപ്പെടുത്തലിനായി)', 'Name (to save a reminder)'],
    lbMode:['ഏത് പിറന്നാളിന്?', 'Remind me on'],
    lbLead:['എപ്പോൾ', 'Remind'],
    lbHour:['സമയം', 'At'],
    bSave:['പിറന്നാൾ സൂക്ഷിക്കുക', 'Save birthday & remind me'],
    noPeople:['ഇതുവരെ പിറന്നാളുകൾ ഒന്നും ചേർത്തിട്ടില്ല', 'No birthdays saved yet'],
    saved:['സൂക്ഷിച്ചു', 'Saved'],
    starBday:['നക്ഷത്ര പിറന്നാൾ', 'Star birthday'],
    gregBday:['തീയതി പിറന്നാൾ', 'Date birthday'],
    needName:['പേരും ജനനത്തീയതിയും നൽകുക', 'Enter a name and a date of birth'],
    turning:['വയസ്സ്', 'turns']
  };
  function t(k) { return nm(T[k]); }

  /* ---------------- month computation ---------------- */

  var PAD = 14;   // days of padding either side (needed for Onam / lunar rules)

  function buildMonth() {
    var pl = place();
    var first = new Date(Date.UTC(state.y, state.m - 1, 1));
    var dim = new Date(Date.UTC(state.y, state.m, 0)).getUTCDate();
    var days = [];
    for (var off = -PAD; off < dim + PAD; off++) {
      var dt = new Date(Date.UTC(state.y, state.m - 1, 1 + off));
      days.push(P.computeDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), pl));
    }
    state.days = days;
    state.ann = F.annotate(days);
    state.offset = PAD;                 // index of the 1st of the month
    state.dim = dim;
    state.firstDow = first.getUTCDay();
    addBirthdaysToMonth();
  }

  // Fold saved birthdays into this month's annotations so they show in the grid.
  function addBirthdaysToMonth() {
    var people = window.Birthdays ? window.Birthdays.load() : [];
    if (!people.length) return;
    var byKey = {};
    state.days.forEach(function (d, i) { byKey[d.greg.y + '-' + d.greg.m + '-' + d.greg.d] = i; });

    var first = state.days[0].greg, last = state.days[state.days.length - 1].greg;
    var from = new Date(first.y, first.m - 1, first.d);
    var to = new Date(last.y, last.m - 1, last.d);

    people.forEach(function (p) {
      var occ = window.Birthdays.nextOccurrences(p, from, 4, to);
      occ.forEach(function (o) {
        if (o.date > to) return;
        var k = o.date.getFullYear() + '-' + (o.date.getMonth() + 1) + '-' + o.date.getDate();
        var i = byKey[k];
        if (i === undefined) return;
        var label = o.type === 'star'
          ? [p.name + ' — ' + P.NAKSHATRA[p.nakshatra][0], p.name + ' — ' + P.NAKSHATRA[p.nakshatra][1]]
          : [p.name + ' — പിറന്നാൾ', p.name + ' — birthday'];
        state.ann[i] = state.ann[i].concat([[label[0], label[1], 'birthday']]);
      });
    });
  }

  function dayAt(dayOfMonth) { return state.days[state.offset + dayOfMonth - 1]; }
  function annAt(dayOfMonth) { return state.ann[state.offset + dayOfMonth - 1]; }
  function indexOfDate(y, m, d) {
    for (var i = 0; i < state.days.length; i++) {
      var g = state.days[i].greg;
      if (g.y === y && g.m === m && g.d === d) return i;
    }
    return -1;
  }

  /* ---------------- rendering ---------------- */

  var MONTH_ML = P.GREG_MONTH_ML, MONTH_EN = P.GREG_MONTH;

  function renderHeader() {
    $('gregTitle').textContent = (isML() ? MONTH_ML : MONTH_EN)[state.m - 1] + ' ' + state.y;

    // Malayalam months spanned by this Gregorian month
    var a = dayAt(1), b = dayAt(state.dim);
    var names = [], kollams = [];
    [a, b].forEach(function (d) {
      var n = nm(d.malayalam.masam);
      if (names.indexOf(n) < 0) names.push(n);
      if (kollams.indexOf(d.malayalam.kollam) < 0) kollams.push(d.malayalam.kollam);
    });
    $('malTitle').textContent = names.join(' – ');
    $('kollamTitle').textContent = (isML() ? 'കൊല്ലവർഷം ' : 'ME ') + kollams.join(' / ');

    $('lg1').textContent = t('legendMajor');
    $('lg2').textContent = t('legendVrata');
    $('lg3').textContent = t('legendTemple');
    document.querySelectorAll('nav span[data-t]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-t'));
    });
  }

  function renderDow() {
    var el = $('dow'); el.innerHTML = '';
    for (var i = 0; i < 7; i++) {
      var d = document.createElement('div');
      d.className = isML() ? 'ml' : '';
      d.textContent = isML() ? P.WEEKDAY[i][0] : P.WEEKDAY[i][2].slice(0, 3);
      el.appendChild(d);
    }
  }

  function catOf(list) {
    var c = {};
    list.forEach(function (x) { c[x[2]] = 1; });
    return c;
  }

  /* ---------------- moon glyph ----------------
   * A circle plus one elliptical terminator, which is exactly how the
   * lit limb of the Moon projects. `k` is the illuminated fraction.
   */
  function moonSVG(size, illum, waxing, muted) {
    var r = size / 2;
    var lit = '#f0d78a', dark = muted ? 'rgba(120,105,80,.30)' : 'rgba(60,50,35,.55)';
    // Half-width of the terminator ellipse: 0 at quarter, r at new/full.
    var x = r * Math.abs(1 - 2 * illum);
    var s = '<svg width="' + size + '" height="' + size +
            '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">';
    s += '<circle cx="' + r + '" cy="' + r + '" r="' + (r - 0.5) + '" fill="' + dark +
         '" stroke="rgba(0,0,0,.18)" stroke-width="0.5"/>';
    if (illum > 0.01) {
      // Which side is lit: waxing → right limb, waning → left limb.
      var sweepOuter = waxing ? 1 : 0;
      var sweepInner = (illum > 0.5) ? sweepOuter : 1 - sweepOuter;
      var R = r - 0.5;
      s += '<path d="M ' + r + ' ' + (r - R) +
           ' A ' + R + ' ' + R + ' 0 0 ' + sweepOuter + ' ' + r + ' ' + (r + R) +
           ' A ' + x + ' ' + R + ' 0 0 ' + sweepInner + ' ' + r + ' ' + (r - R) +
           ' Z" fill="' + lit + '"/>';
    }
    s += '</svg>';
    return s;
  }

  function renderGrid() {
    var g = $('grid'); g.innerHTML = '';
    var lead = state.firstDow;
    var todayD = new Date();
    var isThisMonth = todayD.getFullYear() === state.y && todayD.getMonth() + 1 === state.m;

    // leading padding cells from the previous month
    for (var i = 0; i < lead; i++) {
      var idx = state.offset - lead + i;
      g.appendChild(cellFor(state.days[idx], state.ann[idx], true));
    }
    for (var dd = 1; dd <= state.dim; dd++) {
      var c = cellFor(dayAt(dd), annAt(dd), false);
      if (isThisMonth && dd === todayD.getDate()) c.classList.add('today');
      if (state.sel && state.sel.y === state.y && state.sel.m === state.m && state.sel.d === dd) c.classList.add('sel');
      g.appendChild(c);
    }
    var trail = (7 - ((lead + state.dim) % 7)) % 7;
    for (var k = 0; k < trail; k++) {
      var j = state.offset + state.dim + k;
      g.appendChild(cellFor(state.days[j], state.ann[j], true));
    }
  }

  function cellFor(d, list, pad) {
    var el = document.createElement('div');
    el.className = 'cell' + (pad ? ' pad' : '');
    if (d.greg.dow === 0) el.classList.add('sun');
    var cats = catOf(list);
    if (cats.holiday) el.classList.add('hol');

    var top = document.createElement('div'); top.className = 'crow';
    var g = document.createElement('span'); g.className = 'g'; g.textContent = d.greg.d;
    var m = document.createElement('span'); m.className = 'm'; m.textContent = d.malayalam.date;
    top.appendChild(g); top.appendChild(m);
    el.appendChild(top);

    var dots = document.createElement('div'); dots.className = 'dots';
    ['birthday', 'major', 'vrata', 'temple'].forEach(function (c) {
      if (cats[c]) { var s = document.createElement('i'); s.className = 'dot ' + c; dots.appendChild(s); }
    });
    el.appendChild(dots);

    var n = document.createElement('div'); n.className = 'nak' + (isML() ? ' ml' : '');
    n.textContent = nm(d.nakshatra.name);
    el.appendChild(n);

    var big = list.filter(function (x) { return x[2] === 'major' || x[2] === 'holiday' || x[2] === 'birthday'; });
    if (big.length) {
      var f = document.createElement('div'); f.className = 'fes' + (isML() ? ' ml' : '');
      f.textContent = big.map(function (x) { return isML() ? x[0] : x[1]; }).join(' · ');
      el.appendChild(f);
    }

    // Moon phase glyph, bottom-right of the cell
    var mg = document.createElement('span');
    mg.className = 'moonglyph';
    mg.innerHTML = moonSVG(11, d.moon.illumination, d.moon.waxing, pad);
    el.appendChild(mg);

    if (!pad) el.onclick = function () { select(d.greg.y, d.greg.m, d.greg.d); };
    else el.onclick = function () { state.y = d.greg.y; state.m = d.greg.m; refresh(); select(d.greg.y, d.greg.m, d.greg.d); };
    return el;
  }

  function select(y, m, dd) {
    state.sel = { y: y, m: m, d: dd };
    renderGrid();
    var i = indexOfDate(y, m, dd);
    $('dayPanel').innerHTML = i < 0 ? '' : dayCard(state.days[i], state.ann[i], false);
    $('dayPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------------- day detail card ---------------- */

  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  function fmt(jd, ref) { return P.fmtTimeOfDay(jd, place().tz, ref); }
  function span(pair, ref) {
    if (!pair) return '—';
    return P.fmtTimeFromJD(pair[0], place().tz) + ' – ' + P.fmtTimeFromJD(pair[1], place().tz);
  }

  function dayCard(d, list, hero) {
    var mid = d.jdMidnight;
    var mlc = isML() ? ' ml' : '';
    var wd = isML() ? P.WEEKDAY[d.greg.dow][0] : P.WEEKDAY[d.greg.dow][2];
    var gdate = d.greg.d + ' ' + (isML() ? MONTH_ML : MONTH_EN)[d.greg.m - 1] + ' ' + d.greg.y;

    var h = '';
    if (hero) {
      h += '<div class="card hero">' +
        '<div class="big' + mlc + '">' + esc(nm(d.malayalam.masam)) + ' ' + d.malayalam.date + '</div>' +
        '<div class="mm' + mlc + '">' + esc(nm(d.nakshatra.name)) + '</div>' +
        '<div class="nk' + mlc + '">' + esc(nm(d.tithi.name)) + ' · ' + esc(wd) + '</div>' +
        '<div class="gd">' + esc(gdate) + ' · ' + esc(isML() ? 'കൊല്ലവർഷം ' : 'ME ') + d.malayalam.kollam + '</div>' +
        '</div>';
    }

    h += '<div class="card">';
    if (!hero) {
      h += '<h2 class="h' + mlc + '">' + esc(nm(d.malayalam.masam)) + ' ' + d.malayalam.date +
           ' · ' + esc(nm(d.nakshatra.name)) + '</h2>' +
           '<div class="sub">' + esc(gdate) + ' · ' + esc(wd) +
           ' · ' + esc(isML() ? 'കൊല്ലവർഷം ' : 'ME ') + d.malayalam.kollam + '</div>';
    } else {
      h += '<h2>' + esc(t('panchangam')) + '</h2><div class="sub">' + esc(isML() ? place().ml : place().name) + '</div>';
    }

    if (list.length) {
      h += '<div class="chips">' + list.map(function (x) {
        return '<span class="chip ' + x[2] + mlc + '">' + esc(isML() ? x[0] : x[1]) + '</span>';
      }).join('') + '</div><div class="hr"></div>';
    }

    h += '<dl class="kv">' +
      row(t('nakshatra'), nm(d.nakshatra.name) + ' <small>' + t('till') + ' ' + fmt(d.nakshatra.end, mid) + '</small>') +
      row(t('tithi'), nm(d.tithi.name) + ' <small>' + t('till') + ' ' + fmt(d.tithi.end, mid) + '</small>') +
      row(t('paksha'), d.tithi.paksha === 'shukla' ? t('shukla') : t('krishna')) +
      row(t('yoga'), nm(d.yoga.name) + ' <small>' + t('till') + ' ' + fmt(d.yoga.end, mid) + '</small>') +
      row(t('karana'), nm(d.karana.name) + ' <small>' + t('till') + ' ' + fmt(d.karana.end, mid) + '</small>') +
      row(t('chandra'), nm(P.RASI[d.rasi.moon])) +
      row(t('surya'), nm(P.RASI[d.rasi.sun])) +
      row(t('lunarmonth'), nm(d.lunarMonth.name) + (d.lunarMonth.adhika ? ' (Adhika)' : '')) +
      '</dl>';

    var rs = P.moonRiseSet(d.jdMidnight, place());
    h += '<div class="hr"></div><dl class="kv">' +
      row(t('sunrise'), P.fmtTimeFromJD(d.sunrise, place().tz)) +
      row(t('sunset'), P.fmtTimeFromJD(d.sunset, place().tz)) +
      row(t('moonrise'), rs.rise === null ? '—' : P.fmtTimeFromJD(rs.rise, place().tz)) +
      row(t('moonset'), rs.set === null ? '—' : P.fmtTimeFromJD(rs.set, place().tz)) +
      '</dl>';

    h += '<div class="hr"></div><div class="moonbig">' +
      moonSVG(46, d.moon.illumination, d.moon.waxing, false) +
      '<div class="txt"><div style="font-weight:700;font-size:13.5px"' + (isML() ? ' class="ml"' : '') + '>' +
      esc(nm(d.moon.name)) + '</div>' +
      '<div class="sub" style="margin:0">' + esc(t('illum')) + ' ' +
      (d.moon.illumination * 100).toFixed(0) + '% · ' + esc(t('moonAge')) + ' ' +
      d.moon.age.toFixed(1) + ' ' + esc(t('days')) + '</div>' +
      '<div class="moonbar"><i style="width:' + (d.moon.illumination * 100).toFixed(1) + '%"></i></div>' +
      '</div></div>';

    if (d.kalam && d.kalam.rahu) {
      h += '<div class="hr"></div><div class="sub" style="margin:0 0 6px">' + esc(t('inauspicious')) + '</div><dl class="kv">' +
        row(t('rahu'), span(d.kalam.rahu)) +
        row(t('gulika'), span(d.kalam.gulika)) +
        row(t('yama'), span(d.kalam.yamaganda)) +
        row(t('abhijit'), span(d.kalam.abhijit)) +
        '</dl>';
    }
    h += '</div>';
    return h;
  }

  function row(k, v) {
    return '<dt class="ml">' + esc(k) + '</dt><dd class="ml">' + v + '</dd>';
  }

  /* ---------------- today view ---------------- */

  function renderToday() {
    var n = new Date();
    var d = P.computeDay(n.getFullYear(), n.getMonth() + 1, n.getDate(), place());
    // annotate a small window so Onam / lunar rules resolve
    var win = [], center = 0;
    for (var off = -20; off <= 20; off++) {
      var dt = new Date(n.getFullYear(), n.getMonth(), n.getDate() + off);
      win.push(P.computeDay(dt.getFullYear(), dt.getMonth() + 1, dt.getDate(), place()));
      if (off === 0) center = win.length - 1;
    }
    var ann = F.annotate(win);
    $('todayPanel').innerHTML = dayCard(win[center], ann[center], true);
  }

  /* ---------------- moon view ---------------- */

  function relDays(jd) {
    var nowJD = P.jdFromDateUTC(new Date());
    var diff = jd - nowJD;
    var d = Math.round(Math.abs(diff));
    if (d === 0) return isML() ? 'ഇന്ന്' : 'today';
    if (diff > 0) return isML() ? (d + ' ദിവസത്തിൽ') : ('in ' + d + (d === 1 ? ' day' : ' days'));
    return isML() ? (d + ' ദിവസം മുൻപ്') : (d + (d === 1 ? ' day' : ' days') + ' ago');
  }

  function dateLabel(jd) {
    var tz = place().tz;
    var dt = P.jdToDateUTC(jd + tz / 24);
    return dt.getUTCDate() + ' ' + (isML() ? MONTH_ML : MONTH_EN)[dt.getUTCMonth()] +
           ' ' + dt.getUTCFullYear() + ', ' + P.fmtTimeFromJD(jd, tz);
  }

  function renderMoon() {
    var tz = place().tz;
    var now = new Date();
    var nowJD = P.jdFromDateUTC(now);
    var d = P.computeDay(now.getFullYear(), now.getMonth() + 1, now.getDate(), place());
    var lun = P.lunation(nowJD);
    var mlc = isML() ? ' ml' : '';

    var h = '<div class="card hero">' +
      '<div style="display:flex;justify-content:center;margin-bottom:6px">' +
      moonSVG(76, d.moon.illumination, d.moon.waxing, false) +
      '</div>' +
      '<div class="mm' + mlc + '">' + esc(nm(d.moon.name)) + '</div>' +
      '<div class="nk">' + esc(t('illum')) + ' ' + (d.moon.illumination * 100).toFixed(0) +
      '% · ' + esc(t('moonAge')) + ' ' + d.moon.age.toFixed(1) + ' ' + esc(t('days')) + '</div>' +
      '<div class="gd' + mlc + '">' + esc(nm(d.tithi.name)) + ' · ' +
      esc(d.tithi.paksha === 'shukla' ? t('shukla') : t('krishna')) + '</div>' +
      '</div>';

    // The four quarters of the current lunation
    h += '<div class="card"><h2' + (mlc ? ' class="h ml"' : '') + '>' + esc(t('lunation')) + '</h2>' +
         '<div class="sub">' + esc(isML() ? place().ml : place().name) + ' · ' +
         lun.length.toFixed(2) + ' ' + esc(t('days')) + '</div><div class="phaserow">';
    [[t('newMoon'), lun.newMoon, 0], [t('firstQ'), lun.firstQuarter, 0.5],
     [t('fullMoon'), lun.full, 1], [t('lastQ'), lun.lastQuarter, 0.5],
     [t('nextNew'), lun.nextNewMoon, 0]].forEach(function (q, i) {
      if (q[1] === null) return;
      var isNext = q[1] > nowJD && (i === 0 || true);
      var wax = (i < 2) ? true : (i === 2 ? true : false);
      h += moonSVG(20, q[2], wax, false) +
           '<span class="pn' + mlc + '">' + esc(q[0]) + '</span>' +
           '<span class="pd">' + esc(dateLabel(q[1])) + '<br>' + esc(relDays(q[1])) + '</span>';
    });
    h += '</div></div>';

    // Upcoming vavu days (Pournami / Amavasi) — what people actually look up
    h += '<div class="card"><h2' + (mlc ? ' class="h ml"' : '') + '>' + esc(t('upcomingVavu')) + '</h2><dl class="kv">';
    var scan = nowJD, added = 0;
    while (added < 6) {
      var l = P.lunation(scan);
      [[l.full, t('fullMoon')], [l.nextNewMoon, t('newMoon')]].forEach(function (x) {
        if (added >= 6 || x[0] === null || x[0] < nowJD) return;
        var c = dayFromJD(x[0]);
        h += '<dt class="ml">' + esc(x[1]) + '</dt><dd class="ml">' +
             esc(dateLabel(x[0])) + ' <small>' + esc(nm(c.malayalam.masam)) + ' ' + c.malayalam.date + '</small></dd>';
        added++;
      });
      scan = l.nextNewMoon + 1;
    }
    h += '</dl></div>';

    // Eclipses in the next two years
    var ecl = P.eclipsesBetween(nowJD, nowJD + 730);
    h += '<div class="card"><h2' + (mlc ? ' class="h ml"' : '') + '>' + esc(t('eclipses')) + '</h2>';
    if (!ecl.length) h += '<div class="empty">—</div>';
    ecl.slice(0, 8).forEach(function (e) {
      h += '<div class="ecl"><b' + (mlc ? ' class="ml"' : '') + '>' + esc(nm(e.type)) + '</b>' +
           '<div>' + esc(dateLabel(e.jd)) + ' · ' + esc(relDays(e.jd)) + '</div></div>';
    });
    h += '<p class="small" style="margin-bottom:0">' +
         (isML() ? 'ഗ്രഹണം സംഭവിക്കുന്ന തീയതിയും തരവുമാണ് കാണിക്കുന്നത്; കേരളത്തിൽ നിന്ന് കാണാനാകുമോ എന്നത് പ്രത്യേകം പരിശോധിക്കുക.'
                 : 'Dates and types are computed; whether an eclipse is visible from your location is a separate question and is not shown.') +
         '</p></div>';

    $('moonPanel').innerHTML = h;
  }

  function dayFromJD(jd) {
    var tz = place().tz;
    var dt = P.jdToDateUTC(jd + tz / 24);
    return P.computeDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), place());
  }

  /* ---------------- birth star ---------------- */

  function renderStar() {
    $('bsTitle').textContent = t('bsTitle');
    $('bsSub').textContent = t('bsSub');
    $('lbName').textContent = t('lbName');
    $('lbDate').textContent = t('lbDate');
    $('lbTime').textContent = t('lbTime');
    $('lbPlace').textContent = t('lbPlace');
    $('lbMode').textContent = t('lbMode');
    $('lbLead').textContent = t('lbLead');
    $('lbHour').textContent = t('lbHour');
    $('bGo').textContent = t('bGo');
    $('bSave').textContent = t('bSave');
    $('blTitle').textContent = t('blTitle');
    $('blSub').textContent = t('blSub');
    $('notifLbl').textContent = t('notifLbl');
    renderPeople();
    renderNotifState();
  }

  /* ---------------- saved birthdays ---------------- */

  var B = window.Birthdays;

  function initials(name) {
    var parts = String(name).trim().split(/\s+/);
    return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function fmtDate(dt) {
    return dt.getDate() + ' ' + (isML() ? MONTH_ML : MONTH_EN)[dt.getMonth()] + ' ' + dt.getFullYear();
  }

  function renderPeople() {
    var list = B.load();
    var el = $('peopleList');
    if (!list.length) {
      el.innerHTML = '<div class="empty' + (isML() ? ' ml' : '') + '">' + esc(t('noPeople')) + '</div>';
      return;
    }
    var now = new Date();
    var html = '';
    list.forEach(function (p) {
      var occ = B.nextOccurrences(p, now, 1)[0];
      var nk = P.NAKSHATRA[p.nakshatra];
      var next = '—';
      if (occ) {
        next = fmtDate(occ.date) + ' · ' +
          (occ.type === 'star' ? t('starBday') : t('gregBday'));
        var days = Math.round((occ.date - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
        next += days === 0 ? (' · ' + t('today2')) :
                (isML() ? (' · ' + days + ' ദിവസത്തിൽ') : (' · in ' + days + ' days'));
      }
      html += '<div class="person">' +
        '<div class="av">' + esc(initials(p.name)) + '</div>' +
        '<div class="info">' +
          '<div class="nmm">' + esc(p.name) + '</div>' +
          '<div class="meta' + (isML() ? ' ml' : '') + '">' + esc(nm(nk)) + ' · ' +
            esc(P.RASI_TO_MASAM[p.masamRasi][isML() ? 0 : 1]) + ' ' + p.malDate +
            ' · ' + esc(p.dob) + '</div>' +
          '<div class="next' + (isML() ? ' ml' : '') + '">' + esc(next) + '</div>' +
        '</div>' +
        '<button class="del" data-del="' + p.id + '" aria-label="Remove">✕</button>' +
      '</div>';
    });
    el.innerHTML = html;
    el.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        B.remove(b.getAttribute('data-del'));
        idle(function () { B.rebuildQueue(true); });
        renderPeople();
      };
    });
  }

  function saveBirthday() {
    var name = ($('bName').value || '').trim();
    var dob = $('bDate').value;
    if (!name || !dob) { alert(t('needName')); return; }
    B.setOptions({ hour: parseInt($('bHour').value, 10) });
    B.add({
      name: name, dob: dob, time: $('bTime').value || '',
      placeId: $('bPlace').value, mode: $('bMode').value,
      lead: parseInt($('bLead').value, 10), remind: true
    });
    $('bName').value = '';
    renderPeople();
    idle(function () { B.rebuildQueue(true).then(function () { B.scheduleForeground(); }); });
    if (B.permission() === 'default') enableNotifications();
  }

  function renderNotifState() {
    var perm = B.permission();
    var opts = B.options();
    var on = (perm === 'granted' && opts.enabled);
    var sw = $('notifSwitch');
    sw.classList.toggle('on', on);
    sw.setAttribute('aria-checked', on ? 'true' : 'false');

    var note = $('notifNote');
    if (perm === 'unsupported') {
      note.textContent = isML()
        ? 'ഈ ബ്രൗസർ അറിയിപ്പുകളെ പിന്തുണയ്ക്കുന്നില്ല.'
        : 'This browser does not support notifications.';
    } else if (perm === 'denied') {
      note.textContent = isML()
        ? 'അറിയിപ്പുകൾ തടഞ്ഞിരിക്കുന്നു. ബ്രൗസർ/ഫോൺ ക്രമീകരണങ്ങളിൽ ഈ ആപ്പിന് അനുമതി നൽകുക.'
        : 'Notifications are blocked. Allow them for this app in your browser or phone settings.';
    } else if (!on) {
      note.textContent = isML()
        ? 'ഹോം സ്ക്രീനിൽ ചേർത്ത ആപ്പിൽ നിന്ന് പിറന്നാൾ അറിയിപ്പുകൾ ലഭിക്കാൻ ഇത് ഓണാക്കുക.'
        : 'Turn this on to get birthday reminders from the app on your home screen.';
    } else {
      note.textContent = isML()
        ? 'അറിയിപ്പുകൾ ഓണാണ്. ആൻഡ്രോയിഡിൽ ആപ്പ് അടച്ചിരിക്കുമ്പോഴും ഇവ ലഭിക്കും; iPhone-ൽ ആപ്പ് തുറക്കുമ്പോൾ ബാക്കിയുള്ളവ കാണിക്കും.'
        : 'Reminders are on. On Android they arrive while the app is closed; on iPhone any missed ones are shown the next time you open the app.';
    }
  }

  function enableNotifications() {
    return B.requestPermission().then(function (res) {
      if (res === 'granted') {
        B.setOptions({ enabled: true });
        return B.rebuildQueue(true)
          .then(B.enableBackground)
          .then(B.runCatchUp)
          .then(function () { B.scheduleForeground(); });
      }
      B.setOptions({ enabled: false });
    }).then(renderNotifState, renderNotifState);
  }

  function toggleNotifications() {
    var opts = B.options();
    if (opts.enabled && B.permission() === 'granted') {
      B.setOptions({ enabled: false });
      renderNotifState();
    } else {
      enableNotifications();
    }
  }

  function findStar() {
    var v = $('bDate').value;
    if (!v) return;
    var parts = v.split('-').map(Number);
    var pl = P.PLACES.filter(function (p) { return p.id === $('bPlace').value; })[0] || place();
    var d = P.computeDay(parts[0], parts[1], parts[2], pl);

    // If a time is given, evaluate the nakshatra at that exact moment.
    var nakIdx = d.nakshatra.index, pada, atMoment = null;
    var refJD = d.sunrise;
    if ($('bTime').value) {
      var hm = $('bTime').value.split(':').map(Number);
      refJD = P.localMidnightJD(parts[0], parts[1], parts[2], pl.tz) + (hm[0] + hm[1] / 60) / 24;
      atMoment = refJD;
    }
    var mlong = P.moonSidereal(refJD);
    nakIdx = Math.floor(mlong / (360 / 27));
    pada = Math.floor((mlong % (360 / 27)) / (360 / 108)) + 1;
    var moonRasi = Math.floor(mlong / 30);

    var mal = P.malayalamDate(P.localMidnightJD(parts[0], parts[1], parts[2], pl.tz), pl);

    // Upcoming star birthdays: the day in the same Malayalam month whose
    // nakshatra (at sunrise) equals the janma nakshatra.
    var list = [], now = new Date();
    var scan = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (var i = 0; i < 1300 && list.length < 5; i++) {
      var dt = new Date(scan.getFullYear(), scan.getMonth(), scan.getDate() + i);
      var c = P.computeDay(dt.getFullYear(), dt.getMonth() + 1, dt.getDate(), pl);
      if (c.nakshatra.index === nakIdx && c.malayalam.rasi === mal.rasi) {
        list.push(c);
        i += 20;   // skip ahead; the same star recurs ~27 days later
      }
    }

    var mlc = isML() ? ' ml' : '';
    var h = '<div class="card hero">' +
      '<div class="mm' + mlc + '">' + esc(nm(P.NAKSHATRA[nakIdx])) + '</div>' +
      '<div class="nk">' + esc(t('pada')) + ' ' + pada + ' · ' + esc(nm(P.RASI[moonRasi])) + '</div>' +
      '<div class="gd' + mlc + '">' + esc(t('born')) + ': ' + esc(nm(mal.masam)) + ' ' + mal.date +
      ', ' + esc(isML() ? 'കൊല്ലവർഷം ' : 'ME ') + mal.kollam + '</div>' +
      '</div>';

    h += '<div class="card"><h2 class="h' + mlc + '">' + esc(t('birthday')) + '</h2>' +
         '<div class="sub">' + esc(isML() ? pl.ml : pl.name) + '</div><dl class="kv">';
    list.forEach(function (c) {
      var g = c.greg.d + ' ' + (isML() ? MONTH_ML : MONTH_EN)[c.greg.m - 1] + ' ' + c.greg.y;
      h += '<dt class="ml">' + esc(nm(c.malayalam.masam)) + ' ' + c.malayalam.date + '</dt>' +
           '<dd>' + esc(g) + ' <small>' + esc(isML() ? P.WEEKDAY[c.greg.dow][0] : P.WEEKDAY[c.greg.dow][2]) + '</small></dd>';
    });
    if (!list.length) h += '<dt>—</dt><dd>—</dd>';
    h += '</dl></div>';

    $('starResult').innerHTML = h;
  }

  /* ---------------- wiring ---------------- */

  function fillPlaces(sel, value) {
    sel.innerHTML = '';
    P.PLACES.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p.id;
      o.textContent = isML() ? (p.ml + ' · ' + p.name) : p.name;
      sel.appendChild(o);
    });
    sel.value = value;
  }

  function refresh() {
    buildMonth();
    renderHeader();
    renderDow();
    renderGrid();
    if (state.sel && state.sel.y === state.y && state.sel.m === state.m) select(state.sel.y, state.sel.m, state.sel.d);
    else $('dayPanel').innerHTML = '';
  }

  function shift(delta) {
    var m = state.m + delta, y = state.y;
    while (m < 1) { m += 12; y--; }
    while (m > 12) { m -= 12; y++; }
    state.y = y; state.m = m;
    refresh();
  }

  function init() {
    fillPlaces($('place'), state.placeId);
    fillPlaces($('bPlace'), state.placeId);
    document.documentElement.lang = state.lang;

    $('prev').onclick = function () { shift(-1); };
    $('next').onclick = function () { shift(1); };
    $('today').onclick = function () {
      var n = new Date();
      state.y = n.getFullYear(); state.m = n.getMonth() + 1;
      refresh(); select(state.y, state.m, n.getDate());
    };
    $('place').onchange = function () {
      state.placeId = this.value;
      localStorage.setItem('mlcal.place', this.value);
      $('bPlace').value = this.value;
      refresh(); renderToday();
    };
    document.querySelectorAll('.seg button').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('.seg button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        state.lang = b.getAttribute('data-lang');
        localStorage.setItem('mlcal.lang', state.lang);
        document.documentElement.lang = state.lang;
        fillPlaces($('place'), state.placeId); fillPlaces($('bPlace'), $('bPlace').value);
        refresh(); renderToday(); renderStar();
      };
      if (b.getAttribute('data-lang') === state.lang) {
        document.querySelectorAll('.seg button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      }
    });
    document.querySelectorAll('nav button').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('nav button').forEach(function (x) { x.classList.remove('on'); });
        document.querySelectorAll('.view').forEach(function (v) { v.classList.remove('on'); });
        b.classList.add('on');
        $(b.getAttribute('data-view')).classList.add('on');
        document.querySelector('main').scrollTop = 0;
        var v = b.getAttribute('data-view');
        if (v === 'v-today') renderToday();
        if (v === 'v-moon') renderMoon();
        if (v === 'v-star') renderStar();
      };
    });
    $('bGo').onclick = findStar;
    $('bSave').onclick = saveBirthday;
    $('notifSwitch').onclick = toggleNotifications;
    $('bHour').value = String(B.options().hour || 8);

    // swipe between months
    var x0 = null, y0 = null;
    var main = document.querySelector('main');
    main.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    main.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2 && $('v-cal').classList.contains('on')) shift(dx < 0 ? 1 : -1);
      x0 = null;
    }, { passive: true });

    var n = new Date();
    $('bDate').value = '1990-01-01';

    refresh();
    select(n.getFullYear(), n.getMonth() + 1, n.getDate());
    renderToday();
    renderStar();

    // service worker (offline + reminder notifications)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').then(function () {
        // Fire anything already due straight away — this is what makes
        // reminders work on iOS, where the OS will not wake a PWA in the
        // background. Rebuilding the queue is deferred so it never delays
        // the first paint.
        B.runCatchUp();
        idle(function () {
          B.rebuildQueue(true).then(function () {
            B.scheduleForeground();
            if (B.options().enabled) B.enableBackground();
          });
        });
      }).catch(function () {});
    }

    // Re-check whenever the app comes back to the foreground.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      B.runCatchUp();
      idle(function () {
        B.rebuildQueue().then(function () {
          B.scheduleForeground();
          if ($('v-star').classList.contains('on')) renderPeople();
        });
      });
    });

    // Deep links from a notification tap
    if (location.hash === '#birthdays') {
      document.querySelectorAll('nav button').forEach(function (b) {
        if (b.getAttribute('data-view') === 'v-star') b.onclick();
      });
    }

    // install prompt (Android / desktop Chrome)
    var deferred = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferred = e;
      $('installbar').classList.add('show');
      $('installText').textContent = t('install');
    });
    $('installBtn').onclick = function () {
      if (deferred) { deferred.prompt(); deferred = null; $('installbar').classList.remove('show'); }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
