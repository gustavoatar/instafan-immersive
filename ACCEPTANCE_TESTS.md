# Acceptance Test Cases – Faces & Places

Coverage: happy paths, data validation, and integration points (cross-feature consistency and leakage).

---

## 1. Happy path scenarios

### TC-H1: First-time text search and full navigation update

**Test scenario description:** User performs a text search for a place; the map, Street View, location labels, media carousel, and route nav all update to that place.

**Preconditions:**
- App is loaded; Maps/Street View and Pexels are available.
- User has not searched before (or cache is cleared).

**Test steps:**
1. Open the app in the browser.
2. Open the search overlay (search icon or equivalent).
3. Type a known place (e.g. "Paris, France" or "Petra, Jordan") and submit (Enter or suggestion click).
4. Wait for geocoding and media load to complete (session shows "Ready" or similar).
5. Observe: mini map, Street View panorama, location label (landmark/city), image/video carousel, and right-hand route list (if applicable).

**Expected result:**
- Street View shows the searched place (or nearest coverage).
- Location label shows the place/city.
- Carousel shows images/videos relevant to the searched place (from Pexels).
- Route list shows the city and at least one destination (the place or city).
- Mini map is centered on the place with a marker.

---

### TC-H2: Voice search and full navigation update

**Test scenario description:** User triggers voice search, says a place name; the app navigates and updates all views to that place.

**Preconditions:**
- App is loaded; microphone permission granted; speech recognition and Maps/Pexels available.

**Test steps:**
1. Open the app.
2. Click the main mic button ("ASK ME").
3. Say a place name clearly (e.g. "London, UK" or "Central Park").
4. Wait for intent extraction and navigation to complete.
5. Observe: Street View, location label, carousel, route list.

**Expected result:**
- Same as TC-H1: Street View, label, carousel, and route list all reflect the spoken place (or its geocoded result). Session shows "Ready" when done.

---

### TC-H3: POI selection from route list updates all views

**Test scenario description:** After a city search, user clicks a POI in the right-hand route list; Street View, map, and carousel update to that POI.

**Preconditions:**
- User has already searched a city (e.g. "London, UK") and the route list shows multiple POIs.

**Test steps:**
1. From the current city view, note the first POI in the route list and the current carousel content.
2. Click a different POI in the route list (e.g. second or third item).
3. Wait for Street View and media load (loading state clears).
4. Observe: Street View panorama, mini map marker, and image/video carousel.

**Expected result:**
- Street View updates to the selected POI location (or nearest coverage).
- Mini map centers on the POI with marker.
- Carousel updates to show media relevant to the selected POI (or POI + city); carousel content is not the previous place’s media.
- Route list shows the clicked POI as active/highlighted.

---

### TC-H4: Recent search click updates all views to that place

**Test scenario description:** User clicks a recent search entry; the app navigates to that place and the map, Street View, location labels, and **image/video carousel** all reflect the selected place (no stale content from a previous place).

**Preconditions:**
- User has performed at least one successful search (e.g. "Barcelona, Spain") so that the place appears in Recent Searches.
- User may have since navigated to another place (e.g. via a second search or POI click).

**Test steps:**
1. Perform a search for "Barcelona, Spain" and wait until the view is fully updated (carousel shows Barcelona-related media).
2. Perform another search for a different place (e.g. "Tokyo, Japan") and wait until that view is fully updated.
3. Click "Barcelona, Spain" in the Recent Searches list.
4. Wait for any loading to complete.
5. Observe: Street View, location label (landmark/city), and **image/video carousel**.

**Expected result:**
- Street View shows Barcelona (or nearest coverage).
- Location label shows Barcelona (or the resolved place name).
- **Carousel shows media for Barcelona (or the resolved place), not Tokyo or any other previously viewed place.**
- Route list and mini map reflect Barcelona.
- No leftover images/videos from the last viewed place (Tokyo) in the carousel.

---

### TC-H5: Immersive mode and scene-based audio

**Test scenario description:** User enables immersive mode, then navigates to different places; ambient audio and SFX (if enabled) align with the current place/scene.

**Preconditions:**
- App is loaded; user has not yet started immersive mode.
- Space intro audio file exists in `audio/` (e.g. `space_intro.mp3`).

**Test steps:**
1. Click "Start immersive mode."
2. Confirm space intro music fades in and a mute control appears in the header.
3. Search for a place (e.g. "Petra, Jordan" or "London, UK").
4. Observe: ambient audio (if scene has an asset) and any one-shot SFX (subject to cooldown).
5. Click a different place from Recent Searches or route list; observe audio again.

**Expected result:**
- After starting immersive mode, space intro plays (fade-in, no hard cut).
- Mute button toggles sound off/on.
- When navigating to a new place, ambient scene can change (or stop if no asset); no crash. Optional SFX may play (e.g. one per scene enter, within cooldown).
- When switching places, ambient crossfades when both scenes have assets; no stuck or wrong track.

---

### TC-H6: Gallery carousel navigation and lightbox

**Test scenario description:** User moves through the carousel with prev/next and opens an item in the lightbox; state is consistent.

**Preconditions:**
- User has performed a search and the carousel has multiple items (images/videos).

**Test steps:**
1. Use the carousel prev/next controls to change the active item; note the visible item.
2. Click the active (center) item to open the lightbox.
3. In the lightbox, use prev/next; then close the lightbox.
4. Use carousel prev/next again.

**Expected result:**
- Carousel active item changes with prev/next; only one item is "active" (e.g. centered).
- Lightbox opens showing the same item that was active in the carousel.
- Lightbox prev/next move through the same set of media; closing returns to the carousel with the same active index.
- No duplicate items or blank slots in the carousel.

---

## 2. Data validation

### TC-V1: Empty or invalid search

**Test scenario description:** User submits an empty search or a string that does not geocode to a valid place; the app handles it without breaking and shows a clear state or message.

**Preconditions:**
- App is loaded; search overlay is available.

**Test steps:**
1. Open search overlay; submit with no text (if UI allows) or with a single space.
2. Observe: URL, map, carousel, and any status/error message.
3. Enter a nonsensical or non-place string (e.g. "asdfghjkl") and submit.
4. Observe again.

**Expected result:**
- No uncaught errors or blank screen. Either search is ignored or a message indicates no result / invalid input.
- Map/carousel either stay in previous state or show a safe fallback (e.g. no results message). Session state remains consistent.

---

### TC-V2: No Street View coverage

**Test scenario description:** User searches a place that has no (or limited) Street View coverage; the app shows the map and handles the missing panorama without breaking.

**Preconditions:**
- App is loaded; user can search.

**Test steps:**
1. Search for a place known to have little or no Street View (e.g. a remote landmark or address in a region without coverage).
2. Wait for geocode to complete.
3. Observe: map, Street View area (or fallback message), carousel, and route list.

**Expected result:**
- Geocoding may succeed; map centers on the place. Street View either shows "No Street View here" (or similar) or a fallback; no infinite loading or crash.
- Carousel and route list still update for the place if geocode succeeded. User can continue (e.g. use recent search or search again).

---

### TC-V3: No Pexels results for the place

**Test scenario description:** User searches a place for which Pexels returns no (or very few) results; the app shows a clear "no results" state for media without breaking navigation.

**Preconditions:**
- App is loaded; Pexels API is available.

**Test steps:**
1. Search for an obscure or very specific place name that may return no photos/videos.
2. Wait for geocode and media fetch to complete.
3. Observe: carousel area, any "no results" message, and the rest of the UI (map, Street View, route list).

**Expected result:**
- A "No results found for …" (or similar) message appears in the carousel area; no blank or broken gallery.
- Map, Street View, and route list still reflect the searched place. User can navigate elsewhere (e.g. recent search or new search).

---

### TC-V4: Geocoding failure or API error

**Test scenario description:** Geocoding or a key API fails (e.g. network error or rate limit); the app degrades gracefully and does not leave the UI in an inconsistent state.

**Preconditions:**
- App is loaded. (Optional: simulate failure by blocking the geocode or Maps API in dev tools, or use a place that triggers an error.)

**Test steps:**
1. Trigger a search that results in a geocode failure (or force an API error).
2. Observe: status text, carousel, map, and session indicator.
3. Perform a valid search afterward.

**Expected result:**
- Error is caught; user sees an error or fallback message (e.g. in status or carousel area). No uncaught exception or white screen.
- After a subsequent valid search, the app works normally (no stuck "Loading" or stale data).

---

## 3. Integration points (leakage and consistency)

### TC-I1: Recent search → carousel and location in sync (regression for reported bug)

**Test scenario description:** Clicking a recent search must update the **image/video carousel** and location labels to the selected place. The carousel must not show content from a different, previously viewed place (e.g. after viewing Tokyo, clicking "Barcelona" must show Barcelona media, not Tokyo).

**Preconditions:**
- At least two different places have been searched successfully so both appear in Recent Searches and each had media loaded.

**Test steps:**
1. Search Place A; wait until carousel shows media for Place A and location label shows Place A.
2. Search Place B; wait until carousel shows media for Place B and location label shows Place B.
3. Click Place A in Recent Searches.
4. Wait for navigation to complete (no loading spinner or "Loading" state).
5. Check: (a) location label text, (b) carousel images/videos (content and count), (c) Street View scene.

**Expected result:**
- Location label shows Place A (or its resolved name).
- Carousel shows **only** media for Place A (same set as when Place A was first loaded); no images/videos from Place B.
- Carousel has the correct number of items (no duplicates from a previous place).
- Street View shows Place A. **If the carousel still shows Place B’s media, the test fails (integration/leakage bug).**

---

### TC-I2: POI click → carousel and Street View in sync

**Test scenario description:** Selecting a POI from the route list must update both Street View and the carousel to that POI; the carousel must not retain the previous POI’s or city-level media.

**Preconditions:**
- User has searched a city with multiple POIs (e.g. London) and the route list is visible.

**Test steps:**
1. Click POI 1; wait for Street View and media to load. Note carousel content (e.g. first image or video).
2. Click POI 2; wait for load. Note carousel content.
3. Click POI 1 again; wait for load.
4. Check: Street View and carousel for POI 1.

**Expected result:**
- Each POI click updates Street View to that POI’s location.
- Carousel updates to media for the selected POI (or POI + city); after returning to POI 1, carousel shows POI 1’s media, not POI 2’s.
- No mixing of POI 1 and POI 2 media in the same carousel set.

---

### TC-I3: Search cache key consistency (recent search vs initial search)

**Test scenario description:** The cache key used when storing geocode and media must match the key used when the user selects that same place from Recent Searches, so that cached media is found and the carousel is populated correctly.

**Preconditions:**
- App is loaded; session storage is clear (or known state).

**Test steps:**
1. Search using the **search box** with exact string "Paris, France"; wait for full load. Note that carousel has Paris media.
2. Search a different place (e.g. "London, UK"); wait for full load.
3. Click "Paris, France" in Recent Searches.
4. Observe: whether the carousel shows Paris media immediately (from cache) or after a short load, and whether it matches the media seen in step 1.

**Expected result:**
- After clicking "Paris, France", the carousel shows Paris-related media (either from cache or from a new fetch keyed by the same place). Carousel does not show London media.
- If cache is used, media appears without a long delay and matches the first visit. **If the recent search uses a different key than the initial search (e.g. "Paris" vs "Paris, France"), cached media may be missed and the test should document the inconsistency.**

---

### TC-I4: Audio scene and visible place in sync

**Test scenario description:** When immersive mode is on, the ambient scene (and any SFX) must match the place the user has navigated to (e.g. London → city square vibe; Petra → desert vibe), not a previously viewed place.

**Preconditions:**
- Immersive mode is on; at least two places with different scene mappings have been visited (e.g. London and Petra).

**Test steps:**
1. Search "London, UK"; wait for load. Note or listen to ambient (if scene has an asset).
2. Search "Petra, Jordan"; wait for load. Note ambient.
3. Click "London, UK" in Recent Searches; wait for load.
4. Check: audio scene (and optional SFX) should match London, not Petra.

**Expected result:**
- After step 3, the active audio scene (or lack of scene) corresponds to London (e.g. bustling city square or fallback), not Petra. No stuck desert/wind track when viewing London.

---

### TC-I5: Gallery cleared and rebuilt on new place (no append leakage)

**Test scenario description:** Whenever the user navigates to a **new** place (via search, recent search, or POI), the gallery must be **replaced** with that place’s media, not appended to. The carousel must not show a mix of old and new place media (e.g. 6 old + 10 new items).

**Preconditions:**
- App is loaded; user can trigger navigation (search, recent search, POI).

**Test steps:**
1. Search Place A; wait for carousel to load. Count the number of carousel items (e.g. N).
2. Search Place B; wait for carousel to load. Count the number of carousel items (e.g. M).
3. Verify: carousel contains only M items (all for Place B). Count prev/next clicks to cycle through all items.
4. Click Place A in Recent Searches; wait for load. Count items again.

**Expected result:**
- After navigating to Place B, carousel has exactly M items, all for Place B; no N + M items.
- After clicking Place A in Recent Searches, carousel has the same number of items as in step 1 (e.g. N), all for Place A. **If the carousel shows more than N items or shows any Place B items when viewing Place A, the test fails (append/leakage bug).**

---

## Summary table

| ID        | Category   | Focus                                      |
|-----------|------------|--------------------------------------------|
| TC-H1     | Happy path | First-time text search, full UI update     |
| TC-H2     | Happy path | Voice search, full UI update               |
| TC-H3     | Happy path | POI selection updates all views            |
| TC-H4     | Happy path | Recent search updates all views (incl. carousel) |
| TC-H5     | Happy path | Immersive mode and scene audio             |
| TC-H6     | Happy path | Carousel and lightbox navigation           |
| TC-V1     | Validation | Empty/invalid search                       |
| TC-V2     | Validation | No Street View coverage                    |
| TC-V3     | Validation | No Pexels results                          |
| TC-V4     | Validation | Geocode/API failure                        |
| TC-I1     | Integration| Recent search → carousel in sync (regression) |
| TC-I2     | Integration| POI → carousel and Street View in sync     |
| TC-I3     | Integration| Cache key consistency (recent vs initial)  |
| TC-I4     | Integration| Audio scene matches current place          |
| TC-I5     | Integration| Gallery replaced, not appended, on navigate |
