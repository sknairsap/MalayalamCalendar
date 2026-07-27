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

  /* ---------------- custom (user-added) places ---------------- */

  var LS_PLACES = 'mlcal.customPlaces';

  function customPlaces() {
    try { return JSON.parse(localStorage.getItem(LS_PLACES) || '[]'); }
    catch (e) { return []; }
  }
  function saveCustomPlaces(list) { localStorage.setItem(LS_PLACES, JSON.stringify(list)); }

  function refreshPlaceList() {
    var built = window.MLCAL_PLACES || [];
    var mine = customPlaces().map(function (p) { p.group = 'custom'; return p; });
    P.setPlaces(mine.concat(built));
  }

  function addCustomPlace(p) {
    var list = customPlaces();
    p.id = 'u' + Date.now() + Math.floor(Math.random() * 100);
    p.group = 'custom';
    list.push(p);
    saveCustomPlaces(list);
    refreshPlaceList();
    return p;
  }

  function removeCustomPlace(id) {
    saveCustomPlaces(customPlaces().filter(function (p) { return p.id !== id; }));
    refreshPlaceList();
    if (state.placeId === id) { state.placeId = 'ekm'; localStorage.setItem('mlcal.place', 'ekm'); }
  }

  function place() {
    return P.PLACES.filter(function (p) { return p.id === state.placeId; })[0] ||
           P.PLACES.filter(function (p) { return p.id === 'ekm'; })[0] || P.PLACES[0];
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
    lbTime:['ജനന സമയം (കൃത്യമായ നക്ഷത്രത്തിന് ആവശ്യം)', 'Time of birth (needed for an exact star)'],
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
    turning:['വയസ്സ്', 'turns'],
    jumpTo:['മാസവും വർഷവും', 'Jump to month & year'],
    todayBtn:['ഇന്നത്തേക്ക്', 'Today'],
    locTitle:['സ്ഥലം', 'Location'],
    searchPlace:['സ്ഥലം തിരയുക', 'Search town or city'],
    useGps:['എന്റെ ഇപ്പോഴത്തെ സ്ഥലം', 'Use my current location'],
    addPlace:['സ്ഥലം സ്വയം ചേർക്കുക', 'Add a place manually'],
    lbCName:['സ്ഥലപ്പേര്', 'Place name'],
    lbCLat:['അക്ഷാംശം', 'Latitude'],
    lbCLon:['രേഖാംശം', 'Longitude'],
    lbCZone:['സമയമേഖല', 'Timezone'],
    cSave:['ഈ സ്ഥലം സൂക്ഷിക്കുക', 'Save this place'],
    cHelp:['അക്ഷാംശം വടക്ക് പോസിറ്റീവ്, രേഖാംശം കിഴക്ക് പോസിറ്റീവ്. ഗൂഗിൾ മാപ്സിൽ സ്ഥലത്ത് അമർത്തിപ്പിടിച്ചാൽ ഈ രണ്ട് സംഖ്യകൾ കിട്ടും.',
           'Latitude is positive north, longitude positive east. Long-press a spot in Google Maps to read both numbers off.'],
    noHits:['ഒന്നും കണ്ടെത്തിയില്ല — സ്ഥലം സ്വയം ചേർക്കാം', 'Nothing found — you can add the place manually'],
    myPlaces:['എന്റെ സ്ഥലങ്ങൾ', 'My places'],
    gpsFail:['സ്ഥലം കണ്ടെത്താനായില്ല. അനുമതി നൽകിയിട്ടുണ്ടോ എന്ന് പരിശോധിക്കുക.',
             'Could not get your location. Check that location permission is allowed.'],
    gpsName:['എന്റെ സ്ഥലം', 'My location'],
    needLatLon:['പേരും അക്ഷാംശവും രേഖാംശവും നൽകുക', 'Enter a name, latitude and longitude'],
    alsoToday:['ഇതേ ദിവസം', 'also today'],
    geoTitle:['നിങ്ങളുടെ സ്ഥലം ഉപയോഗിക്കട്ടെ?', 'Use your location?'],
    geoSub:['സൂര്യോദയവും അതുവഴി അന്നത്തെ നക്ഷത്രവും സ്ഥലത്തെ ആശ്രയിച്ചാണ്.',
            "Sunrise — and so the day's star — depends on where you are."],
    geoYes:['അനുവദിക്കുക', 'Allow'],
    geoNo:['ഇപ്പോൾ വേണ്ട', 'Not now'],
    keralaDiff:['കേരളത്തിൽ ഈ ദിവസം', 'In Kerala this date'],
    keralaStar:['കേരള നക്ഷത്രം', 'Kerala star'],
    localStar:['ഇവിടത്തെ നക്ഷത്രം', 'Star where you are'],
    keralaNote:['മാതൃഭൂമി, മനോരമ കലണ്ടറുകൾ കേരള സമയമാണ് അച്ചടിക്കുന്നത്. നിങ്ങളുടെ സൂര്യോദയം വേറൊരു സമയത്തായതിനാൽ നക്ഷത്രം വ്യത്യാസപ്പെടാം.',
                'Mathrubhumi and Manorama print Kerala timings. Your sunrise falls at a different moment, so the star of the day can differ. Both are correct — for their own sky.'],
    keralaDate:['കേരള തീയതി', 'Kerala date']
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

    // Every nakshatra touching this date. The first is the one running at
    // midnight; later ones are dimmed so the cell still scans quickly.
    var n = document.createElement('div'); n.className = 'nak' + (isML() ? ' ml' : '');
    d.nakshatras.slice(0, 3).forEach(function (x, i) {
      var line = document.createElement('span');
      line.className = 'nk' + (i ? ' n2' : '');
      line.textContent = nm(x.name);
      n.appendChild(line);
    });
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

    var nakRows = d.nakshatras.map(function (x, i) {
      return row(i === 0 ? t('nakshatra') : '',
                 nm(x.name) + ' <small>' + t('till') + ' ' + fmt(x.end, mid) + '</small>');
    }).join('');

    h += '<dl class="kv">' + nakRows +
      row(t('tithi'), nm(d.tithi.name) + ' <small>' + t('till') + ' ' + fmt(d.tithi.end, mid) + '</small>') +
      row(t('paksha'), d.tithi.paksha === 'shukla' ? t('shukla') : t('krishna')) +
      row(t('yoga'), nm(d.yoga.name) + ' <small>' + t('till') + ' ' + fmt(d.yoga.end, mid) + '</small>') +
      row(t('karana'), nm(d.karana.name) + ' <small>' + t('till') + ' ' + fmt(d.karana.end, mid) + '</small>') +
      row(t('chandra'), nm(P.RASI[d.rasi.moon])) +
      row(t('surya'), nm(P.RASI[d.rasi.sun])) +
      row(t('lunarmonth'), nm(d.lunarMonth.name) + (d.lunarMonth.adhika ? ' (Adhika)' : '')) +
      '</dl>';

    h += keralaCompare(d);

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

  // When the selected place is outside Indian time, its sunrise falls at a
  // different moment than Kerala's, so the day's star can legitimately differ
  // from what Mathrubhumi or Manorama print. Show both rather than let the
  // difference look like a bug.
  var KERALA_REF = 'ekm';

  function keralaCompare(d) {
    var pl = place();
    if (Math.abs(P.tzAt(pl, d.jdMidnight) - 5.5) < 0.01) return '';   // already on IST

    var kref = P.placeById(KERALA_REF);
    var kd;
    try { kd = P.computeDay(d.greg.y, d.greg.m, d.greg.d, kref); }
    catch (e) { return ''; }

    var sameStar = kd.nakshatra.index === d.nakshatra.index;
    var sameDate = kd.malayalam.date === d.malayalam.date &&
                   kd.malayalam.rasi === d.malayalam.rasi;
    if (sameStar && sameDate) return '';

    var mlc = isML() ? ' class="ml"' : '';
    var out = '<div class="kerala"><b' + mlc + '>' + esc(t('keralaDiff')) + '</b>' +
      '<div class="kv2">';
    if (!sameStar) {
      out += '<span' + mlc + '>' + esc(t('keralaStar')) + '</span>' +
             '<span' + mlc + '>' + esc(nm(kd.nakshatra.name)) + '</span>' +
             '<span' + mlc + '>' + esc(t('localStar')) + '</span>' +
             '<span' + mlc + '>' + esc(nm(d.nakshatra.name)) + '</span>';
    }
    if (!sameDate) {
      out += '<span' + mlc + '>' + esc(t('keralaDate')) + '</span>' +
             '<span' + mlc + '>' + esc(nm(kd.malayalam.masam)) + ' ' + kd.malayalam.date + '</span>';
    }
    out += '</div><p' + mlc + '>' + esc(t('keralaNote')) + '</p></div>';
    return out;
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
          '<div class="meta' + (isML() ? ' ml' : '') + '">' + esc(nm(nk)) +
            (p.exactTime ? '' : ' *') + ' · ' +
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

    // Without a birth time we can only save a star the user has confirmed.
    if (!$('bTime').value && starChoice === null) {
      renderStarResult();
      alert(isML()
        ? 'ജനന സമയം നൽകുക, അല്ലെങ്കിൽ താഴെ നിന്ന് നക്ഷത്രം തിരഞ്ഞെടുക്കുക.'
        : 'Enter the time of birth, or choose the star from the list below, before saving.');
      return;
    }

    B.setOptions({ hour: parseInt($('bHour').value, 10) });
    B.add({
      name: name, dob: dob, time: $('bTime').value || '',
      nakshatra: starChoice ? starChoice.index : null,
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

  // The nakshatra the user has settled on: either derived from an exact birth
  // time, or picked by hand from the day's spans. Null means "not yet known" —
  // the app never guesses one.
  var starChoice = null;

  function spanTime(jd, midnightJD, tz) {
    return P.fmtTimeOfDay(jd, tz, midnightJD);
  }

  function findStar() {
    starChoice = null;
    renderStarResult();
  }

  function renderStarResult() {
    var v = $('bDate').value;
    if (!v) { $('starResult').innerHTML = ''; return; }
    var parts = v.split('-').map(Number);
    var pl = P.PLACES.filter(function (p) { return p.id === $('bPlace').value; })[0] || place();
    var midnight = P.localMidnightJD(parts[0], parts[1], parts[2], pl.tz);
    var spans = P.nakshatraSpans(parts[0], parts[1], parts[2], pl);
    var mal = P.malayalamDate(midnight, pl);
    var mlc = isML() ? ' ml' : '';
    var h = '';

    var timeStr = $('bTime').value;
    var exact = null;
    if (timeStr) {
      var hm = timeStr.split(':').map(Number);
      var refJD = midnight + (hm[0] + hm[1] / 60) / 24;
      exact = P.nakshatraAt(refJD);
      exact.jd = refJD;
      starChoice = { index: exact.index, pada: exact.pada, rasi: exact.rasi, exact: true };
    }

    // ---- No time entered and the star changes during the day: ask, don't guess.
    if (!exact && spans.length > 1 && starChoice === null) {
      h += '<div class="card"><h2 class="h' + mlc + '">' +
        esc(isML() ? 'ഈ ദിവസം നക്ഷത്രം മാറുന്നു' : 'The star changes during this day') + '</h2>' +
        '<div class="sub">' +
        esc(isML()
          ? 'ജന്മനക്ഷത്രം ജനിച്ച നിമിഷത്തെ ചന്ദ്രസ്ഥാനമാണ്. ജനന സമയം നൽകുക, അല്ലെങ്കിൽ താഴെ നിന്ന് തിരഞ്ഞെടുക്കുക.'
          : 'A birth star is fixed by the moment of birth. Enter the time of birth above, or pick from the day below.') +
        '</div>';
      spans.forEach(function (s, i) {
        var startTxt = s.startsBeforeDay
          ? (isML() ? 'അർധരാത്രി' : 'midnight')
          : spanTime(s.start, midnight, pl.tz);
        var endTxt = spanTime(s.end, midnight, pl.tz);
        var label = isML()
          ? (startTxt + ' മുതൽ ' + endTxt + ' വരെ')
          : ('from ' + startTxt + ' until ' + endTxt);
        h += '<button class="pick" data-pick="' + i + '">' +
          '<span class="pn' + mlc + '">' + esc(nm(s.name)) + '</span>' +
          '<span class="pt">' + esc(label) + '</span></button>';
      });
      h += '</div>';
      $('starResult').innerHTML = h;
      $('starResult').querySelectorAll('[data-pick]').forEach(function (b) {
        b.onclick = function () {
          var s = spans[parseInt(b.getAttribute('data-pick'), 10)];
          starChoice = { index: s.index, pada: null, rasi: null, exact: false };
          renderStarResult();
        };
      });
      return;
    }

    // ---- Unambiguous: one nakshatra covers the whole day.
    if (!exact && starChoice === null && spans.length === 1) {
      starChoice = { index: spans[0].index, pada: null, rasi: null, exact: false };
    }
    if (starChoice === null) { $('starResult').innerHTML = ''; return; }

    var nakIdx = starChoice.index;
    var mySpan = spans.filter(function (s) { return s.index === nakIdx; })[0] || spans[0];

    h += '<div class="card hero">' +
      '<div class="mm' + mlc + '">' + esc(nm(P.NAKSHATRA[nakIdx])) + '</div>' +
      '<div class="nk">' +
      (starChoice.exact
        ? (esc(t('pada')) + ' ' + starChoice.pada + ' · ' + esc(nm(P.RASI[starChoice.rasi])))
        : esc(isML() ? 'സമയം നൽകിയാൽ പാദവും കാണാം' : 'Enter a time of birth to also get the pada')) +
      '</div>' +
      '<div class="gd' + mlc + '">' + esc(t('born')) + ': ' + esc(nm(mal.masam)) + ' ' + mal.date +
      ', ' + esc(isML() ? 'കൊല്ലവർഷം ' : 'ME ') + mal.kollam + '</div>' +
      '</div>';

    // The window this nakshatra occupied, so the answer can be sanity-checked.
    if (mySpan) {
      h += '<div class="card"><h2 class="h' + mlc + '">' +
        esc(isML() ? 'ഈ നക്ഷത്രത്തിന്റെ സമയം' : 'When this star ran') + '</h2><dl class="kv">' +
        row(isML() ? 'തുടക്കം' : 'Began',
            mySpan.start === null ? '—' : spanTime(mySpan.start, midnight, pl.tz)) +
        row(isML() ? 'അവസാനം' : 'Ended', spanTime(mySpan.end, midnight, pl.tz)) +
        '</dl>';

      if (exact) {
        var toEnd = (mySpan.end - exact.jd) * 1440;
        var fromStart = mySpan.start === null ? 1e9 : (exact.jd - mySpan.start) * 1440;
        var near = Math.min(Math.abs(toEnd), Math.abs(fromStart));
        if (near < 45) {
          h += '<div class="note">' + esc(isML()
            ? 'ജനന സമയം നക്ഷത്ര അതിർത്തിയോട് വളരെ അടുത്താണ് (' + Math.round(near) + ' മിനിറ്റ്). സമയം കൃത്യമല്ലെങ്കിൽ നക്ഷത്രം മാറാം.'
            : 'The birth time is only ' + Math.round(near) + ' minutes from a nakshatra boundary. If the recorded time is approximate, the star could be the neighbouring one.') +
            '</div>';
        }
      } else {
        h += '<div class="note">' + esc(isML()
          ? 'സമയം നൽകാത്തതിനാൽ ഈ നക്ഷത്രം നിങ്ങൾ തിരഞ്ഞെടുത്തതാണ്.'
          : 'No birth time was given, so this star is the one you selected rather than a calculated result.') +
          '</div>';
      }
      h += '</div>';
    }

    // Upcoming star birthdays
    var occ = P.starBirthdays(nakIdx, mal.rasi,
      P.localMidnightJD(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate(), pl.tz),
      5, pl);
    h += '<div class="card"><h2 class="h' + mlc + '">' + esc(t('birthday')) + '</h2>' +
         '<div class="sub">' + esc(isML() ? pl.ml : pl.name) + '</div><dl class="kv">';
    occ.forEach(function (o) {
      var dt = new Date(o.y, o.m - 1, o.d);
      var g = o.d + ' ' + (isML() ? MONTH_ML : MONTH_EN)[o.m - 1] + ' ' + o.y;
      h += '<dt class="ml">' + esc(nm(P.RASI_TO_MASAM[o.rasi])) + ' ' + o.malDate + '</dt>' +
           '<dd>' + esc(g) + ' <small>' +
           esc(isML() ? P.WEEKDAY[dt.getDay()][0] : P.WEEKDAY[dt.getDay()][2]) + '</small></dd>';
    });
    if (!occ.length) h += '<dt>—</dt><dd>—</dd>';
    h += '</dl></div>';

    $('starResult').innerHTML = h;
  }

  /* ---------------- month / year sheet ---------------- */

  var YEAR_MIN = 1900, YEAR_MAX = 2100;

  function openSheet(id) {
    $(id).hidden = false;
    if (id === 'scrimPlace') { $('placeSearch').value = ''; renderPlaceList(''); }
    if (id === 'scrimDate') syncDateSheet();
  }
  function closeSheet(id) { $(id).hidden = true; }

  function buildYearOptions() {
    var sel = $('yearSel');
    sel.innerHTML = '';
    for (var y = YEAR_MIN; y <= YEAR_MAX; y++) {
      var o = document.createElement('option');
      o.value = y; o.textContent = y;
      sel.appendChild(o);
    }
  }

  function buildMonthGrid() {
    var g = $('monthGrid');
    g.innerHTML = '';
    for (var i = 0; i < 12; i++) {
      (function (mi) {
        var b = document.createElement('button');
        b.innerHTML = '<span' + (isML() ? ' class="ml"' : '') + '>' +
          esc((isML() ? MONTH_ML : MONTH_EN)[mi]) + '</span>' +
          '<span class="sub2">' + esc(MONTH_EN[mi].slice(0, 3)) + '</span>';
        b.onclick = function () {
          state.y = parseInt($('yearSel').value, 10);
          state.m = mi + 1;
          closeSheet('scrimDate');
          refresh();
        };
        g.appendChild(b);
      })(i);
    }
  }

  function syncDateSheet() {
    $('yearSel').value = String(Math.min(YEAR_MAX, Math.max(YEAR_MIN, state.y)));
    var kids = $('monthGrid').children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].classList) kids[i].classList.toggle('on', i === state.m - 1);
    }
    $('shDateTitle').textContent = t('jumpTo');
    $('sheetToday').textContent = t('todayBtn');
  }

  function shiftYear(delta) {
    var y = Math.min(YEAR_MAX, Math.max(YEAR_MIN, parseInt($('yearSel').value, 10) + delta));
    $('yearSel').value = String(y);
  }

  /* ---------------- location sheet ---------------- */

  var COMMON_ZONES = [
    'Asia/Kolkata', 'Asia/Dubai', 'Asia/Qatar', 'Asia/Riyadh', 'Asia/Kuwait',
    'Asia/Bahrain', 'Asia/Muscat', 'Asia/Colombo', 'Indian/Maldives',
    'Asia/Singapore', 'Asia/Kuala_Lumpur', 'Asia/Hong_Kong', 'Asia/Tokyo',
    'Asia/Bangkok', 'Asia/Jakarta', 'Asia/Manila',
    'Europe/London', 'Europe/Dublin', 'Europe/Paris', 'Europe/Berlin',
    'Europe/Zurich', 'Europe/Amsterdam', 'Europe/Rome', 'Europe/Moscow',
    'America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix',
    'America/Los_Angeles', 'America/Toronto', 'America/Vancouver',
    'Australia/Sydney', 'Australia/Melbourne', 'Australia/Perth', 'Australia/Brisbane',
    'Pacific/Auckland', 'Africa/Nairobi', 'Africa/Johannesburg', 'Africa/Lagos',
    'Africa/Cairo', 'UTC'
  ];

  function buildZoneOptions() {
    var sel = $('cZone');
    sel.innerHTML = '';
    var here = '';
    try { here = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var list = COMMON_ZONES.slice();
    if (here && list.indexOf(here) < 0) list.unshift(here);
    list.forEach(function (z) {
      var o = document.createElement('option');
      o.value = z;
      o.textContent = z.replace(/_/g, ' ');
      sel.appendChild(o);
    });
    sel.value = (here && list.indexOf(here) >= 0) ? here : 'Asia/Kolkata';
  }

  var GROUP_LABEL = {
    custom: ['എന്റെ സ്ഥലങ്ങൾ', 'My places'],
    Kerala: ['കേരളം', 'Kerala'],
    India: ['ഇന്ത്യ', 'India'],
    Gulf: ['ഗൾഫ്', 'Gulf'],
    'Asia-Pacific': ['ഏഷ്യ-പസഫിക്', 'Asia-Pacific'],
    Europe: ['യൂറോപ്പ്', 'Europe'],
    Americas: ['അമേരിക്ക', 'Americas'],
    Africa: ['ആഫ്രിക്ക', 'Africa']
  };

  function renderPlaceList(query) {
    var q = (query || '').trim().toLowerCase();
    var el = $('placeList');
    var hits = P.PLACES.filter(function (p) {
      if (!q) return true;
      return p.name.toLowerCase().indexOf(q) >= 0 || (p.ml || '').indexOf(query.trim()) >= 0;
    });

    if (!hits.length) {
      el.innerHTML = '<div class="emptyhit' + (isML() ? ' ml' : '') + '">' + esc(t('noHits')) + '</div>';
      return;
    }

    var html = '', lastGroup = null;
    hits.slice(0, 400).forEach(function (p) {
      if (p.group !== lastGroup) {
        lastGroup = p.group;
        var lbl = GROUP_LABEL[p.group] || [p.group, p.group];
        html += '<div class="ghead">' + esc(nm(lbl)) + '</div>';
      }
      html += '<button data-pid="' + esc(p.id) + '"' +
        (p.id === state.placeId ? ' class="on"' : '') + '>' +
        '<span>' + esc(p.name) + '</span>' +
        '<span class="pml ml">' + esc(p.ml || '') + '</span>' +
        (p.group === 'custom' ? '<span class="rm" data-rm="' + esc(p.id) + '">✕</span>' : '') +
        '</button>';
    });
    el.innerHTML = html;

    el.querySelectorAll('[data-pid]').forEach(function (b) {
      b.onclick = function (ev) {
        var rm = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-rm');
        if (rm) { removeCustomPlace(rm); renderPlaceList($('placeSearch').value); refresh(); return; }
        setPlace(b.getAttribute('data-pid'));
        closeSheet('scrimPlace');
      };
    });
  }

  function setPlace(id) {
    state.placeId = id;
    localStorage.setItem('mlcal.place', id);
    updatePlaceLabel();
    refresh();
    renderToday();
    if ($('v-moon').classList.contains('on')) renderMoon();
  }

  function updatePlaceLabel() {
    var p = place();
    $('placeLabel').textContent = isML() ? (p.ml || p.name) : p.name;
  }

  // Detect the position and pick a location from it. A hit within 120 km of a
  // town we already know gets that town's name; otherwise the exact coordinates
  // are saved as a custom place. No network is used — the match is done against
  // the built-in list.
  function detectLocation(onDone) {
    if (!navigator.geolocation) { if (onDone) onDone(false); else alert(t('gpsFail')); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude, lon = pos.coords.longitude;
      var near = P.nearestPlace(lat, lon);
      if (near.place && near.km < 120) {
        setPlace(near.place.id);
      } else {
        var zone = 'Asia/Kolkata';
        try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || zone; } catch (e) {}
        var label = near.place ? (t('gpsName') + ' · ' + near.place.name) : t('gpsName');
        var p = addCustomPlace({
          name: label, ml: label,
          lat: Math.round(lat * 10000) / 10000,
          lon: Math.round(lon * 10000) / 10000,
          zone: zone, tz: -new Date().getTimezoneOffset() / 60
        });
        setPlace(p.id);
      }
      if (onDone) onDone(true);
    }, function () {
      if (onDone) onDone(false); else alert(t('gpsFail'));
    }, { timeout: 12000, enableHighAccuracy: false, maximumAge: 600000 });
  }

  function useGeolocation() {
    detectLocation(function (ok) {
      if (ok) closeSheet('scrimPlace'); else alert(t('gpsFail'));
    });
  }

  function maybeOfferLocation() {
    var bar = $('geoBar');
    $('geoTitle').textContent = t('geoTitle');
    $('geoSub').textContent = t('geoSub');
    $('geoYes').textContent = t('geoYes');
    $('geoNo').textContent = t('geoNo');

    var asked = localStorage.getItem('mlcal.geoAsked');
    var chosen = localStorage.getItem('mlcal.place');
    if (asked || chosen || !navigator.geolocation) { bar.hidden = true; return; }
    bar.hidden = false;

    $('geoNo').onclick = function () {
      localStorage.setItem('mlcal.geoAsked', '1');
      bar.hidden = true;
    };
    $('geoYes').onclick = function () {
      localStorage.setItem('mlcal.geoAsked', '1');
      bar.hidden = true;
      detectLocation(null);
    };
  }

  function saveCustomPlaceFromForm() {
    var name = ($('cName').value || '').trim();
    var lat = parseFloat($('cLat').value), lon = parseFloat($('cLon').value);
    if (!name || isNaN(lat) || isNaN(lon)) { alert(t('needLatLon')); return; }
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) { alert(t('needLatLon')); return; }
    var zone = $('cZone').value;
    var p = addCustomPlace({
      name: name, ml: name, lat: lat, lon: lon, zone: zone,
      tz: P.zoneOffset(zone, new Date()) || 0
    });
    $('cName').value = ''; $('cLat').value = ''; $('cLon').value = '';
    $('customForm').hidden = true;
    setPlace(p.id);
    closeSheet('scrimPlace');
  }

  function renderPlaceSheetLabels() {
    $('shPlaceTitle').textContent = t('locTitle');
    $('placeSearch').placeholder = t('searchPlace');
    $('useGps').textContent = t('useGps');
    $('showCustom').textContent = t('addPlace');
    $('lbCName').textContent = t('lbCName');
    $('lbCLat').textContent = t('lbCLat');
    $('lbCLon').textContent = t('lbCLon');
    $('lbCZone').textContent = t('lbCZone');
    $('cSave').textContent = t('cSave');
    $('cHelp').textContent = t('cHelp');
  }

  /* ---------------- zoom ----------------
   * Scales the content itself rather than the browser viewport, so the month
   * grid reflows to the new size instead of needing to be panned around.
   * Pinch on touch, ctrl+wheel or the control on desktop, double-tap/click to
   * reset, and the level is remembered.
   */

  var ZOOM_MIN = 0.7, ZOOM_MAX = 2.0, ZOOM_STEP = 0.1;
  var zoomHideTimer = null;

  function getZoom() {
    var z = parseFloat(localStorage.getItem('mlcal.zoom'));
    return (isNaN(z) || z < ZOOM_MIN || z > ZOOM_MAX) ? 1 : z;
  }

  function applyZoom(z, flash) {
    z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(z * 100) / 100));
    localStorage.setItem('mlcal.zoom', String(z));
    // `zoom` reflows the layout (unlike transform: scale), so text stays sharp
    // and the columns re-fit at the new size. It is applied to the content
    // inside <main>, not to <main> itself, so the scroll container keeps its
    // own box and nothing overflows sideways.
    document.documentElement.style.setProperty('--z', String(z));
    $('zoomPct').textContent = Math.round(z * 100) + '%';
    if (flash) showZoomBar();
    return z;
  }

  function showZoomBar() {
    var bar = $('zoomBar');
    bar.classList.add('show');
    clearTimeout(zoomHideTimer);
    // On a narrow screen the bar is transient; on desktop CSS keeps it visible.
    if (window.matchMedia('(max-width:899px)').matches) {
      zoomHideTimer = setTimeout(function () { bar.classList.remove('show'); }, 2200);
    }
  }

  function nudgeZoom(delta) { applyZoom(getZoom() + delta, true); }
  function resetZoom() { applyZoom(1, true); }

  function initZoom() {
    applyZoom(getZoom(), false);

    $('zoomIn').onclick = function () { nudgeZoom(ZOOM_STEP); };
    $('zoomOut').onclick = function () { nudgeZoom(-ZOOM_STEP); };
    $('zoomReset').onclick = resetZoom;

    var main = document.querySelector('main');

    // --- pinch ---
    var pinchStart = 0, zoomStart = 1, pinching = false;
    function dist(t) {
      var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }
    main.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        pinching = true;
        pinchStart = dist(e.touches);
        zoomStart = getZoom();
      }
    }, { passive: true });
    main.addEventListener('touchmove', function (e) {
      if (!pinching || e.touches.length !== 2) return;
      e.preventDefault();
      var ratio = dist(e.touches) / (pinchStart || 1);
      applyZoom(zoomStart * ratio, true);
    }, { passive: false });
    main.addEventListener('touchend', function (e) {
      if (e.touches.length < 2) pinching = false;
    }, { passive: true });

    // iOS Safari drives pinch through gesture events rather than touchmove.
    var gestureStartZoom = 1;
    main.addEventListener('gesturestart', function (e) {
      e.preventDefault(); gestureStartZoom = getZoom();
    });
    main.addEventListener('gesturechange', function (e) {
      e.preventDefault(); applyZoom(gestureStartZoom * e.scale, true);
    });
    main.addEventListener('gestureend', function (e) { e.preventDefault(); });

    // --- double tap / double click to reset ---
    var lastTap = 0;
    main.addEventListener('touchend', function (e) {
      if (e.touches.length) return;
      var now = Date.now();
      if (now - lastTap < 320 && getZoom() !== 1) { resetZoom(); lastTap = 0; }
      else lastTap = now;
    }, { passive: true });
    main.addEventListener('dblclick', function () { if (getZoom() !== 1) resetZoom(); });

    // --- ctrl/cmd + wheel, and keyboard ---
    main.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      nudgeZoom(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
    }, { passive: false });

    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === '=' || e.key === '+') { e.preventDefault(); nudgeZoom(ZOOM_STEP); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); nudgeZoom(-ZOOM_STEP); }
      else if (e.key === '0') { e.preventDefault(); resetZoom(); }
    });

    if (window.matchMedia('(min-width:900px)').matches) $('zoomBar').classList.add('show');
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

  function isWide() {
    return typeof matchMedia === 'function' && matchMedia('(min-width:900px)').matches;
  }

  function refresh() {
    buildMonth();
    renderHeader();
    renderDow();
    renderGrid();
    if (state.sel && state.sel.y === state.y && state.sel.m === state.m) {
      select(state.sel.y, state.sel.m, state.sel.d);
    } else if (isWide()) {
      // On a wide screen the detail lives in a side column, so leaving it blank
      // would just be a hole. Show today if it is in view, otherwise the 1st.
      var n = new Date();
      var d = (n.getFullYear() === state.y && n.getMonth() + 1 === state.m) ? n.getDate() : 1;
      select(state.y, state.m, d);
    } else {
      $('dayPanel').innerHTML = '';
    }
  }

  function shift(delta) {
    var m = state.m + delta, y = state.y;
    while (m < 1) { m += 12; y--; }
    while (m > 12) { m -= 12; y++; }
    state.y = y; state.m = m;
    refresh();
  }

  function init() {
    refreshPlaceList();
    buildYearOptions();
    buildMonthGrid();
    buildZoneOptions();
    fillPlaces($('bPlace'), state.placeId);
    updatePlaceLabel();
    renderPlaceSheetLabels();
    document.documentElement.lang = state.lang;

    $('prev').onclick = function () { shift(-1); };
    $('next').onclick = function () { shift(1); };
    $('gregTitleBtn').onclick = function () { openSheet('scrimDate'); };
    $('closeDate').onclick = function () { closeSheet('scrimDate'); };
    $('yMinus10').onclick = function () { shiftYear(-10); };
    $('yPlus10').onclick = function () { shiftYear(10); };
    $('yearSel').onchange = function () {
      state.y = parseInt(this.value, 10); refresh(); syncDateSheet();
    };
    $('jumpGo').onclick = function () {
      var v = $('jumpDate').value;
      if (!v) return;
      var pr = v.split('-').map(Number);
      state.y = pr[0]; state.m = pr[1];
      closeSheet('scrimDate');
      refresh();
      select(pr[0], pr[1], pr[2]);
    };
    $('sheetToday').onclick = function () {
      var n = new Date();
      state.y = n.getFullYear(); state.m = n.getMonth() + 1;
      closeSheet('scrimDate');
      refresh(); select(state.y, state.m, n.getDate());
    };

    // location sheet
    $('placeBtn').onclick = function () { openSheet('scrimPlace'); };
    $('closePlace').onclick = function () { closeSheet('scrimPlace'); };
    $('placeSearch').oninput = function () { renderPlaceList(this.value); };
    $('useGps').onclick = useGeolocation;
    $('showCustom').onclick = function () { $('customForm').hidden = !$('customForm').hidden; };
    $('cSave').onclick = saveCustomPlaceFromForm;

    // tapping the dimmed backdrop closes a sheet
    ['scrimDate', 'scrimPlace'].forEach(function (id) {
      $(id).onclick = function (e) { if (e.target === $(id)) closeSheet(id); };
    });
    $('today').onclick = function () {
      var n = new Date();
      state.y = n.getFullYear(); state.m = n.getMonth() + 1;
      refresh(); select(state.y, state.m, n.getDate());
    };
    document.querySelectorAll('.seg button').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('.seg button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        state.lang = b.getAttribute('data-lang');
        localStorage.setItem('mlcal.lang', state.lang);
        document.documentElement.lang = state.lang;
        fillPlaces($('bPlace'), $('bPlace').value);
        updatePlaceLabel(); renderPlaceSheetLabels(); buildMonthGrid();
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
    $('bTime').onchange = function () { starChoice = null; renderStarResult(); };
    $('bDate').onchange = function () { starChoice = null; $('starResult').innerHTML = ''; };
    $('bPlace').onchange = function () { starChoice = null; renderStarResult(); };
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

    initZoom();
    maybeOfferLocation();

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
