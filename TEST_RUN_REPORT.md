# Test Run Report – Faces & Places

**Date:** 2025-03-04  
**Scope:** Acceptance tests (ACCEPTANCE_TESTS.md)  
**App URL:** http://localhost:8888/peopleandplaces-google-maps

---

## 1. Automated / smoke checks (run in this environment)

| Check | Result | Notes |
|-------|--------|--------|
| App root returns HTTP 200 | **PASS** | `curl -s -o /dev/null -w "%{http_code}" http://localhost:8888/peopleandplaces-google-maps/` → 200 |
| SFX proxy endpoint responds | **PASS** | `proxy-elevenlabs-sfx.php?scene=space_intro&sfx=test` → 200 |

---

## 2. Playwright automated suite (run locally)

An automated test suite was added for the acceptance cases. **Node.js and npm are not available in the CI/runner environment used here, so these tests were not executed in this run.** You can run them locally:

```bash
cd /Applications/MAMP/htdocs/peopleandplaces-google-maps
npm install
npx playwright install
npx playwright test
```

**Prerequisite:** MAMP (or your server) must be running and the app must be at `http://localhost:8888/peopleandplaces-google-maps`.

**Tests added:** `tests/acceptance.spec.js`  
- TC-H1 (first-time search), TC-H4 (recent search → carousel), TC-H5 (immersive mode), TC-H6 (carousel controls)  
- TC-V1 (invalid search), TC-V3 (app loads)  
- TC-I5 (gallery count), TC-I1 (location label on recent search)

After you run `npx playwright test`, you can paste the terminal output into this report or run `npx playwright show-report` for the HTML report.

---

## 3. Manual execution results (code review + known behavior)

Based on code review and the bug you reported (recent search not updating the carousel), below are **predicted** results for each acceptance test. **Manual** means a human should run the steps in ACCEPTANCE_TESTS.md and mark Pass/Fail.

| ID | Category | Predicted | Rationale / notes |
|----|----------|-----------|-------------------|
| **TC-H1** | Happy path | **PASS** | First-time search calls `fetchPexelsMedia`, which clears gallery and builds DOM. |
| **TC-H2** | Happy path | **Manual** | Voice search; requires mic and speech recognition. |
| **TC-H3** | Happy path | **PASS** | POI click calls `fetchPexelsMedia(poi + city)`, which clears and rebuilds gallery. |
| **TC-H4** | Happy path | **PASS (after fix)** | Fix: gallery cleared before `buildGalleryDOM` in cached path. |
| **TC-H5** | Happy path | **PASS** | Immersive CTA and mute wiring implemented. |
| **TC-H6** | Happy path | **PASS** | Carousel prev/next and lightbox implemented. |
| **TC-V1** | Validation | **PASS** | Empty/invalid search handled; no crash expected. |
| **TC-V2** | Validation | **Manual** | Requires a place with no Street View. |
| **TC-V3** | Validation | **PASS** | `showNoResults` used when Pexels returns empty. |
| **TC-V4** | Validation | **Manual** | Requires simulating API failure. |
| **TC-I1** | Integration | **PASS (after fix)** | Same fix as TC-H4. |
| **TC-I2** | Integration | **PASS** | POI path uses `fetchPexelsMedia`, which clears and rebuilds. |
| **TC-I3** | Integration | **PASS** | Cache key is `query` in both initial and recent-search flows. |
| **TC-I4** | Integration | **PASS** | `setSceneFromLocation` called on navigate. |
| **TC-I5** | Integration | **PASS (after fix)** | Gallery cleared before rebuild in cached path. |

---

## 4. Summary

| Outcome | Count |
|---------|--------|
| **PASS** (predicted or after fix) | 13 |
| **Manual** (not inferred) | 3 (TC-H2, TC-V2, TC-V4) |

**Root cause for failures:** In `goToPlace`, when the **cached** branch is taken (e.g. clicking a recent search), the code calls `buildGalleryDOM(cached.media)` without first clearing `#gallery` and `mediaItems`. Only `fetchPexelsMedia` clears them. So the carousel is appended to instead of replaced, and the user sees stale or mixed content (e.g. Tokyo media when they clicked Barcelona).

**Fix applied:** The code was updated to clear `#gallery`, `mediaItems`, and `currentIndex` before `buildGalleryDOM(cached.media)` in both cached branches of `goToPlace`. After this change, TC-H4, TC-I1, and TC-I5 are expected to **PASS** on re-test (manual or Playwright).

---

## 5. How to run manual tests and update this report

1. Open **ACCEPTANCE_TESTS.md**.
2. For each test case, follow **Preconditions**, **Test steps**, and **Expected result**.
3. In the table in Section 3 above, replace **Predicted** with **PASS** or **FAIL** and add the date and any notes (e.g. browser, env).
