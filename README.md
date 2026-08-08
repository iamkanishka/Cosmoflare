# ☀️ Cosmoflare

**Real-time space weather monitoring for your pocket.**

Cosmoflare pulls live data from NASA's [DONKI](https://ccmc.gsfc.nasa.gov/tools/DONKI/) (Database Of Notifications, Knowledge, Information) database and turns it into a fast, native mobile dashboard — solar flares, coronal mass ejections, geomagnetic storms, aurora visibility, and a live 3D solar system, all in one app.

Built with **NativeScript + Angular**, running as a true native app on iOS and Android from a single TypeScript codebase.

---

## 📱 Demo

<p align="center">
  <img src="https://raw.githubusercontent.com/iamkanishka/Cosmoflare/refs/heads/master/assets/cosmoflare-thumbnail.png"  >
</p>

**Quick walkthrough:**

1. **Onboarding** — a 4-slide intro explains solar flares, CMEs, geomagnetic storms, and aurora before you land on the live dashboard.
2. **Home** — an at-a-glance threat level ("Quiet" → "Active" → "Extreme"), current Kp index, and a live-rendered Sun.
3. **Flares / CME / Geomag** — dedicated trackers per event type, each with live stats, classification, and a simulated journey from Sun to Earth.
4. **System** — a live 3D heliocentric simulation of all 8 planets with adjustable simulation speed and zoom.
5. **Aurora** — visibility forecast by latitude, tied to the current/predicted Kp index.
6. **Events** — a searchable, filterable chronological timeline of every tracked event, with bookmarking.
7. **Settings** — control notification thresholds, data refresh interval, and display preferences.

---

## ✨ Features

- 🔭 **Live NASA DONKI data** — solar flares (FLR), coronal mass ejections (CME), and geomagnetic storms (GST), polled on a configurable interval.
- 🌍 **Geomagnetic monitor** — real-time Kp index with the NOAA G1–G5 storm scale.
- ✦ **Aurora forecast** — visibility windows by latitude tied to current storm activity.
- 🪐 **Live 3D solar system** — heliocentric orbit simulation with adjustable speed (1× → 10,000×) and zoom.
- ◉ **Event timeline** — full searchable history with severity, filtering, and bookmarks.
- 🔔 **Local push notifications** — configurable alerts for X/M-class flares, Earthbound CMEs, and G3+ storms.
- ⚙️ **Configurable refresh interval** — 15m / 30m / 1h / 3h polling.
- 🌓 **Dark, space-themed UI** throughout, built for at-a-glance readability.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Framework | [NativeScript](https://nativescript.org/) 9 + [Angular](https://angular.dev/) 18 |
| Language | TypeScript |
| Data source | [NASA DONKI API](https://api.nasa.gov/) |
| Local notifications | `@nativescript/local-notifications` |
| Theming | `@nativescript/theme` |
| Platforms | iOS & Android |

---

## 📂 Project Structure

```
src/
├── app/
│   ├── app.module.ts, app-routing.module.ts   # Root module & routing
│   ├── app.component.ts                        # Root shell (single page-router-outlet)
│   ├── core/
│   │   ├── services/                            # NasaApiService, NotificationService, etc.
│   │   └── models/                               # Typed DONKI response models
│   ├── shared/                                   # Shared components & pipes
│   └── features/
│       ├── onboarding/                           # 4-slide first-run intro
│       ├── tabs/                                  # Bottom tab shell (8 tabs)
│       ├── home/                                  # Dashboard / threat summary
│       ├── flares/ solar-flares/                 # Solar flare tracker
│       ├── cme/                                   # CME tracker
│       ├── geomag/                                # Geomagnetic storm monitor
│       ├── solar-system/                          # Live 3D orbit simulation
│       ├── aurora-simulation/                     # Aurora visibility forecast
│       ├── event-timeline/                        # Searchable event history
│       └── settings/                              # Preferences & notification config
├── App_Resources/                                 # Native Android/iOS resources (icons, splash, themes)
└── app.css, app.android.scss, app.ios.scss        # Global styling
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [NativeScript CLI](https://docs.nativescript.org/setup/): `npm install -g nativescript`
- For Android: Android Studio + an emulator or a device with USB debugging enabled
- For iOS: Xcode (macOS only) + an iOS Simulator or a device

Verify your setup:

```bash
ns doctor android   # or: ns doctor ios
```

### Installation

```bash
git clone <your-repo-url>
cd cosmoflare
npm install
```

### NASA API Key

The app calls `api.nasa.gov/DONKI`. By default it works with NASA's shared `DEMO_KEY`, but that key is rate-limited. For reliable use, grab a free key at [api.nasa.gov](https://api.nasa.gov/) and set it wherever `getApiKey()` is configured in `src/app/core/services/nasa-api.service.ts`.

### Run the app

```bash
# Android
ns run android

# iOS (macOS only)
ns run ios
```

For a clean rebuild after native resource changes (icons, splash screen, `App_Resources`):

```bash
ns clean
ns run android --clean
```

### Build for release

```bash
ns build android --release
ns build ios --release
```

---

## ⚙️ Configuration

| Setting | Location | Default |
|---|---|---|
| Data refresh interval | Settings → Data Refresh | 30 minutes |
| Flare/CME/Geomag/Aurora alert toggles | Settings → Notifications | All on |
| Display: WebGL animations | Settings → Display | On |
| Display: show times in UTC | Settings → Display | Off (device local time) |

---

## 🧭 Roadmap Ideas

- [ ] Widget / home-screen glanceable summary
- [ ] Historical charting (Kp trends over time)
- [ ] Push notifications via a backend (not just scheduled local ones)
- [ ] Tablet-optimized layouts

---

## 📄 License

Add your license of choice here (MIT, Apache-2.0, etc.).

---

## 🙏 Acknowledgements

- Data provided by [NASA's DONKI](https://ccmc.gsfc.nasa.gov/tools/DONKI/) service.
- Built with [NativeScript](https://nativescript.org/) and [Angular](https://angular.dev/).
