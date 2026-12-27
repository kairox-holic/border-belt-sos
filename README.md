# Border-Belt SOS - Offline SOS & Mesh Alert PWA

Offline-first emergency app for Poonch, Rajouri and the border belts. It has no build step and no dependencies. Total size is about 150 KB, so any phone or laptop can run it.

## Demo link (for judges)

- SOS app: https://kairox-holic.github.io/border-belt-sos/
- Rescue Command Dashboard: https://kairox-holic.github.io/border-belt-sos/dashboard.html

The link uses HTTPS, so the microphone (voice note) and offline install work on a phone. This free static host has no relay server. For the demo, open the SOS app and the dashboard in two tabs of the same browser (or on the same device). They talk through the browser mesh channel. For the phone-to-laptop relay server demo, run `node server.mjs` on the laptop as shown below.

## Run it

```bash
node server.mjs
```

Open:
- SOS app (phone or laptop): http://127.0.0.1:8080/
- Rescue Command Dashboard (laptop): http://127.0.0.1:8080/dashboard.html

For a phone on the same Wi-Fi:

```bash
HOST=0.0.0.0 node server.mjs
```

Open the printed Wi-Fi address on the phone. For the service worker (install + offline start), use `http://localhost` on the laptop, or host the folder on any HTTPS static host (GitHub Pages, Netlify and similar).

Voice note needs a secure page. Browsers block the microphone on a plain `http://` Wi-Fi address. On a phone, record voice in one of these ways:
- Open the app from an HTTPS host (GitHub Pages, Netlify and similar).
- Connect the phone by USB and run `adb reverse tcp:8080 tcp:8080`, then open `http://localhost:8080/` on the phone.
- For a quick demo, add the Wi-Fi URL in Chrome on the phone at `chrome://flags/#unsafely-treat-insecure-origin-as-secure` and restart Chrome.

The app also works as plain static files. Without `server.mjs`, the demo still runs between tabs of one browser through a local mesh channel.

## What is inside

- **One-tap SOS home**: a giant red SOS button, a 3-second countdown with vibration and beep, slide-to-cancel (or tap to cancel).
- **Category icons (no text needed to scan)**: Medical, Landslide / Flood, Security / Fire, Trapped.
- **Hold-to-record voice note**: up to 5 seconds, opus-compressed, stored with the SOS in the offline queue. Voice-to-text is added when the browser supports it.
- **Header**: EN | हिंदी | डोगरी switch, light/dark toggle, and the Demo switch in the corner.
- **Offline banner + mesh radar**: "No Internet. Your SOS + GPS location is saved safely..." and the radar messages "Searching for nearby devices...", "2 nearby phones found to relay SOS".
- **Status badges**: Saved Offline - Waiting for Signal, Sent via Mesh, Delivered.
- **Survival tab (pre-cached)**: first-aid cards with picture icons and short steps, emergency helplines, hospitals and control rooms for Poonch, Rajouri and Jammu, shelter points.
- **My SOS tab**: offline queue and history, "Send now", "Clear delivered", dashboard link.
- **Rescue Command Dashboard**: live alert feed with GPS, accuracy, mesh hops, voice note playback and map link. It sends a delivery receipt back to the sender.
- **Service worker + manifest**: installable PWA, works fully offline after the first visit. All data stays in the browser (localStorage), no accounts, no login.

## Hackathon demo script

1. Start `node server.mjs` on the laptop. Open the SOS app in one tab and the dashboard in a second tab (or on the phone using the Wi-Fi address).
2. On the SOS app, turn on **Demo** in the top-right corner (or switch off Wi-Fi/data).
3. Optional: pick an icon (for example Medical) and hold the mic button to record a voice note.
4. Press the giant SOS button. The countdown shows 3-2-1. Slide to cancel, or let it finish.
5. The banner shows the offline message. The radar shows "Searching for nearby devices...", then "1 nearby phone found...", then "2 nearby phones found to relay SOS".
6. Status changes from "Saved Offline - Waiting for Signal" to "Sent via Mesh".
7. The dashboard shows the SOS live with location and voice note, and marks it DELIVERED. The phone badge changes to "Delivered" and the radar says "Delivered to Rescue Desk".
8. Open Guides and switch to हिंदी or डोगरी. Show the offline first-aid cards and helplines.

Note: Demo mode simulates the offline radio link. The alert really moves to the dashboard tab through a browser mesh channel (BroadcastChannel), or through the relay server when the phone and laptop share Wi-Fi. Real Bluetooth or Wi-Fi Direct radio delivery is not part of this prototype.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `css/app.css`, `js/app.js` | SOS app |
| `js/i18n.js` | English, Hindi, Dogri text |
| `js/data.js` | First aid, helplines, hospitals, shelters |
| `dashboard.html`, `css/dashboard.css`, `js/dashboard.js` | Rescue Command Dashboard |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA offline cache + install icons |
| `server.mjs` | Static host + live relay API (no dependencies) |

## Data sources

Helpline numbers are national numbers (112, 108, 102, 100, 101, 1070, 1098, 1091, 1090). Hospital and control room numbers are from the Poonch, Rajouri and Jammu district websites and the Rajouri district emergency operation centre. Check them before real use.
