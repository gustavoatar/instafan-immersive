---
name: RemodelerIQ Radar Plan v2
overview: Updated Mocha build plan for Local Zoning Intelligence (RemodelerIQ Radar) that incorporates category alignment, early Phase 4 inputs, cost-impact-in-every-alert, future-proof ZIP mapping, 2026-verified data rows (Georgia RBC, Florida HB 911, Colorado Wildfire Resiliency, insurance and hidden-cost updates), Phase 3/4 prompt tweaks, and optional Bid Red Flags handoff.
todos: []
isProject: false
---

# RemodelerIQ Radar — Updated Plan (Incorporating Your Tweaks)

This plan folds in all your feedback: quick wins, 2026-verified data, Mocha prompt tweaks, and the future "Bid Red Flags" handoff. Delivered as one document you can hand to the getmocha.com builder.

---

## 1. Quick Wins (Apply Up Front)

These are reflected in the phase prompts below so the builder does them by default:

- **Categories = Data Table categories only.** Phase 2 uses the exact table categories (Licensing & Regulatory, Permitting & Admin, Terrain & Structural, Geological Risks, Environmental & Pests, Insurance Crisis, Extreme Weather Wear, Grid / Storm Risks, Home Age / Safety, Hidden Holding Costs). No "Flooring" / "Basement & Foundation" as top-level sections; those become project-type filters that influence which alerts appear, not category names.
- **Phase 4 inputs in from the start.** Phase 2 already includes a project-type `<select>` and a "Pre-1940s home" checkbox (logic can be stubbed until Phase 4). That way the UI is personalized from day one.
- **Cost impact in every alert.** Phase 3 instructs the builder to include a concrete cost/timeline line in each alert where the table provides it (e.g. "adds 15–30% to budget and 4–8 weeks" instead of "dramatically inflating costs").
- **One-line disclaimer.** Phase 5 includes: "Results are for general awareness only. Confirm all permits, licenses, and insurance with local authorities and licensed professionals."
- **Future-proof ZIP logic.** Phase 3 specifies a single **ZIP-to-region map** (JS object or Map: e.g. `stateCode`, `isNYC`, `isLA`, `isFlorida`, `isColoradoWUI`, etc.) instead of scattered `if (zip.startsWith('75'))`. Adding Colorado, Louisiana, or new states becomes a 2-line change.

---

## 2. Updated Data Integration Table (2026-Verified)

Use this as the single source of truth. New/updated rows are marked.


| Category                   | Region / Identifier                       | Specific Hazard & Logic Trigger                                                                                                                                                                                   | Cost Impact & Homeowner Warning                                                                                                                                                                                                |
| -------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Licensing & Regulatory     | Texas                                     | No state-level General Contractor license requirement.                                                                                                                                                            | Homeowners bear full burden of vetting local municipal licenses and contractor qualifications.                                                                                                                                 |
| Licensing & Regulatory     | California                                | Strict Title 24 energy efficiency and seismic compliance laws.                                                                                                                                                    | Specialized engineering and compliance checks increase project costs (cite 15–30% and 4–8 weeks where applicable).                                                                                                             |
| **Licensing & Regulatory** | **Georgia (ZIP 30, 31)**                  | **Georgia requires state-issued Residential-Basic Contractor (RBC) license or higher for residential projects valued at $2,500+.**                                                                                | **Unlike Texas, GA DOES license at state level. Verify license number on Georgia Secretary of State website before signing. Unlicensed work can void insurance and create resale headaches.**                                  |
| Permitting & Admin         | NYC (10001, 100xx)                        | Severe vertical logistics and strict co-op/condo board rules.                                                                                                                                                     | Plumbing and electrical permits alone add **$2,000–$5,000** before work starts.                                                                                                                                                |
| Terrain & Structural       | LA (e.g. 90001–90899, 90210)              | Hillside lots and seismic considerations for larger footprints.                                                                                                                                                   | Hillside work requires extensive grading and structural engineering; adds 15–30% to budget and 4–8 weeks to timeline.                                                                                                          |
| Geological Risks           | Texas (75, 76)                            | Regional foundation and clay soil issues.                                                                                                                                                                         | Complicates ground-level work and additions; homeowners should ask about soil testing and structural prep.                                                                                                                     |
| Environmental & Pests      | Georgia (30, 31)                          | High humidity and severe termite risks.                                                                                                                                                                           | Influences material selection (e.g. untreated wood vs. composites) and increases maintenance.                                                                                                                                  |
| Insurance Crisis           | National                                  | Premiums surged 48% since early 2020. **2026 national average ~$2,490/year for $400k dwelling coverage.**                                                                                                         | **State detail: LA +58% 2023–2025; CA carriers (e.g. State Farm) 17%+ in 2025 with more pending; CO and GA double-digit increases (hail, storms, wildfire).** Insurers raising rates or exiting high-risk markets.             |
| Extreme Weather Wear       | High-Heat Regions                         | Accelerated wear from extreme heat waves.                                                                                                                                                                         | 14.6% increase in HVAC repair demand; 11.5% increase in irrigation maintenance.                                                                                                                                                |
| **Grid / Storm Risks**     | **Florida (32, 33, 34)**                  | **House Bill 911 (2026) + 9th Edition Florida Building Code (effective Dec 31, 2026): enhanced impact-resistance for full building envelope (exterior walls, glazing, roof-to-wall) in high-wind zones.**         | **Additions, roofing, or window/door replacements require impact-rated materials and full-envelope protection. Expect 10–25% cost uplift on envelope work; non-compliance can block insurance or permits.**                    |
| Grid / Storm Risks         | Hurricane-Prone (FL, Gulf TX, LA, SC, NC) | Grid reliability and storm risk.                                                                                                                                                                                  | Backup generators highly recommended; often 100%+ ROI at resale in storm-prone areas.                                                                                                                                          |
| **Wildfire Resiliency**    | **Colorado WUI (ZIP 80, 81)**             | **Colorado Wildfire Resiliency Code (adopted 2025; local adoption by April 1, 2026): Class A fire-rated roofing, ignition-resistant siding/decks, ember-resistant vents, noncombustible materials in WUI zones.** | **New or replacement roofs/siding must use approved fire-resistant materials. Adds $3k–$8k+ depending on size; non-compliant work can fail inspection or insurance. Applies to re-roofing and significant exterior remodels.** |
| Home Age / Safety          | Pre-1940s (National, user checkbox)       | Lead remediation, asbestos abatement, legacy electrical/plumbing.                                                                                                                                                 | Full gut renovations often start at $100k and can exceed $200k to bring systems to code.                                                                                                                                       |
| **Hidden Holding Costs**   | **National**                              | **Routine maintenance, insurance, and taxes (Zillow/Thumbtack Nov 2025): national average = $15,979/year ($10,946 maintenance + $2,003 insurance + $3,030 taxes). Rose 4.7% vs household income 3.8%.**           | **"Invisible" costs exceed $1,300/month beyond mortgage in many markets — budget accordingly or risk surprise cash-flow crunches.**                                                                                            |


---

## 3. ZIP-to-Region Map (Future-Proof)

Phase 3 should implement one central map, for example:

```text
getRegionFromZip(zip) → {
  stateCode: 'TX' | 'CA' | 'NY' | 'GA' | 'FL' | 'CO' | ...
  isTexas, isCalifornia, isNYC, isLA, isGeorgia, isFlorida,
  isColoradoWUI, isHurricaneProne, isHighHeat
}
```

All hazard logic then branches on this object. Adding Louisiana, or refining Colorado to specific WUI counties, stays in one place.

---

## 4. Phase Prompt Updates (Copy-Paste for Mocha)

### Phase 2 (Layout) — Add categories + inputs

- Use **only** these report categories: Licensing & Regulatory, Permitting & Admin, Terrain & Structural, Geological Risks, Environmental & Pests, Insurance Crisis, Extreme Weather Wear, Grid / Storm Risks, Wildfire Resiliency, Home Age / Safety, Hidden Holding Costs.
- In the input bar, add **two controls** (even if logic is stubbed): (1) Project type `<select>`: Any, Addition, Full gut / Major renovation, Roofing, Basement / Foundation, Flooring, HVAC. (2) Checkbox: "My home was built before 1940."
- Keep black header, emerald accent, card layout, and "Start AI Analysis" CTA.

### Phase 3 (Regional logic) — Map + table + 2026 rows

- **ZIP logic:** Build a single **ZIP-to-region** helper (object or Map) that returns state and flags (e.g. `isTexas`, `isNYC`, `isFlorida`, `isColoradoWUI`). Use it for all region checks; no scattered `if (zip.startsWith('75'))` elsewhere.
- **Data source:** Use the **Updated Data Integration Table** in Section 2 above. For each row, if the user's ZIP (and project type where specified) matches the Region / Identifier, add one alert in the matching Category. Include **cost impact in every alert** (use the "Cost Impact & Homeowner Warning" column; add percentages or dollar ranges where the table supports it).
- **2026-verified rows:** Incorporate: Georgia RBC licensing (ZIP 30, 31); Florida HB 911 / 9th Edition impact-resistance (ZIP 32–34); Colorado Wildfire Resiliency (ZIP 80, 81); updated national insurance average and state examples; Zillow/Thumbtack hidden-cost figures and $1,300/month warning.

### Phase 4 (Project type + Pre-1940s) — Prioritize FL and CO by project type

- **Pre-1940s:** When "My home was built before 1940" is checked, always show the Home Age / Safety alert.
- **Florida + Addition or Roofing:** When project type is Addition or Roofing and ZIP is Florida (32–34), **surface the HB 911 / impact-resistance alert at the top** of the relevant section (or prominently).
- **Colorado WUI + Roofing or Addition:** When project type is Roofing or Addition and ZIP is Colorado WUI (80, 81), **surface the Wildfire Resiliency alert at the top** of that section.
- Filter or emphasize other alerts by project type (e.g. Basement/Foundation → geological and flood; HVAC → extreme weather wear, grid/storm) as in the original plan.

### Phase 5 (Polish) — Disclaimer + optional Bid Red Flags

- Add the **one-line disclaimer** at the bottom of the report: "Results are for general awareness only. Confirm all permits, licenses, and insurance with local authorities and licensed professionals."
- **Optional (later):** Add a "Bid Red Flags" block above or beside the main CTA: "Upload your contractor bid here — we'll auto-check for these local hazards and predatory contract terms." Link to the main RemodelerIQ bid analysis. This creates the seamless handoff you described.

---

## 5. Recommendation Summary


| Your change                                                        | Recommendation                                                                                                                                             |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Category alignment                                                 | **Do it.** Table categories as the only section headers keeps Phase 3 trivial and report consistent.                                                       |
| Project type + Pre-1940s in prototype early                        | **Do it.** Stub the inputs in Phase 2 so the UI is personalized from the start; Phase 4 only wires logic.                                                  |
| Cost impact in every alert                                         | **Do it.** Use the table's cost column and add ranges (%, $, weeks) wherever possible.                                                                     |
| One-line disclaimer                                                | **Do it.** Include in Phase 5 as specified.                                                                                                                |
| Future-proof ZIP map                                               | **Do it.** Single `getRegionFromZip` (or equivalent) is the right abstraction for adding CO, LA, and more.                                                 |
| Georgia RBC, FL HB 911, CO Wildfire, insurance/hidden-cost updates | **Do it.** All go into the Data Integration Table and Phase 3; Phase 4 adds FL/CO project-type prioritization.                                             |
| Bid Red Flags section                                              | **Do later.** Ship the radar first; add "Upload your bid → we'll check hazards + contract terms" as a follow-up so the handoff is explicit and high-value. |


---

## 6. Single Document to Hand to Mocha

When you open getmocha.com:

1. **Discuss Mode:** Paste Section 1 (App definition from the original plan), Section 2 (Updated Data Integration Table), and Section 3 (ZIP-to-region map requirement). Ask: "Confirm scope and that we'll use this table and a single ZIP-to-region map for all hazard logic."
2. **Build in order:** Phase 1 (core flow) → Phase 2 (layout + table categories + project type + Pre-1940s inputs) → Phase 3 (region map + full table + 2026 rows + cost in every alert) → Phase 4 (project-type and Pre-1940s logic + FL/CO prioritization) → Phase 5 (disclaimer + optional Bid Red Flags).
3. **Phase 3 reminder:** In the same message as the Phase 3 prompt, paste: "Also incorporate the 2026-verified rows: Georgia RBC licensing, Florida HB 911/9th Edition impact rules, Colorado Wildfire Resiliency Code, updated national insurance average and state examples, and Zillow/Thumbtack hidden-cost figures from the Data Integration Table above."

No code changes are made in this workspace; this is a planning and documentation update only. The codebase in [src/shared/](src/shared/) (e.g. [remodelerIqEndpoints.ts](src/shared/remodelerIqEndpoints.ts), [dealRiskScoring.ts](src/shared/dealRiskScoring.ts)) remains the reference for when you later connect the "Bid Red Flags" CTA to the real bid-analysis engine.