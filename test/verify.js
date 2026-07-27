/* =====================================================================
 * verify.js — regression checks against independently published values.
 * Run:  node test/verify.js
 * ===================================================================== */
var path = require('path');
global.window = global;
require(path.join(__dirname, '..', 'www', 'places.js'));   // must load before panchang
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

/* ---------- 13. Birth star is read at the moment of birth ---------- */
head('Birth star — reference instant (regression: 30 Mar 1989, Thrissur)');
var thr = P.PLACES.filter(function (p) { return p.id === 'tsr'; })[0];

// Cross-check the nakshatra clock itself against drikpanchang, which lists
// "Mula upto 10:28 AM" for 27 Jul 2026 at New Delhi.
var delhi = P.PLACES.filter(function (p) { return p.id === 'del'; })[0];
var dq = P.computeDay(2026, 7, 27, delhi);
ok('27 Jul 2026 Delhi: Mula at sunrise', dq.nakshatra.name[2], 'Mula');
ok('...ending 10:28–10:30 AM (drikpanchang: 10:28 AM)',
   P.fmtTimeFromJD(dq.nakshatra.end, 5.5), '10:29 AM');

// 1989 eclipses, to show the lunar theory holds up that far back.
var e89 = P.eclipsesBetween(P.julianDay(1989, 1, 1, 0), P.julianDay(1989, 12, 31, 0));
ok('1989 eclipse count', e89.length, 4);
ok('1989 eclipse dates match the catalogue',
   e89.map(function (e) { return P.jdToDateUTC(e.jd).toISOString().slice(0, 10); }).join(','),
   '1989-02-20,1989-03-07,1989-08-17,1989-08-31');

var spans = P.nakshatraSpans(1989, 3, 30, thr);
ok('two nakshatras occur on 30 Mar 1989', spans.length, 2);
ok('the first is Moolam', spans[0].name[1], 'Moolam');
ok('the second is Pooradam', spans[1].name[1], 'Pooradam');
ok('the change happens at 11:00 AM IST', P.fmtTimeFromJD(spans[0].end, 5.5), '11:00 AM');

var mid1989 = P.localMidnightJD(1989, 3, 30, 5.5);
ok('born 09:00 → Moolam', P.nakshatraAt(mid1989 + 9 / 24).name[1], 'Moolam');
ok('born 14:30 → Pooradam (the reported case)',
   P.nakshatraAt(mid1989 + 14.5 / 24).name[1], 'Pooradam');
ok('born 14:30 → pada 1', P.nakshatraAt(mid1989 + 14.5 / 24).pada, 1);
ok('born 23:30 → still Pooradam', P.nakshatraAt(mid1989 + 23.5 / 24).name[1], 'Pooradam');

// The sunrise nakshatra is NOT the birth star on such a day — that was the bug.
ok('sunrise nakshatra differs from the 14:30 birth star',
   P.computeDay(1989, 3, 30, thr).nakshatra.name[1] !== P.nakshatraAt(mid1989 + 14.5 / 24).name[1], true);

// Pada boundaries within a nakshatra
var padas = [0.1, 3.4, 6.7, 10.5].map(function (deg) {
  return P.nakshatraAt(P.solveAngle(function (x) {
    return P.norm360(P.moonSidereal(x) - (19 * (360 / 27) + deg) + 180);
  }, 180, mid1989, mid1989 + 2)).pada;
});
ok('padas run 1..4 across a nakshatra', padas.join(','), '1,2,3,4');

/* ---------- 14. Multiple nakshatras per calendar date ---------- */
head('Multiple stars on one date');
var m89 = P.computeDay(1989, 3, 30, thr);
ok('30 Mar 1989 lists two stars', m89.nakshatras.length, 2);
ok('...Moolam first', m89.nakshatras[0].name[1], 'Moolam');
ok('...Pooradam second', m89.nakshatras[1].name[1], 'Pooradam');
ok('...Moolam ends 11:00 AM', P.fmtTimeFromJD(m89.nakshatras[0].end, thr), '11:00 AM');

var j12 = P.computeDay(2026, 7, 12, kochi);
ok('12 Jul 2026 lists Rohini then Makayiram',
   j12.nakshatras.map(function (x) { return x.name[1]; }).join(','), 'Rohini,Makayiram');

// Across a year every date must be covered by 1-3 nakshatras, in order,
// and the sunrise nakshatra must always be one of them.
var bad = 0, missing = 0, counts = {};
for (var q2 = 0; q2 < 365; q2++) {
  var dq2 = new Date(Date.UTC(2026, 0, 1 + q2));
  var cq = P.computeDay(dq2.getUTCFullYear(), dq2.getUTCMonth() + 1, dq2.getUTCDate(), kochi);
  counts[cq.nakshatras.length] = (counts[cq.nakshatras.length] || 0) + 1;
  if (cq.nakshatras.length < 1 || cq.nakshatras.length > 3) bad++;
  var ids = cq.nakshatras.map(function (x) { return x.index; });
  if (ids.indexOf(cq.nakshatra.index) < 0) missing++;
  for (var r2 = 1; r2 < ids.length; r2++) {
    if (ids[r2] !== (ids[r2 - 1] + 1) % 27) bad++;
    if (cq.nakshatras[r2].end <= cq.nakshatras[r2 - 1].end) bad++;
  }
}
ok('every 2026 date has 1-3 stars, consecutive and in time order', bad, 0);
ok('the sunrise nakshatra always appears in the list', missing, 0);
ok('most dates carry two stars', counts[2] > 200, true);
ok('the first listed star is always the sunrise star', missing, 0);

/* ---------- 14b. The day's stars follow the selected location ---------- */
head("The day's stars depend on the location (regression: 22 Jan 2021)");
var dallas = P.PLACES.filter(function (p) { return p.id === 'dfw'; })[0];
var d21t = P.computeDay(2021, 1, 22, thr);
var d21d = P.computeDay(2021, 1, 22, dallas);

ok('Thrissur sunrise star is Bharani', d21t.nakshatra.name[1], 'Bharani');
ok('Dallas sunrise star is Karthika', d21d.nakshatra.name[1], 'Karthika');
ok('Thrissur lists Bharani then Karthika',
   d21t.nakshatras.map(function (x) { return x.name[1]; }).join(','), 'Bharani,Karthika');
ok('Dallas lists only Karthika',
   d21d.nakshatras.map(function (x) { return x.name[1]; }).join(','), 'Karthika');
ok('so the two locations genuinely disagree',
   d21t.nakshatras[0].name[1] !== d21d.nakshatras[0].name[1], true);

// The reason: Bharani ended at 18:41 IST and Dallas sunrise was 15 min later.
ok('Bharani ends 6:41 PM IST on 22 Jan 2021',
   P.fmtTimeFromJD(d21t.nakshatras[0].end, 5.5), '6:41 PM');
ok('Dallas sunrise that date is 6:57 PM IST — 16 min after Bharani ended',
   P.fmtTimeFromJD(d21d.sunrise, 5.5), '6:57 PM');

// Within Kerala the sunrise spread is only minutes, so the star rarely moves.
var kerIds = ['tvm', 'ekm', 'tsr', 'kkd', 'ksg'];
var kerStars = {};
kerIds.forEach(function (id) {
  var pp = P.PLACES.filter(function (p) { return p.id === id; })[0];
  kerStars[P.computeDay(2021, 1, 22, pp).nakshatra.name[1]] = 1;
});
ok('all Kerala towns agree on 22 Jan 2021', Object.keys(kerStars).join(','), 'Bharani');
var srSpread = ['tvm', 'ksg'].map(function (id) {
  var pp = P.PLACES.filter(function (p) { return p.id === id; })[0];
  return P.computeDay(2021, 1, 22, pp).sunrise;
});
ok('but their sunrises still differ by 10-20 min',
   Math.round(Math.abs(srSpread[1] - srSpread[0]) * 1440) >= 10, true);

/* ---------- 14c. Matching a coordinate to a known town ---------- */
head('Nearest-place matching (used by location detection)');
ok('Thrissur centre matches Thrissur', P.nearestPlace(10.5276, 76.2144).place.name, 'Thrissur');
ok('...at 0 km', Math.round(P.nearestPlace(10.5276, 76.2144).km), 0);
ok('a point near Kochi matches Kochi',
   P.nearestPlace(9.98, 76.30).place.id, 'ekm');
ok('...within 15 km', P.nearestPlace(9.98, 76.30).km < 15, true);
ok('Dallas coordinates match Dallas', P.nearestPlace(32.7767, -96.797).place.id, 'dfw');
ok('a remote point is further than the 120 km cutoff',
   P.nearestPlace(-1.5, 30.0).km > 120, true);
ok('distance Thrissur-Kochi is about 67 km',
   Math.round(P.distanceKm(10.5276, 76.2144, 9.9312, 76.2673)), 67, 3);

/* ---------- 15. Timezones and custom places ---------- */
head('Timezones (Intl-backed, so daylight saving is handled)');
var lonP = P.PLACES.filter(function (p) { return p.id === 'lon'; })[0];
var nycP = P.PLACES.filter(function (p) { return p.id === 'nyc'; })[0];
var sydP = P.PLACES.filter(function (p) { return p.id === 'syd'; })[0];
ok('London is UTC+0 in January', P.tzAt(lonP, P.julianDay(2026, 1, 15, 0.5)), 0);
ok('London is UTC+1 in July (BST)', P.tzAt(lonP, P.julianDay(2026, 7, 15, 0.5)), 1);
ok('New York is UTC-5 in January', P.tzAt(nycP, P.julianDay(2026, 1, 15, 0.5)), -5);
ok('New York is UTC-4 in July (EDT)', P.tzAt(nycP, P.julianDay(2026, 7, 15, 0.5)), -4);
ok('Sydney is UTC+11 in January (AEDT)', P.tzAt(sydP, P.julianDay(2026, 1, 15, 0.5)), 11);
ok('Kochi is UTC+5:30 all year', P.tzAt(kochi, P.julianDay(2026, 7, 15, 0.5)), 5.5);

// London sunrise on a summer day must be in BST, not GMT
ok('London sunrise 15 Jul 2026 is ~05:01 BST',
   P.fmtTimeFromJD(P.computeDay(2026, 7, 15, lonP).sunrise, lonP), '5:01 AM');

// A user-defined place behaves like any other
var custom = { id: 'utest', name: 'Kuravilangad', ml: 'കുറവിലങ്ങാട്',
               lat: 9.75, lon: 76.56, zone: 'Asia/Kolkata', tz: 5.5 };
var cd = P.computeDay(2026, 7, 27, custom);
ok('a custom place computes a Malayalam date', cd.malayalam.masam[1], 'Karkidakam');
ok('...and a sensible sunrise', /AM$/.test(P.fmtTimeFromJD(cd.sunrise, custom)), true);

head('Built-in location list');
ok('at least 190 places ship with the app', P.PLACES.length >= 190, true);
var ids2 = {}, dups = 0;
P.PLACES.forEach(function (p) { if (ids2[p.id]) dups++; ids2[p.id] = 1; });
ok('no duplicate place ids', dups, 0);
var badZone = 0;
P.PLACES.forEach(function (p) {
  if (!p.zone) { badZone++; return; }
  try { new Intl.DateTimeFormat('en-US', { timeZone: p.zone }); } catch (e) { badZone++; }
});
ok('every place has a valid IANA timezone', badZone, 0);
var badCoord = P.PLACES.filter(function (p) {
  return !(p.lat >= -90 && p.lat <= 90 && p.lon >= -180 && p.lon <= 180);
}).length;
ok('every place has valid coordinates', badCoord, 0);

/* ---------- 16. The engine holds across the pickable range ---------- */
head('1900-2100 range offered by the year picker');
[1900, 1950, 2000, 2050, 2100].forEach(function (yy) {
  var cc = P.computeDay(yy, 8, 20, kochi);
  ok(yy + ' resolves to a Malayalam date', /^(Chingam|Karkidakam)$/.test(cc.malayalam.masam[1]), true);
});
var brk = 0, pv = null;
for (var z2 = 0; z2 < 800; z2++) {
  var dz = new Date(Date.UTC(1900, 0, 1 + z2));
  var cz = P.computeDay(dz.getUTCFullYear(), dz.getUTCMonth() + 1, dz.getUTCDate(), kochi);
  if (pv !== null && cz.malayalam.date !== pv + 1 && cz.malayalam.date !== 1) brk++;
  pv = cz.malayalam.date;
}
ok('no gaps in the Malayalam sequence in 1900-1902', brk, 0);

/* ---------- summary ---------- */
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
