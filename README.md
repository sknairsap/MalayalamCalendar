# മലയാളം കലണ്ടർ · Malayalam Calendar

A Gregorian calendar with the Malayalam (Kollavarsham) date, nakshatra and full
Drik panchangam embedded in every cell — the Manorama / Mathrubhumi wall-calendar
layout, on a phone.

Everything is computed **on the device**. No server, no API key, no subscription,
no internet connection after the first load.

---

## What's in the box

```
malayalam-calendar/
├── www/                      ← the entire app (this is what ships)
│   ├── index.html            markup + styling
│   ├── app.js                UI: month grid, day detail, birth-star finder
│   ├── panchang.js           the astronomy engine
│   ├── festivals.js          Kerala festivals, vratas, public holidays
│   ├── places.js             194 built-in locations with IANA timezones
│   ├── birthdays.js          saved birthdays + reminder queue
│   ├── manifest.webmanifest  makes it installable
│   ├── sw.js                 service worker → works fully offline
│   └── icons/                app icons (192 / 512 / 1024 / maskable)
├── test/verify.js           109 regression checks against published data
├── capacitor.config.json     native app configuration
├── package.json
└── README.md
```

## Features

- **Month grid** — Gregorian date, Malayalam date, Malayalam month + Kollavarsham
  year, and *every* nakshatra touching each date (most dates have two); festivals
  and holidays marked in red.
- **Jump to any month** — tap the title for a year dropdown covering 1900–2100,
  ±10-year steps, a month grid and an exact-date jump, so reaching a birth year
  thirty years back is two taps rather than 360 presses of the arrow.
- **Day detail** — nakshatra / tithi / yoga / karana with their exact end times,
  paksha, moon rasi, sun rasi, lunar month, sunrise, sunset, Rahu Kalam,
  Gulika Kalam, Yamaganda and Abhijit muhurtham.
- **194 locations, plus your own** — 92 Kerala towns (every district HQ, taluk
  town and the main temple towns), 36 other Indian cities, and the Gulf, Europe,
  Americas, Asia-Pacific and Africa cities where Malayalees live. Searchable. If
  yours is missing, add it by name and coordinates, or let the app detect it —
  on first launch it offers to, and a detected position is matched to the nearest
  known town so it gets a real name. Custom places behave like built-in ones.
- **Moon** — phase glyph in every day cell, illumination and moon age in the day
  detail, moonrise and moonset, a Moon tab with the four quarters of the current
  lunation, upcoming Pournami and Amavasi, and eclipses for the next two years.
- **Birth star finder** — enter a date and time of birth to get the janma
  nakshatra, its pada, the Malayalam birth date, and the next five Malayalam star
  birthdays. If no time is given the app shows every nakshatra that ran during
  that day with its exact window and asks you to choose, rather than guessing.
- **Saved birthdays with reminders** — save people and get a notification on their
  Malayalam star birthday, their calendar date, or both, with an optional few days'
  notice. Saved birthdays also appear on the calendar grid.
- **Works on a phone or a wide screen** — on desktop the tabs move under the
  header, the month grid stretches to fill the window and the selected day sits in
  a sticky side column instead of below the fold.
- **Zoom** — pinch to scale between 70% and 200%, double-tap to reset. On desktop
  there is a −/+ control at the bottom right, plus Ctrl/⌘ with the scroll wheel or
  the + − 0 keys. Zooming reflows the layout rather than magnifying it, so text
  stays sharp. The level is remembered between sessions.
- **Malayalam and English** — one tap to switch.
- **Offline** — after the first load the app never touches the network.

---

## 1 · Run it right now on your computer

```bash
cd malayalam-calendar
npx serve www -l 5173
# open http://localhost:5173
```

Anything that serves a folder over HTTP works (`python3 -m http.server` from
inside `www/`, for example). Opening `index.html` directly with `file://` mostly
works too, but the service worker stays disabled.

Run the calculation checks:

```bash
npm test
```

---

## 2 · Put it on your phone with no app store at all

This is the fastest route and needs nothing installed.

1. Put the `www` folder on any HTTPS URL — GitHub Pages, Netlify Drop
   (drag-and-drop the folder at <https://app.netlify.com/drop>), Cloudflare
   Pages, Vercel. It's static files, so the free tier of any of these is plenty.
2. Open that URL on your phone.
3. **Android / Chrome:** menu ⋮ → *Add to Home screen* → *Install*.
   **iPhone / Safari:** Share → *Add to Home Screen*.

It now behaves like a real app — its own icon, no browser chrome, works in
airplane mode. This is a genuine PWA install, not a bookmark.

> On your own Wi-Fi you can skip hosting entirely: run `npx serve www -l 5173`,
> then open `http://<your-computer's-LAN-IP>:5173` on the phone. Note that iOS
> only offers "Add to Home Screen" over HTTPS or localhost.

---

## 3 · Build a real Android app (.apk) and sideload it

```bash
npm install
npx cap add android
npm run apk:debug
```

The APK lands at `android/app/build/outputs/apk/debug/app-debug.apk`.
Copy it to the phone and tap it (you'll be asked to allow installs from that
source once). No Play Store involved.

Requirements: Node 18+, JDK 17, and Android Studio (which supplies the SDK and
`gradlew`). Set `ANDROID_HOME` if Gradle can't find the SDK.

Any time you edit files in `www/`, run `npx cap sync android` before rebuilding.

---

## 4 · Ship to Google Play

```bash
npm run aab:release      # → android/app/build/outputs/bundle/release/app-release.aab
```

Before that, sign it. Create a keystore once:

```bash
keytool -genkey -v -keystore malayalam-calendar.keystore \
  -alias mlcal -keyalg RSA -keysize 2048 -validity 10000
```

Then add to `android/app/build.gradle`:

```gradle
android {
    signingConfigs {
        release {
            storeFile file("../../malayalam-calendar.keystore")
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias "mlcal"
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release { signingConfig signingConfigs.release }
    }
}
```

Keep the keystore file and passwords safe and backed up — losing them means you
can never update the listing again.

**Play Console checklist**

| Item | Value |
|---|---|
| Package name | `in.kerala.malayalamcalendar` (edit in `capacitor.config.json` **before** the first build) |
| App icon | `www/icons/icon-512.png` |
| Feature graphic | 1024 × 500 PNG — you'll need to make this |
| Screenshots | at least 2 phone screenshots |
| Privacy policy | required. The app collects nothing and has no network calls, so a short page saying exactly that is enough — Play still requires the URL |
| Data safety form | "No data collected", "No data shared" |
| Content rating | Everyone |
| Category | Lifestyle |

---

## 5 · Ship to the App Store

```bash
npx cap add ios
npm run ios          # opens Xcode
```

Needs a Mac, Xcode, and an Apple Developer account (₹8,900 / $99 per year).
In Xcode set your Team and Bundle Identifier, then *Product → Archive →
Distribute App*.

To install on your own iPhone without the App Store, a free Apple ID works —
select your device in Xcode and press Run. Apps signed with a free account
expire after 7 days and must be re-run; a paid account extends this to a year.

---

## How the calendar is computed

**Sun.** VSOP87D (Meeus, *Astronomical Algorithms*, Appendix III) for Earth's
heliocentric longitude and radius vector, converted to the geocentric apparent
solar longitude with the FK5 correction, nutation and annual aberration.
Accuracy ≈ 1 arcsecond.

**Moon.** The 60-term truncation of ELP-2000/82 from Meeus chapter 47, with the
additive A₁ / A₂ terms and eccentricity correction. Accuracy ≈ 10 arcseconds.

**Ayanamsa.** Lahiri / Chitrapaksha, anchored the way Swiss Ephemeris defines it
(23° 15′ 00.658″ at JD 2435553.5) and propagated with the IAU 2006 expression for
general precession in longitude.

**Nakshatra, tithi, yoga, karana.** Taken at local sunrise, the Drik convention.
End times are found by bisection on the relevant angle, so they are exact rather
than interpolated from a table.

**The Malayalam date.** The Malayalam calendar is *solar*. A month begins at a
sankranti — the moment the Sun's sidereal longitude enters a new rasi. Kerala's
rule for which civil day that is: divide the daylight into five equal parts; if
the sankranti falls within the first three (before *aparahna*), that same day is
the 1st, otherwise the next day is. Tamil Nadu, Bengal and Odisha each use a
different rule, which is why their solar dates sometimes differ by a day.

**The Kollam year** increments at Chingam 1. ME = CE − 824 for Chingam through
Dhanu, CE − 825 for Makaram through Karkidakam.

**Lunar festivals** use the amanta lunar month, named after the sankranti that
falls inside it. Observances that are not reckoned at sunrise use their proper
reference moment — nishita (midnight) for Sivarathri and Janmashtami, aparahna
for Vijayadashami, pradosha for Lakshmi Puja.

**Moon phase** comes from the elongation between Moon and Sun; the illuminated
fraction is (1 − cos elongation) / 2. Moonrise and moonset are found by sampling
the topocentric altitude every 20 minutes across the day and refining each
crossing, which handles the days the Moon skips a rise entirely. Eclipses are
classified from the Moon's ecliptic latitude at the syzygy against the Earth's
umbral and penumbral radii (lunar) or the shadow-axis distance gamma (solar).

**The birth star (janma nakshatra)** is the nakshatra the Moon occupies at the
*moment of birth* — not the one running at sunrise. Those two answers differ on
any day when the star changes, which is most days. The app therefore treats the
time of birth as the real input: given a time it computes the exact nakshatra and
pada, and warns when the birth falls within 45 minutes of a boundary so an
approximate time can be treated with suspicion. With no time it lists the day's
nakshatras and their windows and makes you pick one.

Worked example — 30 March 1989, Thrissur. Moolam runs until 11:00 AM IST, then
Pooradam takes over until 11:13 AM the next morning. Sunrise was 6:24 AM, so
"nakshatra at sunrise" answers Moolam, but anyone born after 11:00 AM that day is
Pooradam. The sunrise convention labels the *day* in a panchangam; it does not
determine a *person's* star.

**Which star belongs to a date.** The first star listed is the one running at
*local sunrise* — that is the day's star in every Kerala calendar. Because
sunrise depends on where you are, so does the answer, and two places in different
timezones can legitimately disagree.

A worked example, 22 January 2021. Bharani ended at 6:41 PM IST. Sunrise in
Thrissur was 6:48 AM IST, well inside Bharani, so Thrissur's star was Bharani.
Sunrise in Dallas was 7:27 AM CST — which is 6:57 PM IST, sixteen minutes after
Bharani ended — so Dallas's star was Karthika. Neither is wrong; they are
different skies. Whenever the selected place is outside Indian time and its star
differs from Kerala's, the day detail says so and gives both, because Mathrubhumi
and Manorama always print Kerala timings.

**How many stars a date has.** A nakshatra lasts about 24 hours 24 minutes on
average, so on most calendar dates one ends and the next begins — the app lists
both, with the end time of each. About 14 dates a year are covered by a single
nakshatra, and about 11 carry three because a short one fits entirely inside.
Note this counts the *calendar date*, midnight to midnight, which is what a
reader of a wall calendar expects; the panchangam day used for tithi, Rahu Kalam
and festival rules still runs sunrise to sunrise.

**Timezones** come from each location's IANA zone, resolved through the browser's
own `Intl` database. That means daylight saving is handled properly — London
sunrise in July is reported in BST, New York in EDT — and it still works with no
network, because the tz database ships inside the browser. Historical rule
changes are covered too. Add a custom place and you pick its zone from a list.

**Star birthdays** are the day the janma nakshatra returns inside the same
Malayalam solar month. A day is taken to carry every nakshatra from the one
running at its sunrise up to the one running at the next sunrise — so a short
nakshatra that begins and ends between two sunrises still belongs to a day, and a
nakshatra longer than 24 hours yields one birthday rather than two.

---

## Accuracy

`npm test` checks 109 computed values against independently published data:

| Check | Result |
|---|---|
| Equinoxes and solstices 2025–26 | within 1 minute |
| New and full moons (incl. the 2026 eclipses) | within 1 minute |
| Sankranti moments vs. drikpanchang.com | within 2 minutes |
| Kochi sunrise / sunset | within 1 minute |
| Chingam 1, Vishu, Makaram 1, Onam dates | exact |
| Malayalam day sequence, 20 years × 3 timezones | no gaps |
| Every eclipse 2024–2027, date and type | 17 of 17 correct |
| Moon perigee / apogee distances | within range |
| Full moon rises within minutes of sunset | 3 minutes |
| Nakshatra end time vs. drikpanchang (27 Jul 2026, Delhi) | 1 minute |
| 1989 eclipses, date and type | 4 of 4 correct |
| Birth star at a given time of day | matches the nakshatra windows |
| Daylight saving for London / New York / Sydney | correct in both seasons |
| Malayalam day sequence at the 1900 end of the range | no gaps |
| Every built-in place: valid zone, coordinates, unique id | 194 of 194 |
| Dallas vs Thrissur on 22 Jan 2021 | correctly disagree |
| Coordinate → nearest town matching | exact for Thrissur, Kochi, Dubai, Dallas |

**Known limits.** A festival whose date hinges on a tithi boundary can differ by
a day from any particular almanac — traditional panchangams disagree with each
other in exactly those cases, so treat the app as a very good guide rather than
as the final word for a muhurtham. Islamic (Hijri) dates are not included, since
they depend on local moon sighting rather than calculation. Sunrise is geometric
(−0.833° for refraction) and does not account for terrain or elevation. Eclipse
entries give date and type only — local visibility and contact times would need
full Besselian elements and are not computed.

---

## Birthday reminders — what actually works where

Saved people live in `localStorage`; the derived queue of reminder instants is
mirrored into IndexedDB, because that is the only storage a service worker can
read. Nothing leaves the phone and there is no push server.

| | Android (Chrome, installed) | iPhone (Safari, added to Home Screen) | Desktop browser |
|---|---|---|---|
| Notification while app is open | yes | yes | yes |
| Notification while app is closed | yes — via Periodic Background Sync | **no** | yes, if the browser is running |
| Missed reminders shown on next open | yes | yes | yes |

The iPhone limitation is the important one: iOS does not let a web app run in the
background, and there is no scheduled-notification API on the web. A reminder that
came due while the app was closed is delivered the moment you next open it. Two
ways around it if that matters:

1. Set the lead time to a few days, so a reminder is waiting whenever you next open
   the app rather than arriving late on the day itself.
2. Build the native iOS app with Capacitor and add `@capacitor/local-notifications`,
   which schedules real OS-level notifications:

   ```bash
   npm install @capacitor/local-notifications
   npx cap sync ios
   ```

   Then in `birthdays.js`, alongside `rebuildQueue()`, call
   `LocalNotifications.schedule({ notifications: items.map(...) })`. The reminder
   queue is already in exactly the shape that API expects — `{ title, body, ts }` —
   so it is a small change rather than a rewrite.

Notifications also require the page to be served over HTTPS (or `localhost`).
They will not work from a `file://` URL.

---

## Adding a location

Easiest is in the app: tap the location button, then *Add a place manually*, and
give it a name, latitude, longitude and timezone. Long-pressing a spot in Google
Maps shows the two coordinates. That place is stored on the phone and appears in
the list from then on.

To ship one with the app instead, add a row to `www/places.js`:

```js
{ id: 'xyz', name: 'Town', ml: 'ടൗൺ', lat: 10.0, lon: 76.0,
  zone: 'Asia/Kolkata', tz: 5.5, group: 'Kerala' }
```

`lat` is positive north, `lon` positive east. `zone` is an IANA timezone name and
does the real work; `tz` is only a fallback offset for environments without
`Intl`.

## Licence

Yours to use, modify and publish. The astronomical series are from Meeus's
*Astronomical Algorithms* and the published VSOP87 tables, both freely usable.
