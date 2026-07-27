/* =====================================================================
 * festivals.js — Kerala festivals, vratas and public holidays,
 * derived from the panchangam computed by panchang.js.
 *
 * Categories:
 *   'major'   — big festivals (red in the grid)
 *   'vrata'   — Ekadashi, Pradosham, Amavasi, Pournami etc.
 *   'holiday' — Kerala / national public holidays
 *   'temple'  — temple / observance days
 * ===================================================================== */
(function (root) {
  'use strict';

  var P = root.Panchang || (typeof require !== 'undefined' && require('./panchang.js'));

  // ---- Nakshatra / masam indices for readability ----
  var NAK = { ASHWATHI: 0, BHARANI: 1, KARTHIKA: 2, ROHINI: 3, MAKAYIRAM: 4,
    THIRUVATHIRA: 5, PUNARTHAM: 6, POOYAM: 7, AYILYAM: 8, MAKAM: 9, POORAM: 10,
    UTHRAM: 11, ATHAM: 12, CHITHIRA: 13, CHOTHI: 14, VISHAKHAM: 15, ANIZHAM: 16,
    THRIKKETTA: 17, MOOLAM: 18, POORADAM: 19, UTHRADAM: 20, THIRUVONAM: 21,
    AVITTAM: 22, CHATHAYAM: 23, POORURUTTATHI: 24, UTHRATTATHI: 25, REVATHI: 26 };

  // Malayalam solar month, by rasi
  var R = { MESHA: 0, EDAVAM: 1, MIDHUNAM: 2, KARKIDAKAM: 3, CHINGAM: 4, KANNI: 5,
    THULAM: 6, VRISCHIKAM: 7, DHANU: 8, MAKARAM: 9, KUMBHAM: 10, MEENAM: 11 };

  // Amanta lunar month index (0 = Chaitra)
  var L = { CHAITRA: 0, VAISAKHA: 1, JYESHTHA: 2, ASHADHA: 3, SHRAVANA: 4,
    BHADRAPADA: 5, ASHWINA: 6, KARTHIKA: 7, MARGASHIRSHA: 8, PUSHYA: 9,
    MAGHA: 10, PHALGUNA: 11 };

  var ONAM_DAYS = [
    ['അത്തം', 'Atham'], ['ചിത്തിര', 'Chithira'], ['ചോതി', 'Chothi'],
    ['വിശാഖം', 'Vishakham'], ['അനിഴം', 'Anizham'], ['തൃക്കേട്ട', 'Thrikketta'],
    ['മൂലം', 'Moolam'], ['പൂരാടം', 'Pooradam'], ['ഉത്രാടം', 'Uthradam'],
    ['തിരുവോണം', 'Thiruvonam']
  ];

  /* ---------------- Gregorian-fixed holidays ---------------- */

  var FIXED = {
    '01-01': [['പുതുവത്സരം', "New Year's Day", 'holiday']],
    '01-26': [['റിപ്പബ്ലിക് ദിനം', 'Republic Day', 'holiday']],
    '05-01': [['മേയ് ദിനം', 'May Day', 'holiday']],
    '08-15': [['സ്വാതന്ത്ര്യ ദിനം', 'Independence Day', 'holiday']],
    '10-02': [['ഗാന്ധി ജയന്തി', 'Gandhi Jayanti', 'holiday']],
    '11-01': [['കേരളപ്പിറവി', 'Kerala Piravi', 'holiday']],
    '12-25': [['ക്രിസ്മസ്', 'Christmas', 'holiday']],
    '12-24': [['ക്രിസ്മസ് തലേന്ന്', 'Christmas Eve', 'temple']],
    '09-05': [['അധ്യാപക ദിനം', "Teachers' Day", 'temple']]
  };

  /* ---------------- Easter (Gregorian, Meeus/Butcher) ---------------- */

  function easterSunday(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100;
    var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(y, month - 1, day));
  }

  function christianDays(y) {
    var out = {};
    var easter = easterSunday(y);
    function put(offsetDays, ml, en, cat) {
      var dt = new Date(easter.getTime() + offsetDays * 86400000);
      var key = (dt.getUTCMonth() + 1) + '-' + dt.getUTCDate();
      (out[key] = out[key] || []).push([ml, en, cat]);
    }
    put(-46, 'വിഭൂതി ബുധൻ', 'Ash Wednesday', 'temple');
    put(-7, 'ഓശാന ഞായർ', 'Palm Sunday', 'temple');
    put(-3, 'പെസഹ വ്യാഴം', 'Maundy Thursday', 'temple');
    put(-2, 'ദുഃഖവെള്ളി', 'Good Friday', 'holiday');
    put(0, 'ഈസ്റ്റർ', 'Easter Sunday', 'holiday');
    return out;
  }

  /* ---------------- Onam window (needs whole Chingam month) --------- */

  // Given an array of day records covering (at least) Chingam, mark the ten
  // Onam days ending on the Thiruvonam nakshatra day in Chingam.
  function markOnam(days, addFn) {
    var thiruvonamIdx = -1;
    for (var i = 0; i < days.length; i++) {
      var d = days[i];
      if (!d) continue;
      if (d.malayalam.rasi === R.CHINGAM &&
          d.nakshatra.index === NAK.THIRUVONAM &&
          d.tithi.index < 15) { thiruvonamIdx = i; break; }
    }
    if (thiruvonamIdx < 0) return;
    for (var k = 0; k < 10; k++) {
      var idx = thiruvonamIdx - (9 - k);
      if (idx < 0 || idx >= days.length || !days[idx]) continue;
      var label = ONAM_DAYS[k];
      if (k === 9) addFn(days[idx], ['തിരുവോണം', 'Thiruvonam (Onam)', 'major']);
      else if (k === 8) addFn(days[idx], ['ഒന്നാം ഓണം (ഉത്രാടം)', 'First Onam (Uthradam)', 'major']);
      else if (k === 0) addFn(days[idx], ['അത്തം — ഓണത്തുടക്കം', 'Atham (Onam begins)', 'major']);
      else addFn(days[idx], [label[0] + ' (ഓണം)', label[1] + ' (Onam)', 'temple']);
    }
    // Onam continues for 2 days after Thiruvonam
    if (days[thiruvonamIdx + 1]) addFn(days[thiruvonamIdx + 1], ['മൂന്നാം ഓണം (അവിട്ടം)', 'Third Onam (Avittam)', 'major']);
    if (days[thiruvonamIdx + 2]) addFn(days[thiruvonamIdx + 2], ['നാലാം ഓണം (ചതയം)', 'Fourth Onam (Chathayam)', 'temple']);
  }

  /* ---------------- Per-day rules ---------------- */

  function perDay(d) {
    var out = [];
    var mal = d.malayalam;
    var rasi = mal.rasi;
    var date = mal.date;
    var nak = d.nakshatra.index;
    var ti = d.tithi.index;             // 0..29
    var shukla = ti < 15;
    var tnum = (ti % 15) + 1;           // 1..15
    var lm = d.lunarMonth ? d.lunarMonth.index : null;
    var adhika = d.lunarMonth ? d.lunarMonth.adhika : false;

    function add(ml, en, cat) { out.push([ml, en, cat]); }

    /* ---- Solar-month (Malayalam) rules ---- */
    if (rasi === R.MESHA && date === 1) add('വിഷു', 'Vishu', 'major');
    if (rasi === R.CHINGAM && date === 1) add('ചിങ്ങം ഒന്ന് — കൊല്ലവർഷപ്പിറവി', 'Malayalam New Year (Chingam 1)', 'major');
    if (rasi === R.KARKIDAKAM && date === 1) add('രാമായണ മാസാരംഭം', 'Ramayana Masam begins', 'temple');
    if (rasi === R.VRISCHIKAM && date === 1) add('മണ്ഡലകാലാരംഭം', 'Mandala Kalam begins', 'temple');
    if (rasi === R.VRISCHIKAM && date === 41) add('മണ്ഡലപൂജ', 'Mandala Pooja', 'major');
    if (rasi === R.MAKARAM && date === 1) add('മകരവിളക്ക് / മകര സംക്രാന്തി', 'Makaravilakku / Makara Sankranti', 'major');
    if (rasi === R.THULAM && date === 1) add('തുലാം ഒന്ന്', 'Thulam 1', 'temple');
    if (date === 1) add('സംക്രമം', 'Sankramam (month begins)', 'temple');

    /* ---- Tithi vratas ---- */
    if (tnum === 11) add(shukla ? 'ശുക്ല ഏകാദശി' : 'കൃഷ്ണ ഏകാദശി', 'Ekadashi', 'vrata');
    if (ti === 14) add('പൗർണമി (വെളുത്തവാവ്)', 'Pournami (Full Moon)', 'vrata');
    if (ti === 29) add('അമാവാസി (കറുത്തവാവ്)', 'Amavasi (New Moon)', 'vrata');
    if (tnum === 13) add('പ്രദോഷം', 'Pradosham', 'vrata');
    if (tnum === 4 && !shukla) add('സങ്കടഹര ചതുർത്ഥി', 'Sankatahara Chaturthi', 'vrata');
    if (tnum === 6 && shukla) add('ഷഷ്ഠി വ്രതം', 'Shashti Vratam', 'vrata');

    /* ---- Nakshatra observances ---- */
    if (nak === NAK.THIRUVONAM) add('തിരുവോണം നക്ഷത്രം', 'Thiruvonam Nakshatra', 'temple');
    if (nak === NAK.ROHINI && rasi === R.MEENAM) add('രോഹിണി വ്രതം', 'Rohini Vratam', 'temple');

    /* ---- Solar month + special combinations ---- */
    if (rasi === R.KARKIDAKAM && ti === 29) add('കർക്കടക വാവ് (ബലിതർപ്പണം)', 'Karkidaka Vavu Bali', 'major');
    if (rasi === R.THULAM && ti === 29) add('തുലാം വാവ്', 'Thulam Vavu', 'temple');
    if (rasi === R.DHANU && nak === NAK.THIRUVATHIRA) add('തിരുവാതിര', 'Thiruvathira', 'major');
    if (rasi === R.VRISCHIKAM && tnum === 11 && shukla) add('ഗുരുവായൂർ ഏകാദശി', 'Guruvayur Ekadashi', 'major');
    if (rasi === R.KUMBHAM && nak === NAK.POORAM && ti === 14) add('ആറ്റുകാൽ പൊങ്കാല', 'Attukal Pongala', 'major');
    if (rasi === R.MEENAM && nak === NAK.POORAM) add('മീനഭരണി / പൂരം', 'Meena Pooram', 'temple');
    if (rasi === R.EDAVAM && nak === NAK.UTHRAM && ti === 14) add('തൃശൂർ പൂരം (ഏകദേശം)', 'Thrissur Pooram (approx.)', 'temple');

    /* ---- Lunar (amanta) month rules ----
     * Some observances are reckoned at a moment other than sunrise:
     *   nishita  (midnight)  — Sivarathri, Janmashtami
     *   aparahna (mid-day)   — Durgashtami / Mahanavami / Vijayadashami
     *   pradosha (dusk)      — Deepavali
     */
    var s = d.samples;
    var tiN = s && s.nishita ? s.nishita.tithi : ti;
    var tiA = s && s.aparahna ? s.aparahna.tithi : ti;
    var tiP = s && s.pradosha ? s.pradosha.tithi : ti;
    function tn(x) { return (x % 15) + 1; }
    function isShukla(x) { return x < 15; }

    if (!adhika && lm !== null) {
      if (lm === L.MAGHA && !isShukla(tiN) && tn(tiN) === 14) add('മഹാശിവരാത്രി', 'Maha Sivarathri', 'major');
      if (lm === L.CHAITRA && shukla && tnum === 1) add('ഉഗാദി / ചൈത്ര നവരാത്രി ആരംഭം', 'Ugadi / Chaitra Navratri begins', 'temple');
      if (lm === L.CHAITRA && shukla && tnum === 9) add('ശ്രീരാമനവമി', 'Sree Rama Navami', 'temple');
      if (lm === L.VAISAKHA && shukla && tnum === 15) add('ബുദ്ധ പൂർണിമ', 'Buddha Purnima', 'temple');
      if (lm === L.ASHADHA && shukla && tnum === 15) add('ഗുരു പൂർണിമ', 'Guru Purnima', 'temple');
      if (lm === L.SHRAVANA && !isShukla(tiN) && tn(tiN) === 8) add('ശ്രീകൃഷ്ണ ജയന്തി (അഷ്ടമിരോഹിണി)', 'Sree Krishna Jayanthi', 'major');
      if (lm === L.BHADRAPADA && shukla && tnum === 4) add('വിനായക ചതുർത്ഥി', 'Vinayaka Chaturthi', 'major');
      if (lm === L.ASHWINA && shukla && tnum === 1) add('നവരാത്രി ആരംഭം', 'Navaratri begins', 'temple');
      if (lm === L.ASHWINA && isShukla(tiA) && tn(tiA) === 8) add('ദുർഗാഷ്ടമി', 'Durgashtami', 'major');
      if (lm === L.ASHWINA && isShukla(tiA) && tn(tiA) === 9) add('മഹാനവമി / ആയുധപൂജ', 'Mahanavami / Ayudha Puja', 'major');
      if (lm === L.ASHWINA && isShukla(tiA) && tn(tiA) === 10) add('വിജയദശമി / വിദ്യാരംഭം', 'Vijayadashami / Vidyarambham', 'major');
      if (lm === L.ASHWINA && !shukla && tnum === 14) add('ദീപാവലി (നരക ചതുർദശി)', 'Deepavali', 'major');
      if (lm === L.ASHWINA && !isShukla(tiP) && tn(tiP) === 15) add('ലക്ഷ്മി പൂജ', 'Lakshmi Puja', 'temple');
      if (lm === L.KARTHIKA && shukla && tnum === 15) add('കാർത്തിക പൗർണമി', 'Karthika Pournami', 'temple');
      if (lm === L.PUSHYA && shukla && tnum === 15) add('പൗഷ പൂർണിമ', 'Pausha Purnima', 'temple');
    }

    return out;
  }

  /* ---------------- Entry point ---------------- */

  // days: array of computeDay() records, in chronological order.
  // Returns array of arrays of [ml, en, category] parallel to `days`.
  function annotate(days) {
    var res = days.map(function () { return []; });
    var byDay = {};
    days.forEach(function (d, i) { if (d) byDay[key(d)] = i; });

    function key(d) { return d.greg.y + '-' + d.greg.m + '-' + d.greg.d; }

    days.forEach(function (d, i) {
      if (!d) return;
      res[i] = res[i].concat(perDay(d));

      // fixed Gregorian
      var mm = (d.greg.m < 10 ? '0' : '') + d.greg.m;
      var dd = (d.greg.d < 10 ? '0' : '') + d.greg.d;
      var f = FIXED[mm + '-' + dd];
      if (f) res[i] = res[i].concat(f);
    });

    // Christian moveable feasts (may span two Gregorian years in the window)
    var years = {};
    days.forEach(function (d) { if (d) years[d.greg.y] = true; });
    Object.keys(years).forEach(function (y) {
      var cd = christianDays(parseInt(y, 10));
      days.forEach(function (d, i) {
        if (!d || d.greg.y !== parseInt(y, 10)) return;
        var k = d.greg.m + '-' + d.greg.d;
        if (cd[k]) res[i] = res[i].concat(cd[k]);
      });
    });

    // Onam (needs the full Chingam window)
    markOnam(days, function (d, item) {
      var i = byDay[key(d)];
      if (i !== undefined) res[i].push(item);
    });

    // de-duplicate by English label within a single day
    res = res.map(function (list) {
      var seen = {}, out = [];
      list.forEach(function (it) { if (!seen[it[1]]) { seen[it[1]] = 1; out.push(it); } });
      return out;
    });

    // Some festivals can satisfy their tithi test on two consecutive days
    // (a tithi may straddle two sunrises / aparahnas). Keep only the first.
    var ONCE = {
      'Durgashtami': 1, 'Mahanavami / Ayudha Puja': 1, 'Vijayadashami / Vidyarambham': 1,
      'Maha Sivarathri': 1, 'Deepavali': 1, 'Lakshmi Puja': 1, 'Vinayaka Chaturthi': 1,
      'Sree Krishna Jayanthi': 1, 'Sree Rama Navami': 1, 'Guruvayur Ekadashi': 1,
      'Attukal Pongala': 1, 'Thiruvathira': 1, 'Karkidaka Vavu Bali': 1,
      'Navaratri begins': 1, 'Ugadi / Chaitra Navratri begins': 1
    };
    var lastSeen = {};
    res.forEach(function (list, i) {
      res[i] = list.filter(function (it) {
        if (!ONCE[it[1]]) return true;
        if (lastSeen[it[1]] !== undefined && i - lastSeen[it[1]] < 25) return false;
        lastSeen[it[1]] = i;
        return true;
      });
    });

    return res;
  }

  var api = { annotate: annotate, easterSunday: easterSunday, perDay: perDay };
  root.Festivals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

})(typeof window !== 'undefined' ? window : globalThis);
