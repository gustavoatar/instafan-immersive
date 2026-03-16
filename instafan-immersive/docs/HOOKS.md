# Instafan Immersive – Integration Hooks

This document lists **all integration points** from the POI content reference (design). Use it when you’re ready to build out each feature: endpoints, params, and where they plug in.

---

## Design takeaways (from design reference)

- **Location & address:** One-line formatted address, lat/lng, place types.
- **Nearby:** List of POI names + coordinates for “Nearby” or route nav.
- **Copy:** Short Wikipedia blurb + article URL for “About this place”.
- **Media:** Street-level images (Mapillary) and videos (Pexels + Pixabay) by keyword.
- **Context:** Combined JSON we send to Learn AI (or Gemini).
- **3D Photorealistic Tiles:** One endpoint (root.json); use for high-impact establishing shots of cities/landmarks (e.g. Grand Canyon with preset camera heights).
- **Map Tiles API:** 2D map tiles (roadmap), Street View panorama IDs + metadata + tile imagery.
- **Place Details:** Name, address, location, phone, website, opening hours, rating, reviews, photos (refs), types, business status.

---

## 1. Google Geocoding API

**Purpose:** Resolve a place name (e.g. “Grand Canyon”) to address, coordinates, and place types.

**Endpoint:**  
`GET https://maps.googleapis.com/maps/api/geocode/json?address={encoded}&key={GOOGLE_API_KEY}`

**Params:**  
- `address` – search string  
- `key` – Google API key  

**Returns:**  
- `results[0].formatted_address`  
- `results[0].geometry.location` (lat, lng)  
- `results[0].types`  
- `results[0].address_components`  

**When to build:**  
- If you need classic geocoding instead of or in addition to Places (New) Text Search.  
- Current app uses **Places (New) searchText** for destination resolution; this hook is for fallback or address-only flows.

---

## 2. Google Places (New) – searchNearby

**Purpose:** Nearby POIs (e.g. tourist_attractions) for a given center and radius.

**Endpoint:**  
`POST https://places.googleapis.com/v1/places:searchNearby`

**Headers:**  
- `Content-Type: application/json`  
- `X-Goog-Api-Key: {GOOGLE_API_KEY}`  
- `X-Goog-FieldMask: places.displayName,places.location` (or extended: `places.id`, `places.formattedAddress`, `places.rating`, `places.userRatingCount`, etc.)

**Body:**  
```json
{
  "locationRestriction": {
    "circle": {
      "center": { "latitude": 36.0544, "longitude": -112.1401 },
      "radius": 50000
    }
  },
  "includedPrimaryTypes": ["tourist_attraction"],
  "maxResultCount": 12
}
```

**When to build:**  
- Already used in this app for “Nearby Fan Favorites” and POI list.  
- Extend with more `includedPrimaryTypes` (e.g. `museum`, `park`) or different radii.

---

## 3. Wikipedia

**Purpose:** Article title, extract, and link for “About this place” / destination copy.

**Proxy (in this folder):**  
`GET proxy-wikipedia.php?lat={lat}&lng={lng}&name={encodedName}`

**Returns:**  
`{ "title", "extract", "url" }` or `{ "empty": true }` or `{ "error": "..." }`

**When to build:**  
- Already used for destination overview and Gemini context.  
- Add UI: “Explore” / “About this place” with `url` and `extract`.

---

## 4. Mapillary

**Purpose:** Street-level imagery by bounding box near a location.

**Endpoint (needs server proxy):**  
Design reference calls `proxy-mapillary.php?lat={lat}&lng={lng}`.  
Mapillary API: images by bbox or location; proxy hides API key and handles CORS.

**When to build:**  
- Add `proxy-mapillary.php` in this folder.  
- Use for POI or destination “street-level” photo strips/carousels alongside Pexels/Pixabay.

---

## 5. Pexels – video (and image) search

**Purpose:** Videos (and photos) for keyword (e.g. destination name) for carousel/background.

**Endpoint:**  
- Videos: `GET https://api.pexels.com/videos/search?query={encoded}&per_page=10&size=large`  
- Photos: `GET https://api.pexels.com/v1/search?query={encoded}&per_page=8&orientation=landscape`  

**Headers:**  
`Authorization: {PEXELS_API_KEY}`

**When to build:**  
- Already used for Immerse stage videos and POI media.  
- Extend: more per_page, image-only carousels, or mixed media grids.

---

## 6. Pixabay – video (and image) search

**Purpose:** Videos (and images) for keyword; mix with Pexels in carousel.

**Proxy (in this folder):**  
`GET proxy-pixabay.php?type=videos&q={encoded}&per_page=N`  
or `type=images&q=...`

**When to build:**  
- Already used for destination videos.  
- Add image search for POI galleries or “More like this” sections.

---

## 7. Context sent to Learn AI / Gemini

**Purpose:** Combined JSON from geocode + nearby POIs (and optional user position) for grounded AI copy.

**Shape (example):**  
```json
{
  "original_search_term": "Grand Canyon",
  "landmark_name": "formatted_address from geocode",
  "city_region": "from address_components",
  "country": "from address_components",
  "lat": 36.0544,
  "lng": -112.1401,
  "user_lat": null,
  "user_lng": null,
  "distance_km": null,
  "driving_minutes": null,
  "place_types": ["natural_feature", "tourist_attraction"],
  "hours": null,
  "nearby_highlights": ["Place A", "Place B", ...]
}
```

**When to build:**  
- Already used via `proxy-gemini-grounded.php` with `editorialSummary`, `wikipediaExtract`, `placeName`, `weatherSummary`, and optional `placeDetails`.  
- Add user position and distance/driving for “From your location” copy.

---

## 8. 3D Photorealistic Tiles – establishing shots

**Purpose:** High-impact, establishing shots of cities/landmarks. One root endpoint; client requests tiles by view.

**Endpoint:**  
`GET https://tile.googleapis.com/v1/3dtiles/root.json?key={GOOGLE_API_KEY}`

**Returns:**  
3D Tileset manifest (root tile, bounding volume, geometric error, content.url, children). Tiles stream by view frustum (Cesium handles this).

**When to build:**  
- Current app uses Cesium + `createGooglePhotorealistic3DTileset(GOOGLE_API_KEY)` for globe and fly-through.  
- Add preset camera heights (e.g. 15 km, 4 km, 1 km) for “Establishing shot” buttons or guided tour.

---

## 9. Google Map Tiles API (2D + Street View)

**Purpose:** 2D roadmap tiles and Street View (panoIds, metadata, tile imagery). Requires **Map Tiles API** enabled in Google Cloud.

**Endpoints:**  
- Create session: `POST https://tile.googleapis.com/v1/createSession`  
  Body: `{ "mapType": "roadmap" | "streetview", "language": "en-US", "region": "US" }`  
- Viewport (2D): `GET https://tile.googleapis.com/tile/v1/viewport?session=...&key=...&zoom=...&north=...&south=...&east=...&west=...`  
- 2D tile: `GET https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=...&key=...`  
- Street View panoIds: `POST https://tile.googleapis.com/v1/streetview/panoIds?session=...&key=...`  
  Body: `{ "locations": [{ "lat", "lng" }], "radius": 500 }`  
- Street View metadata: `GET .../v1/streetview/metadata?session=...&key=...&panoId=...`  
- Street View tile: `GET .../v1/streetview/tiles/0/0/0?session=...&key=...&panoId=...`

**When to build:**  
- Add 2D map view option (e.g. sidebar or toggle).  
- Add Street View panel or modal for a POI/destination using panoId and tile URL.

---

## 10. Google Place Details

**Purpose:** Full place details: name, address, hours, phone, website, rating, reviews, photos, types, business status.

**Endpoints:**  
- Text Search: `POST https://places.googleapis.com/v1/places:searchText`  
  Body: `{ "textQuery": "Grand Canyon" }`  
  FieldMask: `places.id,places.displayName,places.formattedAddress,places.location`  
- Place Details: `GET https://places.googleapis.com/v1/places/{placeId}`  
  FieldMask: `displayName,formattedAddress,shortFormattedAddress,location,internationalPhoneNumber,nationalPhoneNumber,websiteUri,googleMapsUri,regularOpeningHours,currentOpeningHours,utcOffsetMinutes,rating,userRatingCount,reviews,photos,types,addressComponents,businessStatus,priceLevel,adrFormatAddress`

**When to build:**  
- Already used in this app for POI details (rating, generativeSummary, reviews, neighborhoodSummary, photos).  
- Extend: show opening hours, phone, website, “Open in Google Maps”, or more review snippets.

---

## Proxies in this folder

| File | Purpose |
|------|--------|
| `proxy-wikipedia.php` | Wikipedia geosearch + extract; GET `lat`, `lng`, `name`. |
| `proxy-pixabay.php` | Pixabay videos/images; GET `type`, `q`, `per_page`. Needs `PIXABAY_API` in .env. |
| `proxy-gemini-grounded.php` | Grounded Gemini for overview, immerse lines, POI nuggets, weather practicals; POST JSON `mode`, `context`, optional `prompt`. Needs `GEMINI_API` in .env. |

**Not included (hooks for later):**  
- `proxy-mapillary.php` – add when you want Mapillary street-level imagery.

---

## API keys (client vs server)

- **Client (in index.html):** `GOOGLE_API_KEY`, `PEXELS_API_KEY` – move to env/build-time or keep server-proxied for production.  
- **Server (PHP .env / environ.env):** `GEMINI_API`, `PIXABAY_API` (and optionally `GOOGLE_API_KEY` if you proxy Places/Geocode).

Use this doc when you’re ready to implement or extend any of these features in the immersive app.
