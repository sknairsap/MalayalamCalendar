/* =====================================================================
 * panchang.js — Offline Drik (sidereal / Lahiri) Panchangam engine
 * for the Malayalam (Kollavarsham) calendar.
 *
 * No network, no API keys. All astronomy computed on device.
 *
 * References:
 *   Jean Meeus, "Astronomical Algorithms", 2nd ed.
 *     ch. 25 (Solar coordinates), ch. 47 (Position of the Moon),
 *     ch. 22 (Nutation), ch. 15 (Rising/Setting).
 *   Lahiri (Chitrapaksha) ayanamsa — Indian Astronomical Ephemeris.
 *   Kerala month-start rule: aparahna (4th of 5 equal day-parts).
 * ===================================================================== */
(function (root) {
  'use strict';

  var DEG = Math.PI / 180;
  var RAD = 180 / Math.PI;

  function sin(d) { return Math.sin(d * DEG); }
  function cos(d) { return Math.cos(d * DEG); }
  function tan(d) { return Math.tan(d * DEG); }
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  function norm180(x) { x = norm360(x); return x > 180 ? x - 360 : x; }

  /* ---------------- Julian Day ---------------- */

  // y, m, d are UTC calendar values; d may be fractional.
  function julianDay(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);           // Gregorian
    return Math.floor(365.25 * (y + 4716)) +
           Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function jdFromDateUTC(dt) {
    return julianDay(
      dt.getUTCFullYear(), dt.getUTCMonth() + 1,
      dt.getUTCDate() + (dt.getUTCHours() + dt.getUTCMinutes() / 60 +
        dt.getUTCSeconds() / 3600) / 24
    );
  }

  function jdToDateUTC(jd) {
    return new Date((jd - 2440587.5) * 86400000);
  }

  // Approximate Delta-T (TT - UT) in seconds. Espenak/Meeus polynomials.
  function deltaT(jd) {
    var y = 2000 + (jd - 2451545.0) / 365.2425;
    var t, u;
    if (y >= 2005 && y < 2050) { t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
    if (y >= 1986 && y < 2005) {
      t = y - 2000;
      return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t +
             0.000651814 * Math.pow(t, 4) + 0.00002373599 * Math.pow(t, 5);
    }
    if (y >= 1961 && y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718; }
    if (y >= 1941 && y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t * t * t / 2547; }
    if (y >= 1920 && y < 1941) { t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t * t * t; }
    if (y >= 1900 && y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t * t * t - 0.000197 * Math.pow(t, 4); }
    if (y >= 1860 && y < 1900) { t = y - 1860; return 7.62 + 0.5737 * t - 0.251754 * t * t + 0.01680668 * t * t * t - 0.0004473624 * Math.pow(t, 4) + t * t * t * t * t / 233174; }
    if (y >= 2050 && y < 2150) { u = (y - 1820) / 100; return -20 + 32 * u * u - 0.5628 * (2150 - y); }
    u = (y - 1820) / 100;
    return -20 + 32 * u * u;
  }

  function jdTT(jdUT) { return jdUT + deltaT(jdUT) / 86400; }

  /* ---------------- Nutation & obliquity ---------------- */

  function nutation(T) {
    var Om = 125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000;
    var Ls = 280.4665 + 36000.7698 * T;
    var Lm = 218.3165 + 481267.8813 * T;
    var dpsi = (-17.20 * sin(Om) - 1.32 * sin(2 * Ls) - 0.23 * sin(2 * Lm) + 0.21 * sin(2 * Om)) / 3600;
    var deps = (9.20 * cos(Om) + 0.57 * cos(2 * Ls) + 0.10 * cos(2 * Lm) - 0.09 * cos(2 * Om)) / 3600;
    return { dpsi: dpsi, deps: deps, omega: Om };
  }

  function meanObliquity(T) {
    var U = T / 100;
    return 23.43929111 - (4680.93 * U + 1.55 * U * U - 1999.25 * Math.pow(U, 3) -
      51.38 * Math.pow(U, 4) - 249.67 * Math.pow(U, 5) - 39.05 * Math.pow(U, 6) +
      7.12 * Math.pow(U, 7) + 27.87 * Math.pow(U, 8) + 5.79 * Math.pow(U, 9) +
      2.45 * Math.pow(U, 10)) / 3600;
  }

  /* ---------------- Sun (VSOP87D, Meeus Appendix III) ----------------
   * Earth heliocentric longitude / radius vector, truncated to ~1 arcsec.
   * Each row is [A, B, C]; series value = SUM A*cos(B + C*tau).
   * ------------------------------------------------------------------ */

  var EARTH_L0 = [
    [175347046,0,0],[3341656,4.6692568,6283.07585],[34894,4.6261,12566.1517],
    [3497,2.7441,5753.3849],[3418,2.8289,3.5231],[3136,3.6277,77713.7715],
    [2676,4.4181,7860.4194],[2343,6.1352,3930.2097],[1324,0.7425,11506.7698],
    [1273,2.0371,529.691],[1199,1.1096,1577.3435],[990,5.233,5884.927],
    [902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],
    [753,2.533,5507.553],[505,4.583,18849.228],[492,4.205,775.523],
    [357,2.92,0.067],[317,5.849,11790.629],[284,1.899,796.298],
    [271,0.315,10977.079],[243,0.345,5486.778],[206,4.806,2544.314],
    [205,1.869,5573.143],[202,2.458,6069.777],[156,0.833,213.299],
    [132,3.411,2942.463],[126,1.083,20.775],[115,0.645,0.98],
    [103,0.636,4694.003],[102,0.976,15720.839],[102,4.267,7.114],
    [99,6.21,2146.17],[98,0.68,155.42],[86,5.98,161000.69],
    [85,1.30,6275.96],[85,3.67,71430.70],[80,1.81,17260.15],
    [79,3.04,12036.46],[75,1.76,5088.63],[74,3.50,3154.69],
    [74,4.68,801.82],[70,0.83,9437.76],[62,3.98,8827.39],
    [61,1.82,7084.90],[57,2.78,6286.60],[56,4.39,14143.50],
    [56,3.47,6279.55],[52,0.19,12139.55],[52,1.33,1748.02],
    [51,0.28,5856.48],[49,0.49,1194.45],[41,5.37,8429.24],
    [41,2.40,19651.05],[39,6.17,10447.39],[37,6.04,10213.29],
    [37,2.57,1059.38],[36,1.71,2352.87],[36,1.78,6812.77],
    [33,0.59,17789.85],[30,0.44,83996.85],[30,2.74,1349.87],[25,3.16,4690.48]
  ];
  var EARTH_L1 = [
    [628331966747,0,0],[206059,2.678235,6283.07585],[4303,2.6351,12566.1517],
    [425,1.59,3.523],[119,5.796,26.298],[109,2.966,1577.344],
    [93,2.59,18849.23],[72,1.14,529.69],[68,1.87,398.15],
    [67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42],
    [45,0.40,796.30],[36,0.47,775.52],[29,2.65,7.11],
    [21,5.34,0.98],[19,1.85,5486.78],[19,4.97,213.30],
    [17,2.99,6275.96],[16,0.03,2544.31],[16,1.43,2146.17],
    [15,1.21,10977.08],[12,2.83,1748.02],[12,3.26,5088.63],
    [12,5.27,1194.45],[12,2.08,4694.00],[11,0.77,553.57],
    [10,1.30,6286.60],[10,4.24,1349.87],[9,2.70,242.73],
    [9,5.64,951.72],[8,5.30,2352.87],[6,2.65,9437.76],[6,4.67,4690.48]
  ];
  var EARTH_L2 = [
    [52919,0,0],[8720,1.0721,6283.0758],[309,0.867,12566.152],
    [27,0.05,3.52],[16,5.19,26.30],[16,3.68,155.42],[10,0.76,18849.23],
    [9,2.06,77713.77],[7,0.83,775.52],[5,4.66,1577.34],[4,1.03,7.11],
    [4,3.44,5573.14],[3,5.14,796.30],[3,6.05,5507.55],[3,1.19,242.73],
    [3,6.12,529.69],[3,0.31,398.15],[3,2.28,553.57],[2,4.38,5223.69],
    [2,3.75,0.98]
  ];
  var EARTH_L3 = [
    [289,5.844,6283.076],[35,0,0],[17,5.49,12566.15],[3,5.20,155.42],
    [1,4.72,3.52],[1,5.30,18849.23],[1,5.97,242.73]
  ];
  var EARTH_L4 = [[114,3.142,0],[8,4.13,6283.08],[1,3.84,12566.15]];
  var EARTH_L5 = [[1,3.14,0]];

  var EARTH_R0 = [
    [100013989,0,0],[1670700,3.0984635,6283.07585],[13956,3.05525,12566.1517],
    [3084,5.1985,77713.7715],[1628,1.1739,5753.3849],[1576,2.8469,7860.4194],
    [925,5.453,11506.770],[542,4.564,3930.210],[472,3.661,5884.927],
    [346,0.964,5507.553],[329,5.900,5223.694],[307,0.299,5573.143],
    [243,4.273,11790.629],[212,5.847,1577.344],[186,5.022,10977.079],
    [175,3.012,18849.228],[110,5.055,5486.778],[98,0.89,6069.78],
    [86,5.69,15720.84],[86,1.27,161000.69],[65,0.27,17260.15],
    [63,0.92,529.69],[57,2.01,83996.85],[56,5.24,71430.70],
    [49,3.25,2544.31],[47,2.58,775.52],[45,5.54,9437.76],
    [43,6.01,6275.96],[39,5.36,4694.00],[38,2.39,8827.39],
    [37,0.83,19651.05],[37,4.90,12139.55],[36,1.67,12036.46],
    [35,1.84,2942.46],[33,0.24,7084.90],[32,0.18,5088.63],
    [32,1.78,398.15],[28,1.21,6286.60],[28,1.90,6279.55],[26,4.59,10447.39]
  ];
  var EARTH_R1 = [
    [103019,1.107490,6283.075850],[1721,1.0644,12566.1517],[702,3.142,0],
    [32,1.02,18849.23],[31,2.84,5507.55],[25,1.32,5223.69],
    [18,1.42,1577.34],[10,5.91,10977.08],[9,1.42,6275.96],[9,0.27,5486.78]
  ];
  var EARTH_R2 = [
    [4359,5.7846,6283.0758],[124,5.579,12566.152],[12,3.14,0],
    [9,3.63,77713.77],[6,1.87,5573.14],[3,5.47,18849.23]
  ];
  var EARTH_R3 = [[145,4.273,6283.076],[7,3.92,12566.15]];
  var EARTH_R4 = [[4,2.56,6283.08]];

  var EARTH_B0 = [
    [280,3.199,84334.662],[102,5.422,5507.553],[80,3.88,5223.69],
    [44,3.70,2352.87],[32,4.00,1577.34]
  ];
  var EARTH_B1 = [[9,3.90,5507.55],[6,1.73,5223.69]];

  function vsopSum(terms, tau) {
    var s = 0;
    for (var i = 0; i < terms.length; i++) s += terms[i][0] * Math.cos(terms[i][1] + terms[i][2] * tau);
    return s;
  }
  function vsopSeries(sets, tau) {
    var v = 0, p = 1;
    for (var i = 0; i < sets.length; i++) { v += vsopSum(sets[i], tau) * p; p *= tau; }
    return v / 1e8;
  }

  // Apparent geocentric longitude of the Sun (deg), tropical (equinox of date).
  // Accuracy ~1 arcsecond.
  function sunLongitude(jdtt) {
    var tau = (jdtt - 2451545.0) / 365250;
    var T = (jdtt - 2451545.0) / 36525;

    var L = vsopSeries([EARTH_L0, EARTH_L1, EARTH_L2, EARTH_L3, EARTH_L4, EARTH_L5], tau) * RAD;
    var B = vsopSeries([EARTH_B0, EARTH_B1], tau) * RAD;
    var R = vsopSeries([EARTH_R0, EARTH_R1, EARTH_R2, EARTH_R3, EARTH_R4], tau);

    // Geocentric (Sun as seen from Earth)
    var theta = norm360(L + 180);
    // VSOP87 dynamical ecliptic -> FK5
    var Lp = theta - 1.397 * T - 0.00031 * T * T;
    theta += -0.09033 / 3600;
    // (latitude correction omitted — Sun's ecliptic latitude < 1", irrelevant here)

    var nut = nutation(T);
    var aberration = -20.4898 / (3600 * R);
    return norm360(theta + nut.dpsi + aberration);
  }

  function sunRadiusVector(jdtt) {
    return vsopSeries([EARTH_R0, EARTH_R1, EARTH_R2, EARTH_R3, EARTH_R4],
      (jdtt - 2451545.0) / 365250);
  }

  // Apparent declination + equation of time helper values for rise/set.
  function sunApparent(jdtt) {
    var T = (jdtt - 2451545.0) / 36525;
    var lam = sunLongitude(jdtt);
    var nut = nutation(T);
    var eps = meanObliquity(T) + nut.deps + 0.00256 * cos(nut.omega);
    var ra = norm360(Math.atan2(cos(eps) * sin(lam), cos(lam)) * RAD);
    var dec = Math.asin(sin(eps) * sin(lam)) * RAD;
    return { lambda: lam, ra: ra, dec: dec, eps: eps };
  }

  /* ---------------- Moon (Meeus ch.47, 60 periodic terms) ---------------- */

  var MOON_TERMS = [
    [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314],
    [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332],
    [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322],
    [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
    [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528],
    [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034],
    [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766],
    [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
    [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665],
    [0, 1, -2, 0, -2689], [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390],
    [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236], [0, 1, 2, 0, -2120],
    [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
    [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110],
    [3, 0, -1, 0, -892], [2, 1, 1, 0, -810], [4, -1, -2, 0, 759],
    [0, 2, -1, 0, -713], [2, 2, -1, 0, -700], [2, 1, -2, 0, 691],
    [2, -1, 0, -2, 596], [4, 0, 1, 0, 549], [0, 0, 4, 0, 537],
    [4, -1, 0, 0, 520], [1, 0, -2, 0, -487], [2, 1, 0, -2, -399],
    [0, 0, 2, -2, -381], [1, 1, 1, 0, 351], [3, 0, -2, 0, -340],
    [4, 0, -3, 0, 330], [2, -1, 2, 0, 327], [0, 2, 1, 0, -323],
    [1, 1, -1, 0, 299], [2, 0, 3, 0, 294], [2, 0, -1, -2, 0]
  ];

  // Radius-vector coefficients (Meeus 47.A, Sigma-r column), parallel to MOON_TERMS.
  var MOON_R = [
    -20905355, -3699111, -2955968, -569925, 48888, -3149, 246158, -152138,
    -170733, -204586, -129620, 108743, 104755, 10321, 0, 79661, -34782,
    -23210, -21636, 24208, 30824, -8379, -16675, -12831, -10445, -11650,
    14403, -7003, 0, 10056, 6322, -9884, 5751, 0, -4950, 4130, 0, -3958,
    0, 3258, 2616, -1897, -2117, 2354, 0, 0, -1423, -1117, -1571, -1739,
    0, -4421, 0, 0, 0, 0, 1165, 0, 0, 8752
  ];

  // Meeus table 47.B — ecliptic latitude of the Moon. [D, M, M', F, Sigma-b]
  var MOON_LAT_TERMS = [
    [0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],
    [2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],
    [2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],
    [2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],
    [2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],
    [0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],
    [0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],
    [4,0,0,-1,1021],[4,0,-1,1,833],[0,0,1,-3,777],[4,0,-2,1,671],
    [2,0,0,-3,607],[2,0,2,-1,596],[2,-1,1,-1,491],[2,0,-2,1,-451],
    [0,0,3,-1,439],[2,0,2,1,422],[2,0,-3,-1,421],[2,1,-1,1,-366],
    [2,1,0,1,-351],[4,0,0,1,331],[2,-1,1,1,315],[2,-2,0,-1,302],
    [0,0,1,3,-283],[2,1,1,-1,-229],[1,1,0,-1,223],[1,1,0,1,223],
    [0,1,-2,-1,-220],[2,1,-1,-1,-220],[1,0,1,1,-185],[2,-1,-2,-1,181],
    [0,1,2,1,-177],[4,0,-2,-1,176],[4,-1,-1,-1,166],[1,0,1,-1,-164],
    [4,0,1,-1,132],[1,0,-1,-1,-119],[4,-1,0,-1,115],[2,-2,0,1,107]
  ];

  // Shared fundamental arguments for the lunar theory.
  function moonArgs(jdtt) {
    var T = (jdtt - 2451545.0) / 36525;
    var T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    return {
      T: T,
      Lp: 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000,
      D:  297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000,
      M:  357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000,
      Mp: 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000,
      F:   93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000,
      A1: 119.75 + 131.849 * T,
      A2:  53.09 + 479264.290 * T,
      A3: 313.45 + 481266.484 * T,
      E: 1 - 0.002516 * T - 0.0000074 * T2
    };
  }

  // Full lunar position: apparent tropical longitude (deg), ecliptic latitude
  // (deg) and distance from Earth's centre (km).
  function moonFull(jdtt) {
    var a = moonArgs(jdtt);
    var sumL = 0, sumR = 0, sumB = 0, i, tm, arg, coef;

    for (i = 0; i < MOON_TERMS.length; i++) {
      tm = MOON_TERMS[i];
      arg = tm[0] * a.D + tm[1] * a.M + tm[2] * a.Mp + tm[3] * a.F;
      var ecc = (tm[1] === 1 || tm[1] === -1) ? a.E : (tm[1] === 2 || tm[1] === -2) ? a.E * a.E : 1;
      sumL += tm[4] * ecc * sin(arg);
      sumR += MOON_R[i] * ecc * cos(arg);
    }
    for (i = 0; i < MOON_LAT_TERMS.length; i++) {
      tm = MOON_LAT_TERMS[i];
      arg = tm[0] * a.D + tm[1] * a.M + tm[2] * a.Mp + tm[3] * a.F;
      coef = (tm[1] === 1 || tm[1] === -1) ? a.E : (tm[1] === 2 || tm[1] === -2) ? a.E * a.E : 1;
      sumB += tm[4] * coef * sin(arg);
    }

    sumL += 3958 * sin(a.A1) + 1962 * sin(a.Lp - a.F) + 318 * sin(a.A2);
    sumB += -2235 * sin(a.Lp) + 382 * sin(a.A3) + 175 * sin(a.A1 - a.F) +
             175 * sin(a.A1 + a.F) + 127 * sin(a.Lp - a.Mp) - 115 * sin(a.Lp + a.Mp);

    var nut = nutation(a.T);
    return {
      lon: norm360(a.Lp + sumL / 1000000 + nut.dpsi),
      lat: sumB / 1000000,
      dist: 385000.56 + sumR / 1000,
      T: a.T
    };
  }

  // Apparent geocentric longitude of the Moon (deg), tropical of date.
  function moonLongitude(jdtt) {
    var T = (jdtt - 2451545.0) / 36525;
    var T2 = T * T, T3 = T2 * T, T4 = T3 * T;

    var Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
    var D  = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
    var M  = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
    var Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
    var F  =  93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000;

    var A1 = 119.75 + 131.849 * T;
    var A2 =  53.09 + 479264.290 * T;
    var E  = 1 - 0.002516 * T - 0.0000074 * T2;

    var sumL = 0;
    for (var i = 0; i < MOON_TERMS.length; i++) {
      var t = MOON_TERMS[i];
      var arg = t[0] * D + t[1] * M + t[2] * Mp + t[3] * F;
      var coef = t[4];
      if (t[1] === 1 || t[1] === -1) coef *= E;
      else if (t[1] === 2 || t[1] === -2) coef *= E * E;
      sumL += coef * sin(arg);
    }
    sumL += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);

    var lam = Lp + sumL / 1000000;
    var nut = nutation(T);
    return norm360(lam + nut.dpsi);
  }

  /* ---------------- Lahiri (Chitrapaksha) ayanamsa ---------------- */

  // Lahiri (Chitrapaksha) ayanamsa, matching the Swiss Ephemeris definition:
  //   reference epoch t0 = JD 2435553.5 (21 Jan 1956), ayanamsa = 23 15' 00.658"
  // Accumulated general precession in longitude from J2000 (IAU 2006, arcsec).
  var LAHIRI_T0_JD = 2435553.5;
  var LAHIRI_T0_AYAN = 23.250182778;   // 23 deg 15' 00.658"

  function precessionLon(T) {   // T = Julian centuries from J2000, result arcsec
    return 5029.0966 * T + 1.11113 * T * T - 0.000006 * T * T * T;
  }
  var _p0 = precessionLon((LAHIRI_T0_JD - 2451545.0) / 36525);

  function ayanamsa(jdtt) {
    var T = (jdtt - 2451545.0) / 36525;
    return LAHIRI_T0_AYAN + (precessionLon(T) - _p0) / 3600;
  }

  function sunSidereal(jdut) { var tt = jdTT(jdut); return norm360(sunLongitude(tt) - ayanamsa(tt)); }
  function moonSidereal(jdut) { var tt = jdTT(jdut); return norm360(moonLongitude(tt) - ayanamsa(tt)); }

  /* ---------------- Sunrise / sunset (iterative, refraction -0.833) ---- */

  // lat, lon in degrees (lon East positive). Returns JD (UT) or null.
  function riseSet(jdMidnightUT, lat, lon, rising, altitude) {
    var h0 = (altitude === undefined) ? -0.833 : altitude;
    var jd = jdMidnightUT + 0.5 - lon / 360;  // rough local noon in UT
    for (var it = 0; it < 5; it++) {
      var s = sunApparent(jdTT(jd));
      var cosH = (sin(h0) - sin(lat) * sin(s.dec)) / (cos(lat) * cos(s.dec));
      if (cosH > 1 || cosH < -1) return null;      // polar day/night
      var H = Math.acos(cosH) * RAD;               // hour angle in degrees
      // Greenwich apparent sidereal time at jd
      var T = (jd - 2451545.0) / 36525;
      var theta0 = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0) +
        0.000387933 * T * T - T * T * T / 38710000);
      var nut = nutation(T);
      var eps = meanObliquity(T) + nut.deps;
      theta0 = norm360(theta0 + nut.dpsi * cos(eps));
      var target = rising ? -H : H;                 // local hour angle wanted
      var curH = norm180(theta0 + lon - s.ra);      // current local hour angle
      var dh = norm180(target - curH);
      jd += dh / 360.985647;
    }
    return jd;
  }

  /* ---------------- Element boundary solver ---------------- */

  // Find JD in [jd0, jd1] where f(jd) crosses `target` (f increasing mod 360).
  function solveAngle(f, target, jd0, jd1) {
    var g = function (jd) { return norm180(f(jd) - target); };
    var a = jd0, b = jd1, fa = g(a), fb = g(b);
    if (fa > 0 && fb > 0) return null;
    if (fa < 0 && fb < 0) return null;
    for (var i = 0; i < 60; i++) {
      var m = (a + b) / 2, fm = g(m);
      if (fm === 0) return m;
      if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else { b = m; fb = fm; }
    }
    return (a + b) / 2;
  }

  /* ---------------- Names ---------------- */

  var NAKSHATRA = [
    ['അശ്വതി', 'Ashwathi', 'Ashwini'], ['ഭരണി', 'Bharani', 'Bharani'],
    ['കാർത്തിക', 'Karthika', 'Krittika'], ['രോഹിണി', 'Rohini', 'Rohini'],
    ['മകയിരം', 'Makayiram', 'Mrigashira'], ['തിരുവാതിര', 'Thiruvathira', 'Ardra'],
    ['പുണർതം', 'Punartham', 'Punarvasu'], ['പൂയം', 'Pooyam', 'Pushya'],
    ['ആയില്യം', 'Ayilyam', 'Ashlesha'], ['മകം', 'Makam', 'Magha'],
    ['പൂരം', 'Pooram', 'Purva Phalguni'], ['ഉത്രം', 'Uthram', 'Uttara Phalguni'],
    ['അത്തം', 'Atham', 'Hasta'], ['ചിത്തിര', 'Chithira', 'Chitra'],
    ['ചോതി', 'Chothi', 'Swati'], ['വിശാഖം', 'Vishakham', 'Vishakha'],
    ['അനിഴം', 'Anizham', 'Anuradha'], ['തൃക്കേട്ട', 'Thrikketta', 'Jyeshtha'],
    ['മൂലം', 'Moolam', 'Mula'], ['പൂരാടം', 'Pooradam', 'Purva Ashadha'],
    ['ഉത്രാടം', 'Uthradam', 'Uttara Ashadha'], ['തിരുവോണം', 'Thiruvonam', 'Shravana'],
    ['അവിട്ടം', 'Avittam', 'Dhanishta'], ['ചതയം', 'Chathayam', 'Shatabhisha'],
    ['പൂരുരുട്ടാതി', 'Pooruruttathi', 'Purva Bhadrapada'],
    ['ഉത്രട്ടാതി', 'Uthrattathi', 'Uttara Bhadrapada'],
    ['രേവതി', 'Revathi', 'Revati']
  ];

  // Malayalam solar months, indexed by rasi of the Sun (0 = Mesha).
  // rasi 4 (Simha) = Chingam, the first month of the Kollam year.
  var RASI_TO_MASAM = {
    4:  ['ചിങ്ങം', 'Chingam'],    5:  ['കന്നി', 'Kanni'],
    6:  ['തുലാം', 'Thulam'],      7:  ['വൃശ്ചികം', 'Vrischikam'],
    8:  ['ധനു', 'Dhanu'],         9:  ['മകരം', 'Makaram'],
    10: ['കുംഭം', 'Kumbham'],     11: ['മീനം', 'Meenam'],
    0:  ['മേടം', 'Medam'],        1:  ['ഇടവം', 'Edavam'],
    2:  ['മിഥുനം', 'Midhunam'],   3:  ['കർക്കടകം', 'Karkidakam']
  };
  // Order of months within a Kollam year (Chingam first)
  var MASAM_ORDER = [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3];

  var RASI = [
    ['മേടം', 'Mesha'], ['ഇടവം', 'Vrishabha'], ['മിഥുനം', 'Mithuna'],
    ['കർക്കടകം', 'Karka'], ['ചിങ്ങം', 'Simha'], ['കന്നി', 'Kanya'],
    ['തുലാം', 'Tula'], ['വൃശ്ചികം', 'Vrischika'], ['ധനു', 'Dhanu'],
    ['മകരം', 'Makara'], ['കുംഭം', 'Kumbha'], ['മീനം', 'Meena']
  ];

  var TITHI = [
    ['പ്രഥമ', 'Prathama'], ['ദ്വിതീയ', 'Dwitiya'], ['തൃതീയ', 'Tritiya'],
    ['ചതുർത്ഥി', 'Chaturthi'], ['പഞ്ചമി', 'Panchami'], ['ഷഷ്ഠി', 'Shashti'],
    ['സപ്തമി', 'Saptami'], ['അഷ്ടമി', 'Ashtami'], ['നവമി', 'Navami'],
    ['ദശമി', 'Dashami'], ['ഏകാദശി', 'Ekadashi'], ['ദ്വാദശി', 'Dwadashi'],
    ['ത്രയോദശി', 'Trayodashi'], ['ചതുർദശി', 'Chaturdashi'], ['പൗർണമി', 'Pournami']
  ];

  var YOGA = [
    ['വിഷ്കംഭം', 'Vishkambha'], ['പ്രീതി', 'Priti'], ['ആയുഷ്മാൻ', 'Ayushman'],
    ['സൗഭാഗ്യം', 'Saubhagya'], ['ശോഭനം', 'Shobhana'], ['അതിഗണ്ഡം', 'Atiganda'],
    ['സുകർമം', 'Sukarma'], ['ധൃതി', 'Dhriti'], ['ശൂലം', 'Shula'],
    ['ഗണ്ഡം', 'Ganda'], ['വൃദ്ധി', 'Vriddhi'], ['ധ്രുവം', 'Dhruva'],
    ['വ്യാഘാതം', 'Vyaghata'], ['ഹർഷണം', 'Harshana'], ['വജ്രം', 'Vajra'],
    ['സിദ്ധി', 'Siddhi'], ['വ്യതീപാതം', 'Vyatipata'], ['വരീയാൻ', 'Variyana'],
    ['പരിഘം', 'Parigha'], ['ശിവം', 'Shiva'], ['സിദ്ധം', 'Siddha'],
    ['സാധ്യം', 'Sadhya'], ['ശുഭം', 'Shubha'], ['ശുക്ലം', 'Shukla'],
    ['ബ്രഹ്മം', 'Brahma'], ['ഇന്ദ്രം', 'Indra'], ['വൈധൃതി', 'Vaidhriti']
  ];

  var KARANA_MOVABLE = [
    ['ബവം', 'Bava'], ['ബാലവം', 'Balava'], ['കൗലവം', 'Kaulava'],
    ['തൈതിലം', 'Taitila'], ['ഗരജം', 'Gara'], ['വണിജം', 'Vanija'], ['വിഷ്ടി', 'Vishti']
  ];
  var KARANA_FIXED = {
    0:  ['കിംസ്തുഘ്നം', 'Kimstughna'], 57: ['ശകുനി', 'Shakuni'],
    58: ['ചതുഷ്പാദം', 'Chatushpada'], 59: ['നാഗവം', 'Naga']
  };

  var WEEKDAY = [
    ['ഞായർ', 'Njayar', 'Sunday'], ['തിങ്കൾ', 'Thingal', 'Monday'],
    ['ചൊവ്വ', 'Chovva', 'Tuesday'], ['ബുധൻ', 'Budhan', 'Wednesday'],
    ['വ്യാഴം', 'Vyazham', 'Thursday'], ['വെള്ളി', 'Velli', 'Friday'],
    ['ശനി', 'Shani', 'Saturday']
  ];

  var GREG_MONTH = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  var GREG_MONTH_ML = ['ജനുവരി', 'ഫെബ്രുവരി', 'മാർച്ച്', 'ഏപ്രിൽ', 'മേയ്', 'ജൂൺ',
    'ജൂലൈ', 'ഓഗസ്റ്റ്', 'സെപ്റ്റംബർ', 'ഒക്ടോബർ', 'നവംബർ', 'ഡിസംബർ'];

  /* ---------------- Timezones ----------------
   * A place carries an IANA zone name. The offset is looked up per instant
   * through Intl, so daylight saving and historical rule changes are handled
   * by the browser's own tz database — no network needed. `place.tz` is only
   * a fallback for environments without Intl.
   * ------------------------------------------- */

  var _fmtCache = {}, _offCache = {};

  function zoneFormatter(zone) {
    if (_fmtCache[zone]) return _fmtCache[zone];
    try {
      _fmtCache[zone] = new Intl.DateTimeFormat('en-US', {
        timeZone: zone, hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    } catch (e) { _fmtCache[zone] = null; }
    return _fmtCache[zone];
  }

  // UTC offset in hours for `zone` at the instant `date`.
  function zoneOffset(zone, date) {
    var fmt = zoneFormatter(zone);
    if (!fmt) return null;
    var p = fmt.formatToParts(date), m = {};
    for (var i = 0; i < p.length; i++) m[p[i].type] = p[i].value;
    var asUTC = Date.UTC(+m.year, m.month - 1, +m.day, (+m.hour) % 24, +m.minute, +m.second);
    return (asUTC - Math.floor(date.getTime() / 1000) * 1000) / 3600000;
  }

  // Offset in hours in effect at a given Julian Day, cached per zone per day.
  function tzAt(place, jd) {
    if (!place) return 0;
    if (!place.zone) return place.tz;
    var key = place.zone + '|' + Math.floor(jd);
    var v = _offCache[key];
    if (v !== undefined) return v;
    var off = zoneOffset(place.zone, jdToDateUTC(jd));
    if (off === null) off = place.tz;
    _offCache[key] = off;
    return off;
  }

  // JD of local midnight for a civil date at a place. Two passes, because the
  // offset itself depends on the instant we are solving for.
  function midnightAt(y, m, d, place) {
    var t = julianDay(y, m, d, 0) - place.tz / 24;
    for (var i = 0; i < 2; i++) t = julianDay(y, m, d, 0) - tzAt(place, t + 0.5) / 24;   // t+0.5 = local noon
    return t;
  }

  /* ---------------- Places ---------------- */

  // Locations come from places.js. A small fallback keeps the engine usable
  // standalone (tests, Node) if that file is not loaded.
  var PLACES = root.MLCAL_PLACES || [
    { id: 'ekm', name: 'Kochi (Ernakulam)', ml: 'കൊച്ചി', lat: 9.9312, lon: 76.2673, zone: 'Asia/Kolkata', tz: 5.5 },
    { id: 'tvm', name: 'Thiruvananthapuram', ml: 'തിരുവനന്തപുരം', lat: 8.5241, lon: 76.9366, zone: 'Asia/Kolkata', tz: 5.5 }
  ];

  // Great-circle distance in km.
  function distanceKm(aLat, aLon, bLat, bLon) {
    var R = 6371, toRad = Math.PI / 180;
    var dLat = (bLat - aLat) * toRad, dLon = (bLon - aLon) * toRad;
    var la1 = aLat * toRad, la2 = bLat * toRad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  // Closest known location to a coordinate — used to give a detected position
  // a real town name without any network lookup.
  function nearestPlace(lat, lon) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < PLACES.length; i++) {
      var d = distanceKm(lat, lon, PLACES[i].lat, PLACES[i].lon);
      if (d < bestD) { bestD = d; best = PLACES[i]; }
    }
    return { place: best, km: bestD };
  }

  // Callers can extend the list at runtime (used for user-defined places).
  function setPlaces(list) { PLACES = list; root.Panchang.PLACES = PLACES; }
  function placeById(id) {
    for (var i = 0; i < PLACES.length; i++) if (PLACES[i].id === id) return PLACES[i];
    return PLACES[0];
  }

  /* ---------------- Core day computation ---------------- */

  // A "local civil date" is {y, m, d} in the place's own timezone.
  // Convert to JD of local midnight (as UT).
  // `tz` may be a plain hour offset or a place object (which carries an IANA
  // zone, so the offset is resolved for the instant in question).
  function tzNum(tz, jd) {
    if (tz && typeof tz === 'object') return tzAt(tz, jd === undefined ? 2451545 : jd);
    return tz;
  }

  function localMidnightJD(y, m, d, tz) {
    if (tz && typeof tz === 'object') return midnightAt(y, m, d, tz);
    return julianDay(y, m, d, 0) - tz / 24;
  }

  function fmtTimeFromJD(jd, tz) {
    if (jd === null || jd === undefined || isNaN(jd)) return '—';
    var local = jd + tzNum(tz, jd) / 24 + 0.5;
    var frac = local - Math.floor(local);
    var mins = Math.round(frac * 1440);
    var h = Math.floor(mins / 60) % 24, mi = mins % 60;
    var ap = h < 12 ? 'AM' : 'PM';
    var hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + (mi < 10 ? '0' : '') + mi + ' ' + ap;
  }

  function fmtTimeOfDay(jd, tz, refMidnightJD) {
    // Same as fmtTimeFromJD but appends (+1) if it lands on the next civil day.
    var s = fmtTimeFromJD(jd, tz);
    if (refMidnightJD !== undefined && jd !== null) {
      var dayOffset = Math.floor(jd + tzNum(tz, jd) / 24 + 0.5) -
                      Math.floor(refMidnightJD + tzNum(tz, refMidnightJD) / 24 + 0.5);
      if (dayOffset === 1) s += ' (+1)';
      else if (dayOffset > 1) s += ' (+' + dayOffset + ')';
      else if (dayOffset < 0) s += ' (' + dayOffset + ')';
    }
    return s;
  }

  // Sankranti: JD when the Sun's sidereal longitude enters `rasi` * 30 deg,
  // searching backwards from `jd`.
  function lastSankranti(jd) {
    var lon = sunSidereal(jd);
    var rasi = Math.floor(lon / 30);
    var target = rasi * 30;
    // Sun moves ~1 deg/day. Degrees since entry:
    var since = norm360(lon - target);
    var guess = jd - since / 0.9856;
    var a = guess - 4, b = jd;
    var t = solveAngle(function (x) { return norm360(sunSidereal(x) - target + 180); }, 180, a, b);
    if (t === null) {
      // fallback: linear
      t = guess;
    }
    return { jd: t, rasi: rasi };
  }

  function nextSankranti(jd) {
    var lon = sunSidereal(jd);
    var rasi = Math.floor(lon / 30);
    var nextRasi = (rasi + 1) % 12;
    var target = nextRasi * 30;
    var togo = norm360(target - lon);
    var guess = jd + togo / 0.9856;
    var t = solveAngle(function (x) { return norm360(sunSidereal(x) - target + 180); }, 180, guess - 4, guess + 4);
    return { jd: (t === null ? guess : t), rasi: nextRasi };
  }

  // Kerala rule: the month begins on the civil day of the sankranti if the
  // sankranti occurs before aparahna (start of the 4th of 5 equal day parts);
  // otherwise on the following civil day.
  function masamStartDay(sankrantiJD, place) {
    var localDays = localDayNumber(sankrantiJD, place);              // local civil day number
    var mid = localDays - 0.5 - tzAt(place, sankrantiJD) / 24;       // JD of local midnight (UT)
    var sr = riseSet(mid, place.lat, place.lon, true);
    var ss = riseSet(mid, place.lat, place.lon, false);
    var startDay = localDays;
    if (sr !== null && ss !== null && ss > sr) {
      var aparahna = sr + (ss - sr) * 3 / 5;
      if (sankrantiJD > aparahna) startDay = localDays + 1;
    }
    return startDay;   // local civil day number (floor(JD_local + 0.5))
  }

  function localDayNumber(jd, tz) { return Math.floor(jd + tzNum(tz, jd) / 24 + 0.5); }

  var _masamCache = {};

  function malayalamDate(midnightJD, place) {
    var thisDayNum = localDayNumber(midnightJD + 0.25, place);

    // Look from the END of the local day, so that a sankranti happening later
    // the same day (but before aparahna) still starts the month today.
    var ls = lastSankranti(midnightJD + 0.999);
    var key = place.id + ':' + Math.round(ls.jd * 100);
    var start = _masamCache[key];
    if (start === undefined) { start = masamStartDay(ls.jd, place); _masamCache[key] = start; }

    var rasi = ls.rasi;
    if (thisDayNum < start) {
      // Still in the previous solar month
      var prev = lastSankranti(ls.jd - 2);
      var pkey = place.id + ':' + Math.round(prev.jd * 100);
      var pstart = _masamCache[pkey];
      if (pstart === undefined) { pstart = masamStartDay(prev.jd, place); _masamCache[pkey] = pstart; }
      rasi = prev.rasi;
      start = pstart;
    }

    var date = thisDayNum - start + 1;
    var masam = RASI_TO_MASAM[rasi];

    // Kollam era year: increments at Chingam 1 (rasi 4 = Simha).
    // Anchor on the Gregorian year in which THIS solar month began, so that
    // months spanning a Gregorian year boundary (Dhanu) resolve correctly.
    var startTz = tzAt(place, start - place.tz / 24);   // sampled at local noon
    var startJD = start - 0.5 - startTz / 24;                  // local midnight of month start
    var sy = jdToDateUTC(startJD + startTz / 24 + 0.25).getUTCFullYear();
    var idx = MASAM_ORDER.indexOf(rasi);
    // idx 0=Chingam(starts Aug) .. 4=Dhanu(starts Dec)  -> year began this CE year
    // idx 5=Makaram(starts Jan) .. 11=Karkidakam(Jul)   -> year began previous CE year
    var kollam = (idx <= 4) ? sy - 824 : sy - 825;

    return {
      date: date, rasi: rasi, masam: masam,
      masamIndex: idx, kollam: kollam,
      startDayNum: start
    };
  }

  /* ---------------- Lunar (amanta) month ---------------- */

  // Amanta lunar months, indexed by the rasi of the sankranti falling inside them.
  var LUNAR_MONTH = [
    ['ചൈത്രം', 'Chaitra'], ['വൈശാഖം', 'Vaisakha'], ['ജ്യേഷ്ഠം', 'Jyeshtha'],
    ['ആഷാഢം', 'Ashadha'], ['ശ്രാവണം', 'Shravana'], ['ഭാദ്രപദം', 'Bhadrapada'],
    ['ആശ്വിനം', 'Ashwina'], ['കാർത്തികം', 'Karthika'], ['മാർഗശീർഷം', 'Margashirsha'],
    ['പൗഷം', 'Pushya'], ['മാഘം', 'Magha'], ['ഫാൽഗുനം', 'Phalguna']
  ];

  function elongation(jd) { return norm360(moonSidereal(jd) - sunSidereal(jd)); }

  // Instant of the new moon at or before jd.
  function lastNewMoon(jd) {
    var e = elongation(jd);
    var guess = jd - e / 12.19;
    return solveAngle(function (x) { return norm360(elongation(x) + 180); }, 180, guess - 2, guess + 2)
        || guess;
  }
  function nextNewMoon(jd) {
    var e = elongation(jd);
    var guess = jd + (360 - e) / 12.19;
    return solveAngle(function (x) { return norm360(elongation(x) + 180); }, 180, guess - 2, guess + 2)
        || guess;
  }

  var _lunarCache = {};

  // Returns { index (0=Chaitra), name, adhika } for the amanta lunar month
  // containing jd. Named after the solar sankranti that occurs within it.
  function lunarMonth(jd) {
    var nm0 = lastNewMoon(jd);
    var key = Math.round(nm0 * 20);
    if (_lunarCache[key]) return _lunarCache[key];
    var nm1 = nextNewMoon(nm0 + 1);
    var r0 = Math.floor(sunSidereal(nm0 + 0.001) / 30);
    var r1 = Math.floor(sunSidereal(nm1 - 0.001) / 30);
    var res;
    if (r0 === r1) {
      // No sankranti inside this lunation -> Adhika (intercalary) month,
      // named after the month that follows.
      res = { index: (r0 + 1) % 12, name: LUNAR_MONTH[(r0 + 1) % 12], adhika: true, start: nm0, end: nm1 };
    } else {
      res = { index: r1, name: LUNAR_MONTH[r1], adhika: false, start: nm0, end: nm1 };
    }
    _lunarCache[key] = res;
    return res;
  }

  /* ---------------- Moon phase, rise/set, eclipses ---------------- */

  var PHASE_NAME = [
    ['കറുത്തവാവ്', 'New Moon'],
    ['വളരുന്ന ചന്ദ്രക്കല', 'Waxing Crescent'],
    ['വളർപിറ അഷ്ടമി', 'First Quarter'],
    ['വളരുന്ന ചന്ദ്രൻ', 'Waxing Gibbous'],
    ['വെളുത്തവാവ് (പൗർണമി)', 'Full Moon'],
    ['ക്ഷയിക്കുന്ന ചന്ദ്രൻ', 'Waning Gibbous'],
    ['തേയ്പിറ അഷ്ടമി', 'Last Quarter'],
    ['ക്ഷയിക്കുന്ന ചന്ദ്രക്കല', 'Waning Crescent']
  ];

  // Illuminated fraction, phase angle, moon age and phase bucket for an instant.
  function moonPhase(jd) {
    var elong = norm360(moonSidereal(jd) - sunSidereal(jd));
    var illum = (1 - cos(elong)) / 2;
    var nm0 = lastNewMoon(jd);
    var age = jd - nm0;

    // Bucket: exact quarters get a narrow window so the glyph reads correctly.
    var idx;
    if (elong < 2 || elong > 358) idx = 0;
    else if (Math.abs(elong - 90) < 2) idx = 2;
    else if (Math.abs(elong - 180) < 2) idx = 4;
    else if (Math.abs(elong - 270) < 2) idx = 6;
    else if (elong < 90) idx = 1;
    else if (elong < 180) idx = 3;
    else if (elong < 270) idx = 5;
    else idx = 7;

    return {
      elongation: elong, illumination: illum, age: age,
      waxing: elong < 180, index: idx, name: PHASE_NAME[idx], newMoon: nm0
    };
  }

  // The four quarter instants of the lunation containing jd, plus the next new moon.
  function lunation(jd) {
    var nm0 = lastNewMoon(jd);
    var nm1 = nextNewMoon(nm0 + 1);
    function q(target) {
      var guess = nm0 + (target / 360) * (nm1 - nm0);
      return solveAngle(function (x) { return norm360(elongation(x) - target + 180); },
                        180, guess - 2, guess + 2);
    }
    return {
      newMoon: nm0, firstQuarter: q(90), full: q(180), lastQuarter: q(270),
      nextNewMoon: nm1, length: nm1 - nm0
    };
  }

  // Equatorial coordinates of the Moon (apparent, of date).
  function moonEquatorial(jd) {
    var tt = jdTT(jd);
    var mf = moonFull(tt);
    var nut = nutation(mf.T);
    var eps = meanObliquity(mf.T) + nut.deps;
    var l = mf.lon, b = mf.lat;
    var ra = norm360(Math.atan2(sin(l) * cos(eps) - tan(b) * sin(eps), cos(l)) * RAD);
    var dec = Math.asin(sin(b) * cos(eps) + cos(b) * sin(eps) * sin(l)) * RAD;
    return { ra: ra, dec: dec, dist: mf.dist, lat: mf.lat, lon: mf.lon };
  }

  // Greenwich apparent sidereal time (deg).
  function gast(jd) {
    var T = (jd - 2451545.0) / 36525;
    var th = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0) +
      0.000387933 * T * T - T * T * T / 38710000);
    var nut = nutation(T);
    return norm360(th + nut.dpsi * cos(meanObliquity(T) + nut.deps));
  }

  // Moon altitude (deg) at an instant, for a place.
  function moonAltitude(jd, lat, lon) {
    var m = moonEquatorial(jd);
    var H = norm180(gast(jd) + lon - m.ra);
    var alt = Math.asin(sin(lat) * sin(m.dec) + cos(lat) * cos(m.dec) * cos(H)) * RAD;
    // parallax correction to topocentric
    var par = Math.asin(6378.14 / m.dist) * RAD;
    return alt - par * cos(alt);
  }

  // Moonrise / moonset for the local civil day starting at midnightJD.
  // Returns { rise, set } as JD, either may be null (the Moon can skip a day).
  function moonRiseSet(midnightJD, place) {
    var h0 = 0.125;                    // refraction + semidiameter, degrees
    var step = 1 / 72;                 // 20-minute sampling
    var prevT = midnightJD, prevA = moonAltitude(prevT, place.lat, place.lon) - h0;
    var rise = null, set = null;
    for (var t = midnightJD + step; t <= midnightJD + 1.0000001; t += step) {
      var a = moonAltitude(t, place.lat, place.lon) - h0;
      if (prevA < 0 && a >= 0 && rise === null) {
        rise = refineAlt(prevT, t, place, h0);
      } else if (prevA > 0 && a <= 0 && set === null) {
        set = refineAlt(prevT, t, place, h0);
      }
      prevT = t; prevA = a;
    }
    return { rise: rise, set: set };
  }

  function refineAlt(a, b, place, h0) {
    for (var i = 0; i < 30; i++) {
      var m = (a + b) / 2;
      var fa = moonAltitude(a, place.lat, place.lon) - h0;
      var fm = moonAltitude(m, place.lat, place.lon) - h0;
      if ((fa < 0) === (fm < 0)) a = m; else b = m;
    }
    return (a + b) / 2;
  }

  // Eclipse occurrence around a syzygy. `kind` is 'solar' (new moon) or
  // 'lunar' (full moon). Classification uses the Moon's ecliptic latitude and
  // its apparent size versus the Earth's shadow / the Sun's disc.
  function eclipseAt(jdSyzygy, kind) {
    var m = moonEquatorial(jdSyzygy);
    var beta = Math.abs(m.lat);                            // deg
    var sunR = sunRadiusVector(jdTT(jdSyzygy));            // AU
    var piM = Math.asin(6378.14 / m.dist) * RAD;           // Moon horizontal parallax
    var piS = (8.794 / 3600) / sunR;                       // Sun horizontal parallax
    var sMoon = Math.asin(1737.4 / m.dist) * RAD;          // Moon semidiameter
    var sSun = 0.266563 / sunR;                            // Sun semidiameter

    if (kind === 'solar') {
      // gamma = least distance of the shadow axis from Earth's centre,
      // in Earth radii (approximately beta expressed in units of the parallax).
      var gamma = beta / (piM - piS);
      if (gamma > 1.55) return null;                       // no eclipse anywhere
      var type;
      if (gamma < 0.9972) {
        type = (sMoon >= sSun) ? ['പൂർണ സൂര്യഗ്രഹണം', 'Total Solar Eclipse']
                               : ['വലയ സൂര്യഗ്രഹണം', 'Annular Solar Eclipse'];
      } else {
        type = ['ഭാഗിക സൂര്യഗ്രഹണം', 'Partial Solar Eclipse'];
      }
      return { kind: 'solar', jd: jdSyzygy, type: type, beta: m.lat, gamma: gamma };
    }

    // Lunar — Earth's shadow radii at the Moon's distance (Meeus ch. 54),
    // with the standard 1.02 enlargement for the atmosphere.
    var rUmbra = 1.02 * (piM + piS - sSun);
    var rPenumbra = 1.02 * (piM + piS + sSun);
    if (beta > rPenumbra + sMoon) return null;
    var tp;
    if (beta + sMoon <= rUmbra) tp = ['പൂർണ ചന്ദ്രഗ്രഹണം', 'Total Lunar Eclipse'];
    else if (beta - sMoon < rUmbra) tp = ['ഭാഗിക ചന്ദ്രഗ്രഹണം', 'Partial Lunar Eclipse'];
    else tp = ['ഉപച്ഛായ ചന്ദ്രഗ്രഹണം', 'Penumbral Lunar Eclipse'];
    return { kind: 'lunar', jd: jdSyzygy, type: tp, beta: m.lat,
             rUmbra: rUmbra, rPenumbra: rPenumbra, sMoon: sMoon };
  }

  // All eclipses whose syzygy falls in [jd0, jd1].
  function eclipsesBetween(jd0, jd1) {
    var out = [];
    var jd = lastNewMoon(jd0 + 0.5) - 1;
    while (jd < jd1 + 30) {
      var nm = nextNewMoon(jd);
      if (nm > jd1) break;
      if (nm >= jd0) { var e = eclipseAt(nm, 'solar'); if (e) out.push(e); }
      var fm = solveAngle(function (x) { return norm360(elongation(x) - 180 + 180); },
                          180, nm + 12, nm + 18);
      if (fm !== null && fm >= jd0 && fm <= jd1) {
        var l = eclipseAt(fm, 'lunar'); if (l) out.push(l);
      }
      jd = nm + 1;
    }
    return out;
  }

  /* ---------------- Full panchangam for one civil day ---------------- */

  function computeDay(y, m, d, place) {
    var tz = place;
    var mid = localMidnightJD(y, m, d, place);
    var next = mid + 1;

    var sunrise = riseSet(mid, place.lat, place.lon, true);
    var sunset  = riseSet(mid, place.lat, place.lon, false);
    var nextSunrise = riseSet(next, place.lat, place.lon, true);
    var ref = (sunrise !== null) ? sunrise : mid + 0.25;

    var moonrise = null, moonset = null;   // (kept simple; not shown by default)

    // Elements evaluated at sunrise (Drik convention)
    var msid = moonSidereal(ref);
    var ssid = sunSidereal(ref);

    var nakIdx = Math.floor(msid / (360 / 27));
    var tithiIdx = Math.floor(norm360(msid - ssid) / 12);
    var yogaIdx = Math.floor(norm360(msid + ssid) / (360 / 27));
    var karanaIdx = Math.floor(norm360(msid - ssid) / 6);

    // End times: search forward up to ~2 days
    var nakEnd = solveAngle(function (x) {
      return norm360(moonSidereal(x) - (nakIdx + 1) * (360 / 27) + 180);
    }, 180, ref, ref + 2);

    // The nakshatras printed against this date: the one running at LOCAL
    // SUNRISE first — that is the day's star in every Kerala calendar — then
    // any further one that begins before the date is out.
    //
    // Anchoring at sunrise rather than midnight matters: it is what makes the
    // list depend on where you are. Two places in different timezones keep
    // different sunrises, so their day's star can legitimately differ.
    var nakList = [];
    var scan = (sunrise !== null) ? sunrise : mid + 0.25;
    var dayEnd = mid + 1;                       // local midnight ending the date
    var sguard = 0;
    while (sguard++ < 5) {
      var ix = Math.floor(moonSidereal(scan) / (360 / 27));
      var e2 = (function (target) {
        return solveAngle(function (x) {
          return norm360(moonSidereal(x) - target * (360 / 27) + 180);
        }, 180, scan, scan + 2);
      })(ix + 1);
      if (e2 === null) break;
      nakList.push({ index: ix, name: NAKSHATRA[ix], end: e2 });
      if (e2 >= dayEnd) break;                  // the next one belongs to tomorrow
      scan = e2 + 1e-6;
    }
    if (!nakList.length) nakList = [{ index: nakIdx, name: NAKSHATRA[nakIdx], end: nakEnd }];

    var tithiEnd = solveAngle(function (x) {
      return norm360(norm360(moonSidereal(x) - sunSidereal(x)) - (tithiIdx + 1) * 12 + 180);
    }, 180, ref, ref + 2.2);

    var yogaEnd = solveAngle(function (x) {
      return norm360(norm360(moonSidereal(x) + sunSidereal(x)) - (yogaIdx + 1) * (360 / 27) + 180);
    }, 180, ref, ref + 2.2);

    var karanaEnd = solveAngle(function (x) {
      return norm360(norm360(moonSidereal(x) - sunSidereal(x)) - (karanaIdx + 1) * 6 + 180);
    }, 180, ref, ref + 1.5);

    var paksha = tithiIdx < 15 ? 'shukla' : 'krishna';
    var tithiNum = tithiIdx % 15;           // 0..14
    var tithiName;
    if (tithiIdx === 14) tithiName = ['പൗർണമി', 'Pournami'];
    else if (tithiIdx === 29) tithiName = ['അമാവാസി (കറുത്തവാവ്)', 'Amavasi'];
    else tithiName = TITHI[tithiNum];

    var karanaName = KARANA_FIXED[karanaIdx] || KARANA_MOVABLE[(karanaIdx - 1) % 7];

    var dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

    // Inauspicious periods: day split into 8 equal parts sunrise->sunset
    var kalam = {};
    if (sunrise !== null && sunset !== null && sunset > sunrise) {
      var part = (sunset - sunrise) / 8;
      var RAHU  = [8, 2, 7, 5, 6, 4, 3][dow];
      var GULI  = [7, 6, 5, 4, 3, 2, 1][dow];
      var YAMA  = [5, 4, 3, 2, 1, 7, 6][dow];
      kalam.rahu     = [sunrise + (RAHU - 1) * part, sunrise + RAHU * part];
      kalam.gulika   = [sunrise + (GULI - 1) * part, sunrise + GULI * part];
      kalam.yamaganda= [sunrise + (YAMA - 1) * part, sunrise + YAMA * part];
      // Abhijit muhurta: 8th of 15 parts of daytime
      var p15 = (sunset - sunrise) / 15;
      kalam.abhijit = [sunrise + 7 * p15, sunrise + 8 * p15];
      // Madhyahna & Aparahna markers
      kalam.aparahna = sunrise + (sunset - sunrise) * 3 / 5;
    }

    var mal = malayalamDate(mid, place);
    var lun = lunarMonth(ref);

    // Extra sample points used by festival rules that are NOT reckoned at
    // sunrise: aparahna (Vijayadashami etc.), nishita/midnight (Sivarathri,
    // Janmashtami) and pradosha (Deepavali).
    function sample(t) {
      if (t === null || t === undefined) return null;
      var mo = moonSidereal(t), su = sunSidereal(t);
      return {
        tithi: Math.floor(norm360(mo - su) / 12),
        nakshatra: Math.floor(mo / (360 / 27))
      };
    }
    var samples = null;
    if (sunrise !== null && sunset !== null) {
      var D = sunset - sunrise;
      samples = {
        aparahna: sample(sunrise + D * 0.5),
        nishita: sample(nextSunrise !== null ? (sunset + nextSunrise) / 2 : sunset + 0.25),
        pradosha: sample(sunset + 0.042)
      };
    }

    // Moon phase at sunrise. The lunation start is reused from lunarMonth()
    // so this costs nothing extra.
    var elong = norm360(msid - ssid);
    var phIdx;
    if (elong < 2 || elong > 358) phIdx = 0;
    else if (Math.abs(elong - 90) < 2) phIdx = 2;
    else if (Math.abs(elong - 180) < 2) phIdx = 4;
    else if (Math.abs(elong - 270) < 2) phIdx = 6;
    else if (elong < 90) phIdx = 1;
    else if (elong < 180) phIdx = 3;
    else if (elong < 270) phIdx = 5;
    else phIdx = 7;

    var moon = {
      elongation: elong,
      illumination: (1 - cos(elong)) / 2,
      age: ref - lun.start,
      waxing: elong < 180,
      index: phIdx,
      name: PHASE_NAME[phIdx]
    };

    return {
      lunarMonth: lun,
      moon: moon,
      samples: samples,
      greg: { y: y, m: m, d: d, dow: dow },
      jdMidnight: mid,
      place: place,
      sunrise: sunrise, sunset: sunset, nextSunrise: nextSunrise,
      dayLength: (sunrise !== null && sunset !== null) ? (sunset - sunrise) : null,
      malayalam: mal,
      nakshatra: { index: nakIdx, name: NAKSHATRA[nakIdx], end: nakEnd },
      nakshatras: nakList,
      tithi: { index: tithiIdx, num: tithiNum + 1, paksha: paksha, name: tithiName, end: tithiEnd },
      yoga: { index: yogaIdx, name: YOGA[yogaIdx], end: yogaEnd },
      karana: { index: karanaIdx, name: karanaName, end: karanaEnd },
      rasi: { moon: Math.floor(msid / 30), sun: Math.floor(ssid / 30) },
      longitudes: { moon: msid, sun: ssid, ayanamsa: ayanamsa(jdTT(ref)) },
      kalam: kalam,
      weekday: WEEKDAY[dow]
    };
  }

  /* ---------------- Nakshatra spans of a civil day ---------------- */

  // Every nakshatra that is running at some point during the local civil day,
  // with the exact instant it starts and ends. Usually one or two entries.
  //
  // This is what a birth star must be read from: janma nakshatra is fixed by
  // the Moon's position at the moment of birth, NOT by the nakshatra that
  // happens to be running at sunrise (that convention labels the *day* in a
  // panchangam, which is a different question).
  function nakshatraSpans(y, m, d, place) {
    var t0 = localMidnightJD(y, m, d, place);
    var t1 = t0 + 1;
    var out = [];
    var jd = t0, guard = 0;

    while (jd < t1 && guard++ < 6) {
      var idx = Math.floor(moonSidereal(jd) / (360 / 27));
      var end = solveAngle(function (x) {
        return norm360(moonSidereal(x) - (idx + 1) * (360 / 27) + 180);
      }, 180, jd, jd + 2);
      if (end === null) break;

      // when did it begin?
      var start = solveAngle(function (x) {
        return norm360(moonSidereal(x) - idx * (360 / 27) + 180);
      }, 180, jd - 2, jd);

      out.push({
        index: idx, name: NAKSHATRA[idx],
        start: start, end: end,
        startsBeforeDay: start === null || start < t0,
        endsAfterDay: end > t1
      });
      jd = end + 1e-6;
    }
    return out;
  }

  // The nakshatra (and its pada) at one exact instant.
  function nakshatraAt(jd) {
    var lon = moonSidereal(jd);
    var idx = Math.floor(lon / (360 / 27));
    return {
      index: idx,
      name: NAKSHATRA[idx],
      pada: Math.floor((lon % (360 / 27)) / (360 / 108)) + 1,
      rasi: Math.floor(lon / 30),
      longitude: lon
    };
  }

  /* ---------------- Star (nakshatra) birthdays ---------------- */

  // Cheap per-day lookup: sunrise plus the nakshatra running at that moment.
  // Avoids the four boundary solves that computeDay() performs.
  function lightDay(dayNum, place) {
    var mid = dayNum - 0.5 - tzAt(place, dayNum - place.tz / 24) / 24;   // noon sample
    var sr = riseSet(mid, place.lat, place.lon, true);
    if (sr === null) sr = mid + 0.25;
    return { mid: mid, sunrise: sr, nak: Math.floor(moonSidereal(sr) / (360 / 27)) };
  }

  // A civil day "carries" every nakshatra from the one running at its sunrise up
  // to (not including) the one running at the next sunrise. Normally that is a
  // single nakshatra, but when the Moon is near perigee a whole nakshatra can
  // begin and end between two sunrises — it still belongs to that day, and that
  // is the day Kerala families observe the star birthday on.
  function dayCarriesNakshatra(dayNum, place, target) {
    var a = lightDay(dayNum, place).nak;
    var b = lightDay(dayNum + 1, place).nak;
    var span = (b - a + 27) % 27;
    if (span === 0) span = 1;                 // same nakshatra at both sunrises
    for (var i = 0; i < span; i++) if ((a + i) % 27 === target) return true;
    return false;
  }

  // Upcoming star birthdays: the day the janma nakshatra recurs inside the same
  // Malayalam solar month. Walks month by month rather than day by day.
  // `untilJD` (optional) stops the walk early, for callers that only care about
  // a bounded window such as the visible month.
  function starBirthdays(nakIndex, masamRasi, fromJD, count, place, untilJD) {
    var out = [];
    var jd = fromJD;
    var guard = 0;

    while (out.length < count && guard++ < 70) {
      if (untilJD !== undefined && jd > untilJD) break;
      var ls = lastSankranti(jd + 0.5);
      var next = nextSankranti(jd + 0.5);

      if (ls.rasi === masamRasi) {
        var start = masamStartDay(ls.jd, place);
        var end = masamStartDay(next.jd, place);          // exclusive
        var fromDayNum = localDayNumber(fromJD + 0.25, place);
        var prevHit = false;
        for (var dn = Math.max(start, fromDayNum); dn < end && out.length < count; dn++) {
          var hit = dayCarriesNakshatra(dn, place, nakIndex);
          // A nakshatra lasting more than 24 hours is current at two sunrises.
          // Only the first of those days is the birthday — it is the day the
          // nakshatra covers from end to end.
          if (hit && !prevHit) {
            var dt = jdToDateUTC(dn - 0.5 + 0.25);        // local civil date
            out.push({
              dayNum: dn,
              y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(),
              malDate: dn - start + 1, rasi: masamRasi
            });
          }
          prevHit = hit;
        }
      }
      jd = next.jd + 1.5;
    }
    return out;
  }

  /* ---------------- Public API ---------------- */

  root.Panchang = {
    PLACES: PLACES,
    setPlaces: setPlaces,
    placeById: placeById,
    nearestPlace: nearestPlace,
    distanceKm: distanceKm,
    tzAt: tzAt,
    tzNum: tzNum,
    zoneOffset: zoneOffset,
    midnightAt: midnightAt,
    NAKSHATRA: NAKSHATRA,
    TITHI: TITHI,
    YOGA: YOGA,
    RASI: RASI,
    WEEKDAY: WEEKDAY,
    GREG_MONTH: GREG_MONTH,
    GREG_MONTH_ML: GREG_MONTH_ML,
    RASI_TO_MASAM: RASI_TO_MASAM,
    MASAM_ORDER: MASAM_ORDER,
    LUNAR_MONTH: LUNAR_MONTH,
    lunarMonth: lunarMonth,
    lastNewMoon: lastNewMoon,
    nextNewMoon: nextNewMoon,
    computeDay: computeDay,
    malayalamDate: malayalamDate,
    julianDay: julianDay,
    localMidnightJD: localMidnightJD,
    jdToDateUTC: jdToDateUTC,
    jdFromDateUTC: jdFromDateUTC,
    sunSidereal: sunSidereal,
    moonSidereal: moonSidereal,
    moonFull: moonFull,
    moonEquatorial: moonEquatorial,
    moonAltitude: moonAltitude,
    moonRiseSet: moonRiseSet,
    moonPhase: moonPhase,
    lunation: lunation,
    eclipseAt: eclipseAt,
    eclipsesBetween: eclipsesBetween,
    PHASE_NAME: PHASE_NAME,
    ayanamsa: ayanamsa,
    jdTT: jdTT,
    riseSet: riseSet,
    lastSankranti: lastSankranti,
    nextSankranti: nextSankranti,
    starBirthdays: starBirthdays,
    dayCarriesNakshatra: dayCarriesNakshatra,
    lightDay: lightDay,
    nakshatraSpans: nakshatraSpans,
    nakshatraAt: nakshatraAt,
    solveAngle: solveAngle,
    norm360: norm360,
    fmtTimeFromJD: fmtTimeFromJD,
    fmtTimeOfDay: fmtTimeOfDay,
    localDayNumber: localDayNumber
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.Panchang;

})(typeof window !== 'undefined' ? window : globalThis);
