# Payload breakdown: 50 users × 100 points of interest

Estimate of API and network usage when **50 users** each **search or navigate through 100 POIs** (places) in a session. Assumes fallback-primary flow: **Street View is requested only when the user clicks Explore** (not on every search/POI click).

---

## Per-user, per-POI actions (typical)

| Action | Before (old flow) | After (fallback-primary) |
|--------|--------------------|---------------------------|
| Search or click place | Geocode + Street View (getPanorama) + Mapillary + Pexels | Geocode + Mapillary + Pexels only |
| Click Explore | (already loaded) | getPanorama + Street View tiles |

---

## 1. Google Maps Platform

| API | Est. requests (50 users × 100 POIs) | Notes |
|-----|--------------------------------------|------|
| **Geocoding** | 5,000–500 | 1 per unique search/place; cache (session + `SEARCH_CACHE_MAX_ENTRIES`) can reduce repeats. Upper bound 5,000; with cache often 500–2,000. |
| **Places (Search Nearby)** | 5,000–500 | 1 per place for route nav (POI list); cache in `setSearchCache` reduces. |
| **Street View (getPanorama)** | 50–5,000 | **Only when user clicks Explore.** If each user explores 1× per session ≈ 50; if every user opens Explore for every POI = 5,000. Realistic: 500–2,000. |
| **Street View tiles (lh3.ggpht.com)** | 0–many | Only after getPanorama in Explore. ~hundreds of tile requests per panorama; rate-limited (429). With Explore-only, tile load is much lower than before. |

---

## 2. Pexels

| Call | Est. requests | Notes |
|------|----------------|------|
| **Photos search** | 5,000–1,000 | 1 per place view; `fetchPexelsMedia` uses keyword (city/POI name). Cache by `cacheKey` (query) reduces. |
| **Videos search** | 5,000–1,000 | 1 per place view (same as above). |
| **Total Pexels** | 10,000–2,000 | 2 calls per place (photos + videos); cache cuts repeats for same query. |

---

## 3. Mapillary (via proxy-mapillary.php)

| Call | Est. requests | Notes |
|------|----------------|------|
| **Image search (lat/lng)** | 5,000–1,000 | 1 per place in `applyPlaceUpdateWithoutStreetView` (and in setStreetViewAtLatLng when in Explore). No app-level cache; proxy may cache. |

---

## 4. LM Studio / Insta AI (proxy-lmstudio.php)

| Call | Est. requests | Notes |
|------|----------------|------|
| **Chat / location summary** | 50–5,000 | Depends on usage: “Tell me about X” and Explore chat. 1–2 per place per user → 5,000–10,000; more likely 1–5 per user → 50–250. |

---

## 5. Summary table (50 users × 100 POIs)

| Provider | Lower bound (cached / light use) | Upper bound (no cache / heavy use) |
|----------|-----------------------------------|-------------------------------------|
| Google Geocoding | 500 | 5,000 |
| Google Places | 500 | 5,000 |
| Google Street View (getPanorama) | 50 | 5,000 |
| Google Street View (tiles) | 0 | High (only in Explore) |
| Pexels (photos + videos) | 2,000 | 10,000 |
| Mapillary | 1,000 | 5,000 |
| LM Studio (AI) | 50 | 5,000 |

---

## 6. Impact of fallback-primary + Explore-only Street View

- **Before:** Every search and every POI click triggered getPanorama + tiles → high 429 risk from `lh3.ggpht.com`.
- **After:** Street View runs only when the user clicks **Explore** and the **Street View** tab is used.
  - Fewer getPanorama calls.
  - Fewer tile requests; 429s should drop for normal browsing.
  - Geocoding, Places, Pexels, and Mapillary unchanged per place view; only Street View is deferred to Explore.

---

## 7. How to run acceptance tests

From the project root, with the app served at `http://localhost:8888/peopleandplaces-google-maps` (e.g. MAMP):

```bash
npm run test
# or
npx playwright test
```

Tests live in `tests/acceptance.spec.js` and cover search, recent search, carousel, fallback, and integration. With fallback-primary, tests that expect gallery/fallback after search still pass; Street View–specific behavior only runs after entering Explore.
