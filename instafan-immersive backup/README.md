# Instafan Immersive

Self-contained **3-stage immersive travel experience**: Search → Immerse → Plan. Copy this folder anywhere and run it with a PHP-capable server (e.g. MAMP, or `php -S 0.0.0.0:8080`).

## What’s in this folder

- **index.html** – Full app (Vue 3, Cesium, single page). All proxy URLs are relative so it works no matter where you deploy.
- **style.css** – All styles for the 3 stages and modals.
- **proxy-wikipedia.php**, **proxy-pixabay.php**, **proxy-gemini-grounded.php** – Server proxies (no API keys in client for these).
- **docs/HOOKS.md** – Integration hooks from the design doc: every API (Geocoding, Places, Wikipedia, Mapillary, Pexels, Pixabay, 3D Tiles, Map Tiles, Place Details) with endpoints, params, and “when to build.” Use this when you’re ready to add or extend features.
- **design-reference.html** – Optional POI content reference page: live examples of each API (same as design doc), using this folder’s proxies. Handy for testing and for building out the hooks in HOOKS.md.

## Run locally

1. Serve the folder with PHP (e.g. MAMP docroot, or from this directory):
   ```bash
   php -S 0.0.0.0:8080
   ```
2. Open `http://localhost:8080/` (or your MAMP URL).  
   If you’re in a subpath (e.g. `http://localhost/instafan-immersive/`), open that URL; relative paths still work.

## Environment / API keys

- **PHP proxies** read keys from the environment or from a file in this folder:
  - `proxy-gemini-grounded.php`: `GEMINI_API` (or `GEMINI_API_KEY`, `GOOGLE_API_KEY`) from env or from `.env` / `environ.env` / `environ.env.txt`.
  - `proxy-pixabay.php`: `PIXABAY_API` or `PIXABAY_API_KEY` from env or same files.
- **Client (index.html)** still uses:
  - `GOOGLE_API_KEY` – Places, Weather, Cesium 3D Tiles, Place Photos.
  - `PEXELS_API_KEY` – Pexels video/photo search.  
  For production, consider moving these behind your own proxy and not shipping keys in the client.

## Optional: search background video

The Search stage uses a background video:

- **File:** `11892851-hd_1280_720_24fps.mp4`
- **Source:** Pexels or your own asset. Place it in this folder next to `index.html` so the path `11892851-hd_1280_720_24fps.mp4` resolves. If the file is missing, the app still runs; you may see a broken video or fallback.

## Feature checklist (from HOOKS.md)

When you’re ready to build:

- [ ] **Wikipedia** – “About this place” link + extract (proxy already in folder).
- [ ] **Mapillary** – Add `proxy-mapillary.php` and street-level imagery (see HOOKS.md).
- [ ] **3D Tiles** – Preset camera heights for establishing shots.
- [ ] **Map Tiles API** – 2D roadmap and Street View (enable Map Tiles API in Cloud Console).
- [ ] **Place Details** – Opening hours, phone, website, “Open in Google Maps” (API already used; extend UI).

All endpoints, request shapes, and “when to build” are in **docs/HOOKS.md**.
