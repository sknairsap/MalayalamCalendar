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
│   ├── manifest.webmanifest  makes it installable
│   ├── sw.js                 service worker → works fully offline
│   └── icons/                app icons (192 / 512 / 1024 / maskable)
├── test/verify.js            32 regression checks against published data
├── capacitor.config.json     native app configuration
├── package.json
└── README.md
```

## Features

- **Month grid** — Gregorian date, Malayalam date, Malayalam month + Kollavarsham
  year, nakshatra for every day; festivals and holidays marked in red.
- **Day detail** — nakshatra / tithi / yoga / karana with their exact end times,
  paksha, moon rasi, sun rasi, lunar month, sunrise, sunset, Rahu Kalam,
  Gulika Kalam, Yamaganda and Abhijit muhurtham.
- **32 locations** — all 14 Kerala districts, Guruvayur, Sabarimala, the metros,
  and the Gulf / UK / US / Australia diaspora cities. Every timing is recomputed
  for the location you pick.
- **Birth star finder** — enter a date (and optionally a time) of birth to get the
  janma nakshatra, its pada, the Malayalam birth date, and the next five
  Malayalam star birthdays.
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

---

## Accuracy

`npm test` checks 32 computed values against independently published data:

| Check | Result |
|---|---|
| Equinoxes and solstices 2025–26 | within 1 minute |
| New and full moons (incl. the 2026 eclipses) | within 1 minute |
| Sankranti moments vs. drikpanchang.com | within 2 minutes |
| Kochi sunrise / sunset | within 1 minute |
| Chingam 1, Vishu, Makaram 1, Onam dates | exact |
| Malayalam day sequence, 20 years × 3 timezones | no gaps |

**Known limits.** A festival whose date hinges on a tithi boundary can differ by
a day from any particular almanac — traditional panchangams disagree with each
other in exactly those cases, so treat the app as a very good guide rather than
as the final word for a muhurtham. Islamic (Hijri) dates are not included, since
they depend on local moon sighting rather than calculation. Sunrise is geometric
(−0.833° for refraction) and does not account for terrain or elevation.

---

## Adding a location

Append to the `PLACES` array in `www/panchang.js`:

```js
{ id: 'xyz', name: 'Town', ml: 'ടൗൺ', lat: 10.0, lon: 76.0, tz: 5.5 }
```

`lon` is positive east, `tz` is the fixed UTC offset in hours. Places that
observe daylight saving will be off by an hour during DST — for Kerala and the
Gulf this never applies.

## Licence

Yours to use, modify and publish. The astronomical series are from Meeus's
*Astronomical Algorithms* and the published VSOP87 tables, both freely usable.
