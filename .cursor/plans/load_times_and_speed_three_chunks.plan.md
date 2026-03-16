---
name: Load times and speed (3 chunks)
overview: Make the experience faster by parallelizing fetches, deferring Cesium, and trimming delays. Broken into 3 implementation chunks so work can be done incrementally without losing any items.
todos: []
isProject: false
---

# Load times and making the experience faster (3 chunks)

## Load timeline (current behavior) — reference

- **Initial load:** HTML, fonts, Vue, Cesium script + CSS parse; `onMounted` runs `initCesium()` which loads Google Photorealistic 3D Tileset. User sees search UI while Cesium/tiles load.
- **On search:** `isFetching = true` → "Generating spatial and cultural assets..." then: (1) Geocode, (2) Wikipedia, (3) Pexels, (4) Pixabay, (5) Weather current, (6) Weather forecast, (7) Alerts + AQ parallel, (8) Gemini x3 parallel, (9) parse + maybe immerse_lines, (10) Gemini immerse_facts, (11) fetchGooglePlaces, (12) setTimeout 800ms → Immerse.

**Bottlenecks:** Cesium on first load; long sequential waterfall after geocode; weather sequential; immerse_facts after first Gemini batch; Places at the end; 800ms delay.

---

# CHUNK 1 — Parallelize post-geocode and weather (biggest win)

**Goal:** Replace the long sequential chain after geocode with one parallel batch, and shorten weather to one round-trip.

**File:** [instafan-vue/public/index.html](instafan-vue/public/index.html)

### 1.1 Parallelize weather inside `fetchImmerseWeather`

- In `fetchImmerseWeather(lat, lng)` (around lines 2418–2480): replace the two sequential `fetch` calls (currentConditions, then forecast/days) with `Promise.all([fetch(currentConditions...), fetch(forecast/days...)])`.
- Build `current`, `forecastDays`, and `forecastSummary` from the two responses as today. Return the same shape `{ current, weatherSummary, forecastDays }`.

### 1.2 Parallelize all fetches that only need mapTarget or searchQuery

- In `startDiscovery()`, right after resolving geocode and setting `mapTarget`, `destAddress`, and `destEditorial` (and `wikiExt` from editorial if present):
  - Run **one** `Promise.all` with: Wikipedia proxy, Pexels videos, Pixabay proxy videos, `fetchImmerseWeather(mapTarget.lat, mapTarget.lng)`, `fetchWeatherAlerts(mapTarget.lat, mapTarget.lng)`, `fetchAirQuality(mapTarget.lat, mapTarget.lng)`, and `fetchNearbyPlaces()` (expose and use the same function as `fetchGooglePlaces`).
  - Destructure or assign results to: `wikiExt` (from Wiki), `videoEntries` / `orderedVideos` / `mediaCredits` (from Pexels + Pixabay), `weatherResult` (from fetchImmerseWeather), `weatherAlerts.value`, `weatherAirQuality.value`, and `places` (from fetchNearbyPlaces; ensure it sets `places.value` and `placesLoading.value` in the existing way or adapt).
  - Remove the current sequential order: no separate await Wiki, then Pexels, then Pixabay, then fetchImmerseWeather, then alerts+aq, then later fetchGooglePlaces.
- Keep editorial summary handling (destEditorial) from the first Places response; keep building `destContext` after this parallel batch using editorial, wikiExt, and weatherResult.weatherSummary.
- Then run the existing Gemini batch (overview, immerse_weather_slides, destination_weather_practicals) as today.

**Deliverable:** Geocode → one parallel batch (Wiki, Pexels, Pixabay, Weather, Alerts, AQ, Places) → build destContext → Gemini x3. Weather is two requests in parallel inside fetchImmerseWeather.

---

# CHUNK 2 — Add immerse_facts to Gemini batch and trim delay

**Goal:** Remove one Gemini round-trip by including immerse_facts in the first Gemini batch; reduce perceived delay before Immerse.

**File:** [instafan-vue/public/index.html](instafan-vue/public/index.html)

### 2.1 Add immerse_facts to the first Gemini batch

- Where you currently have `Promise.all([callGroundedGemini('overview', ...), callGroundedGemini('immerse_weather_slides', ...), callGroundedGemini('destination_weather_practicals', ...)])`, add a fourth call: `callGroundedGemini('immerse_facts', destContext)`.
- Destructure the fourth result as e.g. `factsResp` (or include in the array and take index 3).
- After parsing `immerse_weather_slides` and building the Vibe / Close Up / Perspective slides, use the already-resolved `factsResp` to build the Facts slide (same logic as today: trim, add to `arr`, push to slides). Remove the standalone `const factsResp = await callGroundedGemini('immerse_facts', destContext)` that currently runs later.
- Ensure fallback when factsResp is null/empty (e.g. "Key facts about this place.") is unchanged.

### 2.2 Reduce the 800 ms delay before Immerse

- In the `finally` block of `startDiscovery()` (around 2164–2170), change `setTimeout(..., 800)` to a shorter value (e.g. 0 or 200–300 ms), or remove the timeout and set `isFetching = false`, `currentStage = 'immerse'`, and `toggleFlight` directly (or after a minimal 0 ms timeout if needed for Vue reactivity). Document that the delay was reduced for faster perceived transition.

**Deliverable:** Four Geminis in one batch; no separate await for immerse_facts; shorter or no fixed delay before showing Immerse.

---

# CHUNK 3 — Defer Cesium and optional preconnects

**Goal:** Faster initial page load and time-to-interactive by not loading Cesium until needed; optional preconnect hints for APIs.

**File:** [instafan-vue/public/index.html](instafan-vue/public/index.html)

### 3.1 Defer Cesium initialization

- **Option A (recommended):** Do not call `initCesium()` in `onMounted`. Instead, call `initCesium()` when transitioning to Immerse (e.g. in the same code path where you set `currentStage.value = 'immerse'` and run `toggleFlight`), or at the start of `startDiscovery()`. Make `initCesium` idempotent: if `cesiumViewer` is already set, return early so it only runs once. Ensure all Cesium-dependent code (`flyCesiumCinematic`, `toggleFlight`, `flyCesiumInteractive`, `framePlaces`, etc.) guards on `cesiumViewer` (they likely already do) or waits until the viewer exists; if the user reaches Immerse before Cesium is ready, show a small “Loading map…” or keep the spinner until `initCesium` resolves.
- **Option B:** Keep calling Cesium from `onMounted` but load the Cesium script (and optionally the tileset) lazily via dynamic script injection when the user focuses the search box or clicks a suggestion. More invasive; only if you need Cesium script deferred but still want early init.

### 3.2 Optional: preconnect to API origins

- In `<head>`, add `<link rel="preconnect" href="https://places.googleapis.com" />`, and similarly for `https://weather.googleapis.com`, your proxy origin (e.g. same as `window.location.origin` for proxy), `https://api.pexels.com`, and Pixabay if used. Optionally add `dns-prefetch` for the same hosts. This reduces connection setup time when the first request to each domain runs.

**Deliverable:** Cesium and 3D tileset load only when user moves toward Immerse (or on first search), so initial load is lighter; optional preconnects in head for API domains.

---

## Summary table (nothing dropped)

| Chunk | Items |
|-------|--------|
| **1** | Parallelize weather (current + forecast) in fetchImmerseWeather; parallelize after geocode: Wiki, Pexels, Pixabay, Weather, Alerts, AQ, fetchNearbyPlaces in one Promise.all; then destContext and Gemini x3 as today. |
| **2** | Add immerse_facts to the first Gemini Promise.all (4 Geminis); remove standalone immerse_facts await; reduce or remove 800 ms delay before Immerse. |
| **3** | Defer initCesium until Immerse or startDiscovery (idempotent); optional preconnect (and dns-prefetch) for places, weather, proxy, pexels, pixabay. |

Implement in order 1 → 2 → 3 for safest, incremental gains.
