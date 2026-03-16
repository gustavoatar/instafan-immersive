# Explore feature – UX addendum to the plan

Add these user experience rules to the Street View Explore plan.

---

## 1. Mobile: no auto-animate

On mobile (touch device or narrow viewport), do **not** run any automatic Street View animation:

- No post-landing turn or second-view jump
- No idle-triggered subtle animation

Detect via `matchMedia('(pointer: coarse)')` or similar and skip all auto POV logic on mobile.

---

## 2. Explore mode (full Street View)

The "Explore" entry in the top menu opens the **Explore drawer** (settings) and lets the user **enter Explore mode**.

When in **Explore mode**:

- The **carousel and main overlays fade away** so the view is full-screen Street View.
- Street View uses **standard Google Street View navigation**: drag to look around, click to move along the street (links), zoom, etc. Enable normal Street View controls (e.g. `linksControl: true`, pan/zoom) so it behaves like basic Google Maps Street View.
- **No auto-animation** runs in Explore mode—the user has full control.
- A **"Back" / "Exit Explore"** control restores the carousel and app overlay.

**What stays visible in Explore mode:**

- **Logo** (and tagline) – remains at the top.
- **Back button** – available (e.g. in header or floating) to exit Explore and return to the carousel view.
- **Points-of-interest navigation** – the route nav we created (nearby POIs list) **stays up** so the user can still jump to nearby places while exploring.
- **Location / information title** – the title we previously hid (e.g. "Grand Canyon Village, United States") **shows again** in Explore mode, **centered under the logo**, so the user always knows where they are. (In the normal carousel view it stays hidden for a cleaner UI.)

So: Explore is basically **basic Google Street View with all the basic navigation** that Google Street View allows; only the carousel and non-essential overlays are hidden. Logo, back button, POI nav, and location title remain visible.

---

## 3. Click on Street View to enter Explore

When the user is in the **default state** (background is Google Street View and the video/image carousel is visible):

- **Clicking anywhere on the Street View background** (the Google Street View API div/canvas) should **enter Explore mode** – same as opening the Explore drawer and choosing "Enter Explore" / "Full Street View".
- This gives a quick way to jump into full Street View without opening the menu. Implementation: attach a click listener to the Street View container (e.g. `#streetview` or the maps-layer div that wraps it); when clicked and **not** already in Explore mode, trigger the same action as "Enter Explore". Ensure the click target is the background/canvas (not the carousel or other overlays), e.g. by only listening on the Street View element and ensuring it receives clicks when the user clicks the panorama area (pointer-events may need to allow the Street View container to receive clicks when the carousel is visible – e.g. a transparent overlay or a dedicated "click to explore" hit area if the carousel blocks the canvas).

---

## 4. Idle-triggered subtle animation (desktop only, when not in Explore)

The **very subtle** random auto animation runs **only when the user has been idle** (no mouse move, no click for e.g. 5–8 seconds).

- As soon as the user **moves the mouse or clicks**, the animation **stops** and the idle timer resets.
- When they stop again for the idle period, the subtle animation can start again.

Implementation:

- Idle detection: `mousemove` and `click` (on document or Street View container) reset a timer.
- After N seconds of no input, start a very slow POV animation (e.g. slight heading drift).
- On any input, cancel the animation and reset the timer.

Apply only when **not** in Explore and **not** on mobile.

---

## 5. Plan updates to make

- **Post-landing sequence**: Skip on **mobile** and when **Explore mode** is active.
- **Explore mode UI**: In Explore mode keep **logo**, **back button**, **POI nav** (route destinations), and **location title** visible; show the location title **centered under the logo** (reverse the hidden state we applied for the main view). Fade/hide only the carousel and any other non-essential overlays.
- **Explore drawer**: Add **"Enter Explore" / "Full Street View"**; in Explore mode show **"Exit Explore" / "Back"**. **Click on Street View** (section 3): when carousel is up, click on the Street View canvas/div enters Explore mode.
- **Idle animation**: New behavior (section 4 above); implement after the post-landing sequence finishes (or when landing is "None") on desktop and when not in Explore mode.
- **Files**: Implement mobile check, Explore mode state, carousel fade, location title visibility by mode (hidden in main view, shown in Explore under logo), click-on-Street-View handler, and idle detection + subtle POV animation in app.js; CSS for Explore mode (what stays visible, location title position).
