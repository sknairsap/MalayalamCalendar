/* =====================================================================
 * verify.js — regression checks against independently published values.
 * Run:  node test/verify.js
 * ===================================================================== */
var path = require('path');
global.window = global;
var P = require(path.join(__dirname, '..', 'www', 'panchang.js'));
var F = require(path.join(__dirname, '..', 'www', 'festivals.js'));

var pass = 0, fail = 0;
function ok(name, got, want, tol) {
  var good = (tol === undefined) ? (got === want) : (Math.abs(got - want) <= tol);
  if (good) { pass++; console.log('  ok   ' + name + '  →  ' + got); }
  else { fail++; console.log('  FAIL ' + name + '  got ' + got + '  want ' + want + (tol ? ' ±' + tol : '')); }
}
function head(s) { console.log('\n' + s); }

var kochi = P.PLACES.filter(function (p) { return p.id === 'ekm'; })[0];

/* ---------- 1. Tropical solar theory: equinoxes & solstices ---------- */
head('Solar theory — equinoxes / solstices (source: IMCCE / USNO)');
function tropicalCross(jdGuess, target) {
  var f = function (x) { return P.norm360(P.sunSidereal(x) + P.ayanamsa(P.jdTT(x))); };
  return P.solveAngle(function (y) { return P.norm360(f(y) - target + 180); }, 180, jdGuess - 5, jdGuess + 5);
}
function minutesApart(jd, iso) {
  return Math.abs(jd - P.jdFromDateUTC(new Date(iso))) * 1440;
}
ok('Vernal equinox 2026 (2026-03-20 14:46 UT)',
   Math.round(minutesApart(tropicalCross(P.julianDay(2026, 3, 20, 0.5), 0), '2026-03-20T14:46:00Z')), 0, 3);
ok('June solstice 2026 (2026-06-21 08:24 UT)',
   Math.round(minutesApart(tropicalCross(P.julianDay(2026, 6, 21, 0.5), 90), '2026-06-21T08:24:00Z')), 0, 3);
ok('Dec solstice 2025 (2025-12-21 15:03 UT)',
   Math.round(minutesApart(tropicalCross(P.julianDay(2025, 12, 21, 0.5), 270), '2025-12-21T15:03:00Z')), 0, 3);

/* ---------- 2. Lunar theory: new & full moons ---------- */
head('Lunar theory — syzygies (source: published lunar phase tables)');
function phase(jdStart, target) {
  var f = function (x) { return P.norm360(P.moonSidereal(x) - P.sunSidereal(x)); };
  for (var x = jdStart; x < jdStart + 35; x += 0.25) {
    var ga = ((f(x) - target + 540) % 360) - 180, gb = ((f(x + 0.25) - target + 540) % 360) - 180;
    if (ga < 0 && gb >= 0) return P.solveAngle(function (y) { return P.norm360(f(y) - target + 180); }, 180, x, x + 0.25);
  }
  return null;
}
ok('Full moon 2026-01-03 10:03 UT',
   Math.round(minutesApart(phase(P.julianDay(2026, 1, 1, 0), 180), '2026-01-03T10:03:00Z')), 0, 3);
ok('New moon 2026-01-18 19:52 UT',
   Math.round(minutesApart(phase(P.julianDay(2026, 1, 1, 0), 0), '2026-01-18T19:52:00Z')), 0, 3);
ok('New moon 2026-02-17 12:01 UT (annular eclipse)',
   Math.round(minutesApart(phase(P.julianDay(2026, 1, 30, 0), 0), '2026-02-17T12:01:00Z')), 0, 3);
ok('Full moon 2026-03-03 11:38 UT (total lunar eclipse)',
   Math.round(minutesApart(phase(P.julianDay(2026, 2, 20, 0), 180), '2026-03-03T11:38:00Z')), 0, 3);

/* ---------- 3. Sidereal / ayanamsa: sankranti moments ---------- */
head('Sidereal (Lahiri) — sankranti moments (source: drikpanchang.com)');
function sankranti(y, m, d) { return P.lastSankranti(P.localMidnightJD(y, m, d, 5.5) + 0.5).jd; }
ok('Simha sankranti 2025 (02:00 IST, 17 Aug)',
   Math.round(minutesApart(sankranti(2025, 8, 25), '2025-08-16T20:30:00Z')), 0, 4);
ok('Mesha sankranti 2026 (09:39 IST, 14 Apr)',
   Math.round(minutesApart(sankranti(2026, 4, 25), '2026-04-14T04:09:00Z')), 0, 4);

/* ---------- 4. Sunrise / sunset ---------- */
head('Sunrise / sunset for Kochi');
var d1 = P.computeDay(2025, 8, 17, kochi);
ok('Kochi sunrise 17 Aug 2025 (~06:16 IST)', P.fmtTimeFromJD(d1.sunrise, 5.5), '6:16 AM');
ok('Kochi sunset  17 Aug 2025 (~18:42 IST)', P.fmtTimeFromJD(d1.sunset, 5.5), '6:42 PM');

/* ---------- 5. Malayalam (Kollavarsham) dates ---------- */
head('Kollavarsham dates — Kerala aparahna rule');
function mal(y, m, d) {
  var c = P.computeDay(y, m, d, kochi);
  return c.malayalam.masam[1] + ' ' + c.malayalam.date + ' ME' + c.malayalam.kollam;
}
ok('17 Aug 2025 = Chingam 1, ME 1201', mal(2025, 8, 17), 'Chingam 1 ME1201');
ok('16 Aug 2025 = Karkidakam 31, ME 1200', mal(2025, 8, 16), 'Karkidakam 31 ME1200');
ok('14 Apr 2026 = Medam 1, ME 1201 (Vishu)', mal(2026, 4, 14), 'Medam 1 ME1201');
ok('15 Jan 2026 = Makaram 1, ME 1201', mal(2026, 1, 15), 'Makaram 1 ME1201');
ok('1 Jan 2026 stays in Dhanu, ME 1201', mal(2026, 1, 1), 'Dhanu 17 ME1201');
ok('17 Aug 2026 = Chingam 1, ME 1202', mal(2026, 8, 17), 'Chingam 1 ME1202');
ok('5 Sep 2025 = Chingam 20 (Thiruvonam)', mal(2025, 9, 5), 'Chingam 20 ME1201');

/* ---------- 6. Nakshatra at sunrise ---------- */
head('Nakshatra at sunrise');
function nak(y, m, d) { return P.computeDay(y, m, d, kochi).nakshatra.name[1]; }
ok('5 Sep 2025 Thiruvonam (Onam 2025)', nak(2025, 9, 5), 'Thiruvonam');
ok('26 Aug 2026 Thiruvonam (Onam 2026)', nak(2026, 8, 26), 'Thiruvonam');
ok('17 Aug 2026 Chithira', nak(2026, 8, 17), 'Chithira');

/* ---------- 7. Festival dates ---------- */
head('Festival dates (source: published Kerala festival calendars)');
function festivalDate(y, m, label) {
  var days = [], dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  for (var off = -20; off < dim + 20; off++) {
    var dt = new Date(Date.UTC(y, m - 1, 1 + off));
    days.push(P.computeDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), kochi));
  }
  var ann = F.annotate(days);
  for (var i = 0; i < days.length; i++) {
    if (days[i].greg.m !== m || days[i].greg.y !== y) continue;
    for (var j = 0; j < ann[i].length; j++) if (ann[i][j][1] === label) return days[i].greg.d;
  }
  return null;
}
ok('Vishu 2026 = 14 April', festivalDate(2026, 4, 'Vishu'), 14);
ok('Thiruvonam 2025 = 5 September', festivalDate(2025, 9, 'Thiruvonam (Onam)'), 5);
ok('Thiruvonam 2026 = 26 August', festivalDate(2026, 8, 'Thiruvonam (Onam)'), 26);
ok('Atham 2026 = 17 August', festivalDate(2026, 8, 'Atham (Onam begins)'), 17);
ok('Maha Sivarathri 2026 = 15 February', festivalDate(2026, 2, 'Maha Sivarathri'), 15);
ok('Makaravilakku 2026 = 15 January', festivalDate(2026, 1, 'Makaravilakku / Makara Sankranti'), 15);
ok('Good Friday 2026 = 3 April', festivalDate(2026, 4, 'Good Friday'), 3);
ok('Easter 2026 = 5 April', festivalDate(2026, 4, 'Easter Sunday'), 5);
ok('Malayalam New Year 2026 = 17 August', festivalDate(2026, 8, 'Malayalam New Year (Chingam 1)'), 17);

/* ---------- 8. Internal consistency ---------- */
head('Internal consistency — 3 years of continuous Malayalam dates');
var prev = null, breaks = 0, maxDate = 0;
for (var i = 0; i < 1100; i++) {
  var dt = new Date(Date.UTC(2025, 0, 1 + i));
  var c = P.computeDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), kochi);
  var md = c.malayalam.date;
  maxDate = Math.max(maxDate, md);
  if (prev !== null && md !== prev + 1 && md !== 1) breaks++;
  prev = md;
}
ok('no gaps in the Malayalam day sequence', breaks, 0);
ok('longest Malayalam month is 30–32 days', maxDate <= 32 && maxDate >= 30, true);

/* ---------- 9. Moon phase and quarters ---------- */
head('Moon — phase and quarter instants');
var lun = P.lunation(P.julianDay(2026, 7, 26, 0.5));
ok('new moon of the July 2026 lunation (14 Jul 09:43 UT)',
   Math.round(minutesApart(lun.newMoon, '2026-07-14T09:43:00Z')), 0, 3);
ok('full moon of the July 2026 lunation (29 Jul 14:36 UT)',
   Math.round(minutesApart(lun.full, '2026-07-29T14:36:00Z')), 0, 3);
ok('lunation length is 29–30 days', lun.length > 29 && lun.length < 30.1, true);
ok('elongation at first quarter is 90°',
   Math.round(P.norm360(P.moonSidereal(lun.firstQuarter) - P.sunSidereal(lun.firstQuarter))), 90);
ok('elongation at last quarter is 270°',
   Math.round(P.norm360(P.moonSidereal(lun.lastQuarter) - P.sunSidereal(lun.lastQuarter))), 270);

var phFull = P.moonPhase(lun.full);
ok('Moon is ~100% lit at full moon', Math.round(phFull.illumination * 100), 100);
ok('Moon is ~0% lit at new moon', Math.round(P.moonPhase(lun.newMoon + 0.001).illumination * 100), 0);

/* ---------- 10. Moon distance and rise/set ---------- */
head('Moon — distance and rise/set');
var dmin = 1e9, dmax = 0;
for (var q = 0; q < 400; q += 0.25) {
  var dd = P.moonEquatorial(P.julianDay(2026, 1, 1, 0) + q).dist;
  if (dd < dmin) dmin = dd;
  if (dd > dmax) dmax = dd;
}
ok('perigee distance in 2026 is 356 000–370 000 km', dmin > 356000 && dmin < 370000, true);
ok('apogee distance in 2026 is 404 000–407 000 km', dmax > 404000 && dmax < 407000, true);

// The full moon rises around sunset by definition (opposite the Sun).
var fullDate = P.jdToDateUTC(lun.full + 5.5 / 24);
var fd = P.computeDay(fullDate.getUTCFullYear(), fullDate.getUTCMonth() + 1, fullDate.getUTCDate(), kochi);
var frs = P.moonRiseSet(fd.jdMidnight, kochi);
ok('full moon rises within 70 min of sunset',
   Math.round(Math.abs(frs.rise - fd.sunset) * 1440), 0, 70);

/* ---------- 11. Eclipses ---------- */
head('Eclipses 2024–2027 (source: published eclipse catalogue)');
var ecl = P.eclipsesBetween(P.julianDay(2024, 1, 1, 0), P.julianDay(2027, 12, 31, 0));
var EXPECTED = [
  ['2024-03-25', 'Penumbral Lunar Eclipse'], ['2024-04-08', 'Total Solar Eclipse'],
  ['2024-09-18', 'Partial Lunar Eclipse'],   ['2024-10-02', 'Annular Solar Eclipse'],
  ['2025-03-14', 'Total Lunar Eclipse'],     ['2025-03-29', 'Partial Solar Eclipse'],
  ['2025-09-07', 'Total Lunar Eclipse'],     ['2025-09-21', 'Partial Solar Eclipse'],
  ['2026-02-17', 'Annular Solar Eclipse'],   ['2026-03-03', 'Total Lunar Eclipse'],
  ['2026-08-12', 'Total Solar Eclipse'],     ['2026-08-28', 'Partial Lunar Eclipse'],
  ['2027-02-06', 'Annular Solar Eclipse'],   ['2027-02-20', 'Penumbral Lunar Eclipse'],
  ['2027-07-18', 'Penumbral Lunar Eclipse'], ['2027-08-02', 'Total Solar Eclipse'],
  ['2027-08-17', 'Penumbral Lunar Eclipse']
];
ok('eclipse count 2024–2027', ecl.length, EXPECTED.length);
var eclOK = 0;
EXPECTED.forEach(function (want, i) {
  var got = ecl[i];
  if (got && P.jdToDateUTC(got.jd).toISOString().slice(0, 10) === want[0] && got.type[1] === want[1]) eclOK++;
});
ok('every eclipse date and type matches the catalogue', eclOK, EXPECTED.length);

/* ---------- 12. Star (nakshatra) birthdays ---------- */
head('Star birthdays');
var tsr = P.PLACES.filter(function (p) { return p.id === 'tsr'; })[0];
// Revathi (26) born in Vrischikam (rasi 7)
var sb = P.starBirthdays(26, 7, P.localMidnightJD(2026, 7, 27, 5.5), 4, tsr);
ok('next Revathi-in-Vrischikam after Jul 2026 is 21 Nov 2026',
   sb[0].y + '-' + sb[0].m + '-' + sb[0].d, '2026-11-21');
ok('...and it is Vrischikam 5', sb[0].malDate, 5);
ok('four occurrences found in different years',
   new Set(sb.map(function (x) { return x.y; })).size >= 3, true);

// That day is the skipped-nakshatra case: Revathi never runs at a sunrise.
ok('21 Nov 2026 does not have Revathi at sunrise (nakshatra is skipped)',
   P.computeDay(2026, 11, 21, tsr).nakshatra.index !== 26, true);
ok('...but the day still carries Revathi', P.dayCarriesNakshatra(
   P.localDayNumber(P.localMidnightJD(2026, 11, 21, 5.5) + 0.25, 5.5), tsr, 26), true);

// Consecutive-day de-duplication: a >24h nakshatra must yield one birthday only.
var sb2 = P.starBirthdays(23, 10, P.localMidnightJD(2027, 6, 1, 5.5), 4, kochi);
var consecutive = 0;
for (var z = 1; z < sb2.length; z++) if (sb2[z].dayNum - sb2[z - 1].dayNum === 1) consecutive++;
ok('no two consecutive days are both returned', consecutive, 0);

// Star birthdays recur roughly once a Malayalam year, drifting ~11 days.
var gaps = [];
for (var g = 1; g < sb.length; g++) gaps.push(sb[g].dayNum - sb[g - 1].dayNum);
ok('gaps between star birthdays are 340–390 days',
   gaps.every(function (x) { return x > 340 && x < 390; }), true);

/* ---------- summary ---------- */
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
