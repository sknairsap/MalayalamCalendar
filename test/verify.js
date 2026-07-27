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

/* ---------- summary ---------- */
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
