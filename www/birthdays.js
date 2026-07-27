/* =====================================================================
 * birthdays.js — saved birthdays and local reminder notifications.
 *
 * People live in localStorage (simple, synchronous, good for the UI).
 * The derived queue of reminder instants is mirrored into IndexedDB,
 * because that is the only storage a service worker can read — which is
 * what lets a reminder fire while the app is closed.
 * ===================================================================== */
(function (root) {
  'use strict';

  var P = root.Panchang || (typeof require !== 'undefined' && require('./panchang.js'));

  var LS_KEY = 'mlcal.birthdays';
  var LS_OPTS = 'mlcal.reminderOpts';
  var DB_NAME = 'mlcal';
  var DB_STORE = 'reminders';

  /* ---------------- IndexedDB (shared with the service worker) --------- */

  function openDB() {
    return new Promise(function (resolve, reject) {
      if (!root.indexedDB) return reject(new Error('no indexedDB'));
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function idbPutAll(items) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        var st = tx.objectStore(DB_STORE);
        st.clear();
        items.forEach(function (it) { st.put(it); });
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function idbAll() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readonly');
        var req = tx.objectStore(DB_STORE).getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function idbMarkShown(keys) {
    if (!keys.length) return Promise.resolve();
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        var st = tx.objectStore(DB_STORE);
        keys.forEach(function (k) {
          var g = st.get(k);
          g.onsuccess = function () {
            var v = g.result;
            if (v) { v.shown = true; st.put(v); }
          };
        });
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  /* ---------------- people store ---------------- */

  function load() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
    catch (e) { return []; }
  }
  function save(list) { localStorage.setItem(LS_KEY, JSON.stringify(list)); }

  function options() {
    try {
      return Object.assign({ enabled: false, hour: 8, lead: 0 },
        JSON.parse(localStorage.getItem(LS_OPTS) || '{}'));
    } catch (e) { return { enabled: false, hour: 8, lead: 0 }; }
  }
  function setOptions(o) {
    localStorage.setItem(LS_OPTS, JSON.stringify(Object.assign(options(), o)));
  }

  function placeById(id) {
    return P.PLACES.filter(function (p) { return p.id === id; })[0] || P.PLACES[6];
  }

  // Derive the janma nakshatra / Malayalam birth date for a person record.
  //
  // The nakshatra comes from the exact moment of birth when a time is known.
  // When it is not, the caller must supply `person.nakshatra` explicitly (the
  // UI asks the user to choose) — we never fall back to the sunrise nakshatra,
  // because on a day when the star changes that silently gives the wrong one.
  function enrich(person) {
    var parts = person.dob.split('-').map(Number);
    var pl = placeById(person.placeId);
    var midnight = P.localMidnightJD(parts[0], parts[1], parts[2], pl.tz);
    var mal = P.malayalamDate(midnight, pl);

    if (person.time) {
      var hm = person.time.split(':').map(Number);
      var at = P.nakshatraAt(midnight + (hm[0] + hm[1] / 60) / 24);
      person.nakshatra = at.index;
      person.pada = at.pada;
      person.moonRasi = at.rasi;
      person.exactTime = true;
    } else {
      // No time: keep whatever nakshatra was chosen, and if there is genuinely
      // only one for the whole day, take that.
      var spans = P.nakshatraSpans(parts[0], parts[1], parts[2], pl);
      if (person.nakshatra === undefined || person.nakshatra === null) {
        if (spans.length === 1) person.nakshatra = spans[0].index;
      }
      person.pada = null;
      person.moonRasi = null;
      person.exactTime = false;
    }

    person.masamRasi = mal.rasi;
    person.malDate = mal.date;
    person.malKollam = mal.kollam;
    return person;
  }

  function add(person) {
    var list = load();
    person.id = 'p' + Date.now() + Math.floor(Math.random() * 1000);
    enrich(person);
    list.push(person);
    save(list);
    return person;
  }

  function update(id, patch) {
    var list = load();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        Object.assign(list[i], patch);
        enrich(list[i]);
        break;
      }
    }
    save(list);
  }

  function remove(id) {
    save(load().filter(function (p) { return p.id !== id; }));
  }

  /* ---------------- next occurrences ---------------- */

  function ymd(dt) {
    return dt.getFullYear() + '-' +
      ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
  }

  // Star (nakshatra) birthdays: the day the janma nakshatra recurs inside the
  // same Malayalam solar month.
  function nextStarBirthdays(person, from, count, until) {
    var pl = placeById(person.placeId);
    var fromJD = P.localMidnightJD(from.getFullYear(), from.getMonth() + 1, from.getDate(), pl.tz);
    var untilJD = until ? P.localMidnightJD(until.getFullYear(), until.getMonth() + 1, until.getDate(), pl.tz) : undefined;
    return P.starBirthdays(person.nakshatra, person.masamRasi, fromJD, count, pl, untilJD)
      .map(function (r) {
        return {
          date: new Date(r.y, r.m - 1, r.d),
          type: 'star',
          malDate: r.malDate,
          masam: P.RASI_TO_MASAM[r.rasi],
          nakshatra: P.NAKSHATRA[person.nakshatra]
        };
      });
  }

  function nextGregorianBirthdays(person, from, count) {
    var parts = person.dob.split('-').map(Number);
    var out = [];
    var y = from.getFullYear();
    while (out.length < count) {
      var m = parts[1], d = parts[2];
      // 29 Feb in a common year falls back to 28 Feb
      if (m === 2 && d === 29 && new Date(y, 1, 29).getMonth() !== 1) d = 28;
      var dt = new Date(y, m - 1, d);
      if (dt >= new Date(from.getFullYear(), from.getMonth(), from.getDate())) {
        out.push({ date: dt, type: 'gregorian', turning: y - parts[0] });
      }
      y++;
      if (y > from.getFullYear() + 12) break;
    }
    return out;
  }

  // Merged, sorted list of a person's upcoming birthdays per their chosen mode.
  function nextOccurrences(person, from, count, until) {
    var out = [];
    var mode = person.mode || 'both';
    if (mode === 'star' || mode === 'both') out = out.concat(nextStarBirthdays(person, from, count, until));
    if (mode === 'gregorian' || mode === 'both') out = out.concat(nextGregorianBirthdays(person, from, count));
    if (until) out = out.filter(function (o) { return o.date <= until; });
    out.sort(function (a, b) { return a.date - b.date; });
    return out.slice(0, count);
  }

  /* ---------------- reminder queue ---------------- */

  var HORIZON_DAYS = 400;
  var lastBuild = 0;

  // Build every reminder instant inside the horizon and mirror it to IDB.
  // The search is bounded to the horizon, so cost stays flat as people are added.
  function rebuildQueue(force) {
    var opts = options();
    var people = load();
    var now = new Date();
    var items = [];

    // Rebuilding more than once an hour cannot change anything useful.
    if (!force && Date.now() - lastBuild < 3600000) return Promise.resolve(null);
    lastBuild = Date.now();

    var until = new Date(now.getTime() + HORIZON_DAYS * 86400000);

    people.forEach(function (person) {
      if (person.remind === false) return;
      var lead = (person.lead === undefined) ? opts.lead : person.lead;
      var occ = nextOccurrences(person, now, 6, until);
      occ.forEach(function (o) {
        var fire = new Date(o.date.getFullYear(), o.date.getMonth(),
                            o.date.getDate() - lead, opts.hour, 0, 0, 0);
        if (fire.getTime() < now.getTime() - 12 * 3600 * 1000) return;
        if (fire.getTime() > now.getTime() + HORIZON_DAYS * 86400000) return;

        var whenWord = lead === 0 ? 'today' : (lead === 1 ? 'tomorrow' : 'in ' + lead + ' days');
        var title, body;
        if (o.type === 'star') {
          var nk = P.NAKSHATRA[person.nakshatra];
          title = person.name + ' — ' + nk[0] + ' / ' + nk[1];
          body = 'Malayalam star birthday ' + whenWord + ' · ' +
                 o.masam[1] + ' ' + o.malDate;
        } else {
          title = person.name + ' — birthday';
          body = 'Birthday ' + whenWord +
                 (o.turning ? ' · turning ' + o.turning : '');
        }
        items.push({
          key: person.id + '|' + o.type + '|' + ymd(o.date),
          ts: fire.getTime(),
          title: title, body: body,
          personId: person.id, shown: false
        });
      });
    });

    return idbPutAll(items).then(function () { return items; }).catch(function () { return items; });
  }

  /* ---------------- notifications ---------------- */

  function permission() {
    return (typeof Notification === 'undefined') ? 'unsupported' : Notification.permission;
  }

  function requestPermission() {
    if (typeof Notification === 'undefined') return Promise.resolve('unsupported');
    return Notification.requestPermission();
  }

  // Fire anything that is due. Called on app open, on visibility change, and
  // by the service worker's periodic sync.
  function runCatchUp() {
    if (permission() !== 'granted') return Promise.resolve(0);
    return idbAll().then(function (items) {
      var now = Date.now(), fired = [];
      var due = items.filter(function (it) {
        return !it.shown && it.ts <= now && it.ts > now - 3 * 86400000;
      });
      if (!due.length) return 0;
      return navigator.serviceWorker.ready.then(function (reg) {
        return Promise.all(due.map(function (it) {
          fired.push(it.key);
          return reg.showNotification(it.title, {
            body: it.body,
            icon: 'icons/icon-192.png',
            badge: 'icons/icon-192.png',
            tag: it.key,
            data: { url: './index.html#birthdays' }
          });
        }));
      }).then(function () {
        return idbMarkShown(fired).then(function () { return fired.length; });
      });
    }).catch(function () { return 0; });
  }

  // Ask the browser to wake the service worker periodically. Chrome on Android
  // supports this for installed apps; elsewhere it is a no-op and we rely on
  // the catch-up check when the app is next opened.
  function enableBackground() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(false);
    return navigator.serviceWorker.ready.then(function (reg) {
      if (!('periodicSync' in reg)) return false;
      return navigator.permissions.query({ name: 'periodic-background-sync' })
        .then(function (st) {
          if (st.state !== 'granted') return false;
          return reg.periodicSync.register('mlcal-reminders', {
            minInterval: 12 * 60 * 60 * 1000
          }).then(function () { return true; });
        }).catch(function () { return false; });
    }).catch(function () { return false; });
  }

  // While the app is open, fire anything falling due in this session.
  var timers = [];
  function scheduleForeground() {
    timers.forEach(clearTimeout);
    timers = [];
    if (permission() !== 'granted') return;
    idbAll().then(function (items) {
      var now = Date.now();
      items.filter(function (it) { return !it.shown && it.ts > now && it.ts < now + 86400000; })
        .forEach(function (it) {
          timers.push(setTimeout(runCatchUp, it.ts - now + 1000));
        });
    }).catch(function () {});
  }

  root.Birthdays = {
    load: load, save: save, add: add, update: update, remove: remove,
    enrich: enrich, options: options, setOptions: setOptions,
    nextOccurrences: nextOccurrences,
    nextStarBirthdays: nextStarBirthdays,
    nextGregorianBirthdays: nextGregorianBirthdays,
    rebuildQueue: rebuildQueue, runCatchUp: runCatchUp,
    scheduleForeground: scheduleForeground,
    permission: permission, requestPermission: requestPermission,
    enableBackground: enableBackground,
    idbAll: idbAll, ymd: ymd
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.Birthdays;

})(typeof window !== 'undefined' ? window : globalThis);
