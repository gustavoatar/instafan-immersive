# Performance and lightweight plan

## 1. Current bottlenecks (from scan)

| Area | Finding | Impact |
|------|--------|--------|
| **Fallback video** | [index.html](index.html): `11892851-hd_1280_720_24fps.mp4` ~2.5 MB, no `preload` (defaults to full load), autoplay | Largest single asset; blocks bandwidth on first load |
| **Debug fetches** | [app.js](app.js) lines 437 and 482: `fetch('http://127.0.0.1:7247/ingest/...')` | Extra requests, latency, and console errors when server is down |
| **Initial Pexels** | [app.js](app.js) ~2937: two calls on load — `fetchPexelsMedia('nebula galaxy space')` then fallback `fetchPexelsMedia('planet space')` | Two API calls + two full gallery builds before user interaction |
| **Pexels image size** | [app.js](app.js) ~2616: `p.src.large \|\| p.src.medium` for carousel | Large (24MP equiv) is heavier than needed for carousel; medium/small enough for thumbnails |
| **Gallery DOM** | [app.js](app.js) ~2668–2695: every gallery item gets `el.src` set immediately | All images/videos start loading at once instead of active + adjacent only |
| **Mapillary fallback** | [app.js](app.js) ~1865: `thumb_2048_url \|\| thumb_1024_url` | 2048px is large for a single fallback image; 1024 or smaller sufficient |
| **Analytics** | [index.html](index.html): gtag in `<head>` | Loads early and competes with critical path |
| **Idle timer** | [app.js](app.js): `mousemove` / `click` on `document` for Explore idle | Many events; can be throttled to reduce work |

---

## 2. Browser APIs and hardware acceleration

### What the app already does well
- **GPU-friendly transforms:** Gallery uses `transform-style: preserve-3d`, `translateZ()`, and CSS `transition` on transform/opacity ([style.css](style.css) ~558–621), so the 3D carousel is already composited on the GPU.
- **requestAnimationFrame:** POV and idle animations use rAF ([app.js](app.js) ~856, 948) with throttled Street View updates (`POV_UPDATE_THROTTLE_MS`), which is correct for smooth animation.

### Add or improve

**2.1 Promote animated layers with `will-change` (sparingly)**  
- **Where:** [style.css](style.css): `.gallery-item` and possibly `#gallery` (the 3D container).  
- **What:** Add `will-change: transform` only to the actively animated gallery items (e.g. `.gallery-item.active`, `.gallery-item.prev`, `.gallery-item.next`), or to `.gallery-item` if the carousel animates often. Avoid applying to every element; remove `will-change` when animation ends if you toggle it from JS.  
- **Why:** Hints to the browser to keep a compositor layer ready and can reduce jank when transitioning. Overuse can increase memory, so limit to the 3–5 visible carousel items.

**2.2 Reduce off-screen work with `content-visibility`**  
- **Where:** [style.css](style.css): panels that are off-screen most of the time (e.g. Learn panel, Explore chat panel, search overlay, route drawer).  
- **What:** Add `content-visibility: auto` and a reasonable `contain-intrinsic-size` (e.g. min height) so the browser can skip layout/paint when the section is off-screen.  
- **Why:** Speeds up initial layout and scroll; less work when those panels are hidden.

**2.3 Passive event listeners for scroll/touch**  
- **Where:** [app.js](app.js): any `addEventListener` for `touchstart`, `touchmove`, `wheel`, or `scroll` if added in the future. Currently the only document-level listeners are `keydown`, `mousemove`, `click`.  
- **What:** For `mousemove`, passive does not apply (passive is for touch/wheel). If you add touch or wheel listeners, use `{ passive: true }` where you don’t call `preventDefault()`.  
- **Why:** Allows the browser to scroll immediately without waiting for the handler, improving scroll performance.

**2.4 Defer non-critical work with `requestIdleCallback`**  
- **Where:** [app.js](app.js): initial Pexels fetch, or any work that can wait until the browser is idle.  
- **What:** Wrap the first `fetchPexelsMedia(...)` in `requestIdleCallback` (with a short fallback timeout, e.g. 2s, for Safari).  
- **Why:** Keeps the main thread free for map load and first paint; Pexels carousel can fill in when idle.

**2.5 Lazy content with IntersectionObserver**  
- **Where:** [app.js](app.js): gallery items or fallback video.  
- **What:** For the gallery, only set `src` (or load video) when an item is near the viewport (e.g. active ±1). Use `IntersectionObserver` on each gallery item or a single observer on the carousel container to set `data-src` → `src` when visible. For the fallback video, an observer could set `preload="auto"` or assign `src` only when the fallback container becomes visible.  
- **Why:** Fewer simultaneous network requests and decodes; better for slow machines and mobile.

**2.6 CSS containment for isolated sections**  
- **Where:** [style.css](style.css): modal/overlay containers (e.g. search overlay, route drawer, Learn panel container).  
- **What:** Add `contain: layout paint` (or `contain: strict` if safe) so layout/paint are scoped to the container.  
- **Why:** Limits reflow/repaint to the container when only that part of the DOM changes.

---

## 3. Fallback experience for slow machines

### Goal
Detect low-capability or preference for less motion and offer a lighter experience: fewer animations, smaller payloads, and optional static fallbacks so the app remains usable on slow devices.

### 3.1 Detection (single “low power” flag)

- **Preferred:** Respect user preference first: `matchMedia('(prefers-reduced-motion: reduce)').matches` → set a flag, e.g. `prefersReducedMotion`.
- **Optional heuristics** (use with care; can be wrong):
  - `navigator.deviceMemory` (if &lt; 4 or 2, consider low) — not in Safari.
  - `navigator.hardwareConcurrency` (if &lt; 4, consider low) — not in Safari.
  - No need for a “frame rate” test on load; it’s complex and can be intrusive. Prefer `prefers-reduced-motion` + optional device hints.

- **Where:** [app.js](app.js): early in init, e.g. right after DOM refs or with `isMobileOrTouch()`.  
- **What:** One flag, e.g. `const lowPowerMode = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.deviceMemory != null && navigator.deviceMemory < 4);` and use it wherever you branch behavior below.

### 3.2 Behavior when “low power” is true

| Feature | Normal | Low-power fallback |
|--------|--------|---------------------|
| **Explore auto POV / idle animation** | Animate heading/pitch with rAF | Do not start `runPostLandingSequence` or `startExploreIdleTimer` (same as mobile: “no auto camera”). |
| **3D gallery carousel** | `transform-style: preserve-3d`, translateZ, rotateY | Use a flat carousel: 2D slide (e.g. `translateX` only, no perspective). Add a class on the container, e.g. `.gallery-container.low-power` and in CSS override to 2D and simpler transitions. |
| **Fallback video** | Autoplay 720p video | Show a static poster image only, or a very small loop (e.g. 480p re-encode). Optionally don’t load the video at all: `<video>` with `poster` and no `src`, or a `<img>` in a “low power” branch. |
| **Initial Pexels** | 6 photos + 4 videos, mixed | Request fewer items (e.g. `per_page=3` for both) and/or only photos (skip video) to reduce decode and network. |
| **Transitions** | 0.4–0.5s ease on gallery, 0.2s on buttons | Shorten or disable: `transition: none` or 0.15s when `lowPowerMode` class is on `html` or `body`. |
| **Map / Street View** | Full behavior | No change (required for core UX). |

### 3.3 Implementation outline

- **CSS:**  
  - When `html.low-power` (or `body.low-power`):
    - `.gallery-container` / `#gallery`: set `perspective: none`, `transform-style: flat`, and replace 3D transforms with 2D `translateX` for prev/active/next.
    - Optional: `* { transition-duration: 0.15s !important; }` or target only `.gallery-item`, panels.
  - Use the same class to hide the fallback video and show a static poster or image in the fallback area.

- **JS:**  
  - Set `document.documentElement.classList.add('low-power')` (or `document.body`) when `lowPowerMode` is true.
  - In `runPostLandingSequence` / `startExploreIdleTimer`: if `lowPowerMode`, return early (same as mobile).
  - In `fetchPexelsMedia`: if `lowPowerMode`, pass a smaller `per_page` (e.g. 3) and optionally request only photos.
  - For fallback video: if `lowPowerMode`, don’t set `<video src>` (or use a small clip); show poster or static image instead.

### 3.4 Optional: user toggle

- Add a “Lighter experience” or “Reduce motion” control in settings or footer that sets a local storage flag and applies the same `lowPowerMode` behavior so users can opt in even when the heuristic doesn’t trigger.

---

## 4. Recommended implementation order (all sections)

1. Remove or gate debug ingest fetches (quick win).
2. Add `preload="metadata"` to the fallback video (quick win).
3. Reduce Pexels image size for carousel and Mapillary thumb order (small code change).
4. Single or deferred initial Pexels fetch; wrap in `requestIdleCallback` (small behavior change).
5. Defer gtag load (one script move or inject).
6. Throttle Explore idle reset (one throttle wrapper).
7. **Browser APIs:** Add `content-visibility` and containment for off-screen panels; add `will-change` for gallery items (and remove when not animating if possible); use `requestIdleCallback` for initial Pexels.
8. **Slow-machine fallback:** Implement `prefers-reduced-motion` (+ optional device hints), set `lowPowerMode` and `html.low-power`; disable Explore auto POV/idle; add 2D gallery variant and shorter transitions; lighter fallback (poster/static image or small video) and fewer Pexels on load.

No new dependencies or build step required for the above. Optional: re-encode fallback video to 480p for a smaller file when full preload is desired.
