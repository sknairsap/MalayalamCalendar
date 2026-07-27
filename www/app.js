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
    install:['ഈ ആപ്പ് ഫോണിൽ ഇൻസ്റ്റാൾ ചെയ്യുക', 'Install this app on your phone']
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
    ['major', 'vrata', 'temple'].forEach(function (c) {
      if (cats[c]) { var s = document.createElement('i'); s.className = 'dot ' + c; dots.appendChild(s); }
    });
    el.appendChild(dots);

    var n = document.createElement('div'); n.className = 'nak' + (isML() ? ' ml' : '');
    n.textContent = nm(d.nakshatra.name);
    el.appendChild(n);

    var big = list.filter(function (x) { return x[2] === 'major' || x[2] === 'holiday'; });
    if (big.length) {
      var f = document.createElement('div'); f.className = 'fes' + (isML() ? ' ml' : '');
      f.textContent = big.map(function (x) { return isML() ? x[0] : x[1]; }).join(' · ');
      el.appendChild(f);
    }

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

    h += '<div class="hr"></div><dl class="kv">' +
      row(t('sunrise'), P.fmtTimeFromJD(d.sunrise, place().tz)) +
      row(t('sunset'), P.fmtTimeFromJD(d.sunset, place().tz)) +
      '</dl>';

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

  /* ---------------- birth star ---------------- */

  function renderStar() {
    $('bsTitle').textContent = t('bsTitle');
    $('bsSub').textContent = t('bsSub');
    $('lbDate').textContent = t('lbDate');
    $('lbTime').textContent = t('lbTime');
    $('lbPlace').textContent = t('lbPlace');
    $('bGo').textContent = t('bGo');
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
        if (b.getAttribute('data-view') === 'v-today') renderToday();
      };
    });
    $('bGo').onclick = findStar;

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

    // service worker (offline)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function () {});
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
