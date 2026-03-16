---
name: Fly-through center and POI dots
overview: Use the top user-rated POI as fly-through anchor, sort places, add white pulsing dots on the globe, and fly over each POI then circle back to main. Delivered in 3 chunks with API testing, UI acceptance testing, and type/validation checks before sign-off.
todos:
  - id: chunk1-rating-sort-center
    content: "Chunk 1: searchNearby rating/count, sort places, flyThroughCenter"
  - id: chunk2-poi-dots
    content: "Chunk 2: PointPrimitiveCollection, pulse, lifecycle"
  - id: chunk3-fly-sequence
    content: "Chunk 3: executeFlightSequence over each POI, circle back, frame"
  - id: api-testing
    content: "API testing: searchNearby response, field mask, error handling"
  - id: ui-acceptance
    content: "UI acceptance: first card = top-rated, dots visible, flight path"
  - id: types-and-lint
    content: "Variable types and lint: null checks, number types, no TS/lint errors"
isProject: false
---

# Fly-through center and POI dots — 3 chunks + testing

Execute in order: **Chunk 1 → Chunk 2 → Chunk 3**, then **API testing**, **UI acceptance testing**, and **variable types / lint** before calling it good.

---

## Chunk 1: Rating data, sort, and fly-through center

**File:** [instafan-vue/public/index.html](instafan-vue/public/index.html)

**1.1 Request rating in searchNearby**

- In `fetchNearbyPlaces` (headers ~974–975), set:
  - `X-Goog-FieldMask`: `'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount'`
- In the `data.places.map(p => ({ ... }))` block (~984–993), add to each place object:
  - `rating: typeof p.rating === 'number' ? p.rating : null`
  - `userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null`

**1.2 Sort places by top user-rated**

- After building the mapped array (before assigning to `places.value`), sort it:
  - Compare by `(a.userRatingCount ?? 0)` descending, then `(a.rating ?? 0)` descending.
  - Assign the sorted array to `places.value`.

**1.3 Fly-through center**

- Add a computed (or ref) `flyThroughCenter`: when `places.value.length > 0`, return `{ lat: places.value[0].lat, lng: places.value[0].lng }`; else return `{ lat: mapTarget.lat, lng: mapTarget.lng }`.
- Ensure both branches use numbers: guard `places.value[0].lat`/`lng` with `typeof === 'number'` or fallback to `mapTarget`.
- Expose `flyThroughCenter` in the component return object if template or other functions need it.

**Chunk 1 done when:** First card in plan list is the top user-rated place (e.g. Tokyo → Shibuya Crossing first), and `flyThroughCenter` is available for use in Chunk 3.

---

## Chunk 2: White pulsing dots on the globe

**File:** [instafan-vue/public/index.html](instafan-vue/public/index.html)

**2.1 Point collection and refs**

- In `initCesium`, after the viewer is created and before `preRender`:
  - Create `const poiPointsCollection = new Cesium.PointPrimitiveCollection()` and add it to `cesiumViewer.scene.primitives`.
  - Store the collection and a list of point primitives (and their base sizes) in a scope that `preRender` and update logic can access (e.g. module-level or closure variables: `poiPointsRef` array of `{ point, baseSize }`).

**2.2 Add/update dots from displayed places**

- Create a function `updatePoiDots()` that:
  - Clears `poiPointsCollection` (remove all points) and clears `poiPointsRef`.
  - If not in plan stage or `displayedPlaces.value.length === 0`, return.
  - For each item in `displayedPlaces.value` (ensure `p.cartesian` or `p.lng`/`p.lat` exist and are valid):
    - Add a `PointPrimitive` to the collection: position from `p.cartesian` or `Cesium.Cartesian3.fromDegrees(p.lng, p.lat, 50)`, color white, `pixelSize`: first place (index 0) e.g. 10–12, others e.g. 6–8. Push `{ point, baseSize }` to `poiPointsRef`.
  - Use only numeric `pixelSize` and valid Cartesian3 positions to avoid runtime errors.

**2.3 Pulse in preRender**

- In the existing `preRender` listener, after the loop that sets `p.screenX`/`p.screenY`/`p.visible`:
  - If `poiPointsRef` exists and length > 0, loop over it and set each `point.pixelSize = baseSize * (1 + 0.25 * Math.sin(Date.now() / 400))` (or similar) so all dots pulse.

**2.4 Lifecycle**

- Call `updatePoiDots()` when:
  - Places are loaded (after `places.value` is set in `fetchNearbyPlaces`).
  - `visibleCount` or category changes (e.g. in `setCategory` / `loadMore` or a watcher on `displayedPlaces` / `currentStage`).
- When leaving plan stage or clearing places, clear the point collection (or call `updatePoiDots()` which no-ops when no displayed places).

**Chunk 2 done when:** In plan stage, white dots appear on the globe for each displayed place, the first (main) is larger, and they pulse; dots disappear when not in plan or when there are no places.

---

## Chunk 3: Fly-over each POI, circle back to main

**File:** [instafan-vue/public/index.html](instafan-vue/public/index.html)

**3.1 Use flyThroughCenter everywhere for flight**

- In `flyCesiumCinematic`: use `flyThroughCenter.lat`, `flyThroughCenter.lng` (with fallback to `mapTarget` if no places).
- In `flyCesiumInteractive`: when `places.value.length > 0`, use `flyThroughCenter` for destination; else `mapTarget`.
- In `toggleFlight`: allow starting flight when `flyThroughCenter` or `mapTarget` has valid coordinates (e.g. lat !== 0 or places.length > 0).

**3.2 Redesign executeFlightSequence**

- Get center from `flyThroughCenter` (main = first in `displayedPlaces`). If `displayedPlaces.value.length === 0`, use `mapTarget` and optionally a single segment or early return.
- **Start:** `setView` to a position above main POI: e.g. `flyThroughCenter.lng`, `flyThroughCenter.lat`, height ~20k–30k ft (meters), pitch looking down (~-30°).
- **Tour:** Loop over `displayedPlaces.value`. For each place (ensure `place.lat`, `place.lng` are numbers):
  - `flyToAsync` to a position above that POI: destination `Cesium.Cartesian3.fromDegrees(place.lng, place.lat, altitudeMeters)` at a fixed altitude (e.g. 4000–6000 m), orientation with steep pitch (e.g. -70°). Duration per leg e.g. 8–12 s.
  - After each leg, if `flightCanceled` return.
- **Circle back:** After the loop, `flyToAsync` to a position above the main POI again (`flyThroughCenter.lng`, `flyThroughCenter.lat`, same or slightly higher altitude), same look-down pitch.
- **Final frame:** Call `framePlaces({ useAll: false, birdseye: true })` with a short duration (e.g. 2–3 s) so all dots are in view. Then set `isFlying.value = false`.

**3.3 Edge cases**

- One place only: start above main, one short leg over it, then circle back (same position) and frame.
- Ensure all numeric values passed to `Cesium.Cartesian3.fromDegrees` and `flyToAsync` are numbers (no undefined/string).

**Chunk 3 done when:** Play Flight visits each displayed POI in list order, then returns to the first (main) POI, then frames all dots; Stop cancels cleanly.

---

## API testing

- **searchNearby request:** With a valid API key and a search that returns places (e.g. Tokyo):
  - Verify the request includes `X-Goog-FieldMask` with `places.rating,places.userRatingCount`.
  - Verify response handling: when `data.error` is set, `places.value` is cleared and `placesError` is set; when `data.places` exists, each place has `rating` and `userRatingCount` (or null) and array is sorted.
- **Optional:** Log or assert that after fetch, `places.value[0]` has the highest `userRatingCount` among the array (or tie-break by `rating`).
- **Error handling:** Simulate or trigger a failed/empty response and confirm no uncaught errors and UI shows empty state or error message.

---

## UI acceptance testing

- **First card = top user-rated:** For a known destination (e.g. Tokyo), run a search, open Plan, confirm the first place card is the expected top user-rated POI (e.g. Shibuya Crossing).
- **Dots on map:** In Plan, confirm white dots appear on the 3D globe for each displayed place; the first (main) dot is visibly larger; dots pulse; switching category or "Load more" updates dots; leaving Plan or having no places removes/hides dots.
- **Flight path:** Click "Play Flight". Confirm camera starts above the first POI, moves over each POI in the order of the list, then returns to the first POI, then zooms/frames to show all dots. Click "Stop Flight" mid-flight and confirm flight stops and state resets.
- **Back to Bird's Eye:** After flight, click "Back to Bird's Eye" and confirm view frames all places (or initial view) without errors.

---

## Variable types and validation (before sign-off)

- **Places and flyThroughCenter:** Ensure every use of `place.lat`, `place.lng`, `flyThroughCenter.lat`, `flyThroughCenter.lng` is safe when undefined/null (use optional chaining, fallbacks, or typeof checks). Sort comparator uses `(a.userRatingCount ?? 0)` and `(a.rating ?? 0)` so non-numbers are treated as 0.
- **Cesium calls:** All arguments to `Cesium.Cartesian3.fromDegrees(lng, lat, height)` and camera methods are numbers (no string or undefined). Validate `displayedPlaces.value` entries have numeric `lat`/`lng` (or `cartesian`) before using in waypoints or point primitives.
- **Point primitives:** `pixelSize` and `baseSize` are numbers; `Date.now()` used for pulse is numeric. No assignment of undefined to Cesium properties.
- **Lint/TypeScript:** If the project has ESLint or a TypeScript check (e.g. in package.json scripts), run them and fix any reported errors in [index.html](instafan-vue/public/index.html) or related files. If no type checker exists, do a manual pass for the variables above and for any new refs/computed (e.g. `flyThroughCenter`) to ensure consistency.

**Done when:** All 3 chunks are implemented, API and UI acceptance tests pass, variable types are validated, and lint/TS (if any) reports no errors. Then call it good and we execute (run the app and verify in browser).
