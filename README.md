# NightSky — Mobile Stargazing & Constellation Finder

> **Disclaimer — Educational Purposes Only:** This project is provided strictly for educational and casual stargazing purposes. Star, planet, Moon, and constellation positions are low-precision approximations calculated in the browser and must **not** be used for navigation, aviation, marine, or other critical purposes. External photos, videos, and summaries are fetched from public sources (NASA Image & Video Library, Wikipedia, and CDS DSS2) and belong to their respective owners/agencies.

A fast, zero-build, mobile-first Single Page Application (SPA) for stargazing and looking up constellations. Runs completely in the browser with no API keys or backend required — ready to deploy straight to **GitHub Pages**.

## Search Engine Indexing

This site includes both `robots.txt` (`Disallow: /`) and `<meta name="robots" content="noindex, nofollow, noarchive" />` to discourage search engine indexing. Note that because free GitHub Pages repositories are public, anyone with the direct link can still view the page or source code.

## Features

- **Interactive Sky Dome**: Real-time overhead sky chart computed from J2000 star coordinates and Local Sidereal Time (LST).
- **Touch Controls**: Drag to rotate your heading, pinch (or scroll) to zoom, and tap any star or constellation to inspect details.
- **Live Compass Mode**: Uses your phone's `DeviceOrientationEvent` sensor (with iOS permission prompt support) to rotate the sky chart as you turn.
- **Constellation & Star Lookup**: Search 26 iconic Northern & Southern Hemisphere constellations and 158 catalog stars. Filter by **Visible Now**, **North**, **South**, or **Stars**, and jump straight to any target on the sky dome.
- **Red Night-Vision Mode**: One-tap toggle to switch the entire app to low-luminance red so your eyes stay dark-adapted outdoors.
- **Time Travel & Location**: Use GPS, pick a city preset, enter custom latitude/longitude, or scrub ±12 hours / jump to any date to preview tonight's sky.
- **Moon Phase & Twilight Status**: Shows current illumination percentage and sky condition (Dark Night, Twilight, or Daylight preview).
- **Installable Web App**: Includes `manifest.json` and `icon.svg` so you can add it to your iPhone or Android home screen.

## Deploy to GitHub Pages (No Build Step Needed)

1. **Create a new repository** on GitHub (e.g., `nightsky`).
2. **Push these files** to the root of the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial NightSky SPA"
   git branch -M main
   git remote add origin https://github.com/<your-username>/nightsky.git
   git push -u origin main
   ```
3. **Enable GitHub Pages**:
   - Open your repository on GitHub.
   - Go to **Settings → Pages**.
   - Under **Build and deployment**, set **Source** to **Deploy from a branch**.
   - Select **Branch: `main`** and folder **`/ (root)`**, then click **Save**.
4. **Open on your phone**:
   - After ~1 minute, visit `https://<your-username>.github.io/nightsky/`.
   - Optional: tap **Share → Add to Home Screen** (iOS) or **Menu → Install app** (Android).

## Local Preview

Because the app uses ES modules (`<script type="module">`), serve it over HTTP locally rather than double-clicking `index.html`:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Project Structure

```text
.
├── index.html      # Single-page app shell
├── css/
│   └── styles.css  # Mobile-first OKLCH styles & red night mode
├── js/
│   ├── catalog.js  # J2000 star catalog, 26 constellations & city presets
│   ├── astro.js    # Sidereal time, Alt/Az math, Moon phase & projection
│   └── app.js      # Canvas sky renderer, gestures, compass & UI logic
├── manifest.json   # Home-screen install metadata
├── icon.svg        # App icon
└── .nojekyll       # Ensures clean static serving on GitHub Pages
```
