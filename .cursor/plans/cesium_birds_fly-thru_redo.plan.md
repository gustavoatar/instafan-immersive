---
name: Cesium Birds Fly-Thru Redo
overview: Replace the current Cesium cinematic flight in index.html with a 3-segment "birds fly thru" matching the diagram: start at 20,000 ft, 4-mile descent to 4,000 ft, 8 miles level at 4,000 ft, 4-mile ascent to 14,000 ft (looking back at 50% speed).
todos: []
isProject: false
---

# Cesium "Birds fly thru" – Amended plan (with full diagram)

## Diagram parameters (from Cesium Fly Thru Instruction image)

| Segment | Start altitude | End altitude | Distance | View | Speed |
|--------|----------------|--------------|----------|------|--------|
| 1 | **20,000 ft** | 4,000 ft | 4 mile descent | Looking down on an angle | Normal |
| 2 | 4,000 ft | 4,000 ft | 8 miles | Looking down at 110° | Normal |
| 3 | 4,000 ft | 14,000 ft | 4 mile ascent | Looking back (opposite side) | 50% slower |

Segment 3 text says "4 mile descent looking back..." but the heights (4,000 ft → 14,000 ft) and arrow show an **ascent**; implement as ascent.

## Conversions for Cesium

- **Altitudes (meters):** 20,000 ft → **6,096 m**; 4,000 ft → **1,219 m**; 14,000 ft → **4,267 m**
- **Distances:** keep `deltaOneMile = 0.015`; 4 mi = `4 * deltaOneMile`, 8 mi = `8 * deltaOneMile`
- **Segment 1:** Start 4 miles south of POI at 6,096 m; end at POI (lat) at 1,219 m over 4 miles. Pitch "looking down on an angle" → e.g. -25° to -35°
- **Segment 2:** 8 miles at 1,219 m, pitch "looking down at 110°" → e.g. -70°
- **Segment 3:** 4 miles from 1,219 m to 4,267 m, heading 180°, pitch looking back (e.g. -15° to -25°), duration = segment 2 × 1.5

## Current code location

- [instafan-vue/public/index.html](instafan-vue/public/index.html): `executeFlightSequence()` (lines ~2868–2918), `flyToAsync` (2857–2866), `deltaOneMile` (2874)

## Implementation

1. **Segment 1 – Descent from 20,000 ft**
   - `setView`: `(mapTarget.lng, mapTarget.lat - 4 * deltaOneMile, 6096)` with pitch ~-30°
   - `flyToAsync`: to `(mapTarget.lng, mapTarget.lat, 1219)`, pitch ~-30°, duration e.g. 12–15 s

2. **Segment 2 – Level 8 miles at 4,000 ft**
   - `flyToAsync`: to `(mapTarget.lng, mapTarget.lat + 8 * deltaOneMile, 1219)`, pitch -70°, duration e.g. 14–18 s

3. **Segment 3 – Ascent to 14,000 ft, looking back, 50% slower**
   - `flyToAsync`: to `(mapTarget.lng, mapTarget.lat + 12 * deltaOneMile, 4267)`, heading 180°, pitch ~-20°, duration = segment 2 duration × 1.5

4. Simplify `executeFlightSequence()`: remove fast/soar branching; use this single 3-segment sequence.

## File to change

- **instafan-vue/public/index.html** — only file: replace `executeFlightSequence()` body (and initial `setView`) with the 3-segment logic above.
