# Ambient Scene Immersion – Testing & Building the SFX Library

This guide explains how to **test** the audio experience (no commands needed) and how to **build the SFX library** (generate missing sound files) using either your computer’s command line or the browser.

---

## Part 1: Run the testing checklist (manual, in the app)

You do this by **using the app in your browser**. No Terminal or commands.

1. **Open the app**  
   In your browser go to your app URL, e.g.  
   `http://localhost:8888/peopleandplaces-google-maps`  
   (or your SiteGround URL if it’s already deployed).

2. **Opt-in only**  
   - You should see a “Start immersive mode” button.  
   - Do **not** hear any music yet.  
   - Click **“Start immersive mode”**.  
   - Music should start (space intro) and a sound/mute control should appear in the header.

3. **Space intro**  
   - The music should **fade in** over about 1–2 seconds (not an abrupt start).  
   - Click the **mute** button in the header: sound should turn off. Click again: sound returns.

4. **Scene change**  
   - Use search or voice and go to: **London**, **Petra**, **Central Park**, or **Chicago**.  
   - The ambient may change or stop depending on whether you have files for that scene.  
   - The app should **not** crash; at most you get silence for that scene.

5. **SFX**  
   - When you enter a place, you might hear a short one-shot sound (e.g. seagull, crowd).  
   - Same kind of sound won’t repeat for about 2 minutes (cooldown).

6. **Fades**  
   - First time you start immersive: music fades in.  
   - When you switch place: if the scene has a different track, it should **crossfade** (old fades out, new fades in) instead of a hard cut.

If all of that behaves as above, the checklist is done.

---

## Part 2: Build the SFX library (generate missing sound files)

The **SFX library** is the set of short sound files (e.g. `ancient_arid_ruins_sand_rock.mp3`) in `audio/sfx/`.  
The **build** step asks the server to create any of those files that are still missing (using your ElevenLabs key in `.env`).

You can do this in **one of two ways**: **Option A** in the browser (easiest), or **Option B** in the Terminal/Command Prompt.

---

### Option A: Build using the browser (easiest)

No Terminal needed.

1. **Make sure the app is running**  
   - If you use MAMP: start MAMP and open the app in the browser once so you know the URL works.

2. **Make sure the API key is set**  
   - In the **same folder** as `proxy-elevenlabs-sfx.php` you need a file named **`.env`** with:  
     `ELEVENLABS_API_KEY=your_actual_key_here`  
   - If you haven’t done this, see `ELEVENLABS_SETUP.txt`.

3. **Open the build script in the browser**  
   - Use the **same base URL** as your app, and add the script path and `?run=1`:
   - **Local MAMP example:**  
     `http://localhost:8888/peopleandplaces-google-maps/build-sfx-library.php?run=1`
   - **SiteGround example:**  
     `https://yoursite.com/your-app-folder/build-sfx-library.php?run=1`

4. **What you’ll see**  
   - A plain text page that says something like:  
     `Done: X generated/served, Y short/cached, Z failed (total N).`  
   - That means the script ran and requested each sound; the proxy generated or served each file.  
   - Check the folder `audio/sfx/` (via FTP or File Manager) to see the new `.mp3` files.

5. **If you see “failed” or 503**  
   - The proxy couldn’t generate (often missing or wrong API key).  
   - Fix `.env` and try opening the same URL again.

---

### Option B: Build using the command line (CLI)

“CLI” means **Terminal (Mac/Linux) or Command Prompt / PowerShell (Windows)**. You type a single command there.

#### What you need

- The **full path** to the folder that contains `build-sfx-library.php`.  
  Examples:
  - **Mac (MAMP):**  
    `/Applications/MAMP/htdocs/peopleandplaces-google-maps`
  - **Windows (XAMPP):**  
    `C:\xampp\htdocs\peopleandplaces-google-maps`
  - **SiteGround:** usually you don’t run PHP from your computer for a live site; use **Option A** (browser) instead.

#### Steps (Mac)

1. **Open Terminal**  
   - Spotlight (Cmd+Space), type **Terminal**, press Enter.  
   - Or: Applications → Utilities → Terminal.

2. **Go to the project folder**  
   Type (replace the path if yours is different):
   ```bash
   cd /Applications/MAMP/htdocs/peopleandplaces-google-maps
   ```
   Press Enter. You’re now “in” that folder.

3. **Run the build script**  
   Type:
   ```bash
   php build-sfx-library.php http://localhost:8888/peopleandplaces-google-maps
   ```
   Press Enter.  
   - Use the **same URL** you use to open the app in the browser (port and path).  
   - If your app is at `http://localhost:8888/my-app`, use that instead.

4. **What you’ll see**  
   - Lines like: `ancient_arid_ruins / sand_rock ... OK`  
   - At the end: `Done: X generated/served, ...`  
   - That means the script ran; the proxy generated or served each file.

5. **If it says “php: command not found”**  
   - PHP isn’t in your PATH. Use **Option A** (browser) instead, or install PHP and add it to PATH.

#### Steps (Windows)

1. **Open Command Prompt or PowerShell**  
   - Start menu → type **cmd** or **PowerShell** → open it.

2. **Go to the project folder**  
   Type (adjust drive and path to match your PC):
   ```cmd
   cd C:\xampp\htdocs\peopleandplaces-google-maps
   ```
   Press Enter.

3. **Run the build script**  
   Type:
   ```cmd
   php build-sfx-library.php http://localhost:8888/peopleandplaces-google-maps
   ```
   Press Enter. Use the same URL you use for the app in the browser.

4. **If it says “php is not recognized”**  
   - PHP isn’t in your PATH. Use **Option A** (browser) instead, or add PHP to your system PATH.

---

## Summary

- **Testing the checklist:** Use the app in the browser and go through Part 1. No CLI.
- **Building the SFX library:**  
  - Easiest: **Option A** – open `build-sfx-library.php?run=1` in the browser.  
  - Alternative: **Option B** – open Terminal (Mac) or Command Prompt (Windows), `cd` to the project folder, then run the `php build-sfx-library.php ...` command.

---

## Troubleshooting

### "Done: 2 generated/served, 12 failed"

- **Generated/served** = files that worked (either already in `audio/sfx/` or successfully created by the proxy).
- **Failed** = the proxy tried to generate those via ElevenLabs but got an error (usually **503** = API key missing).

**Fix:** Add your ElevenLabs API key in a **`.env`** file so the proxy can generate missing sounds.

1. Open the **project folder** in Finder:  
   `Applications/MAMP/htdocs/peopleandplaces-google-maps`
2. Create a **new file** named exactly: **`.env`**  
   (If you don’t see it after saving, it may be hidden; in Finder use View → Show View Options and enable “Show hidden files”, or create it in Cursor/VS Code in that folder.)
3. Put **one line** in `.env` (use your real key, no quotes unless the key has spaces):
   ```
   ELEVENLABS_API_KEY=your_actual_elevenlabs_key_here
   ```
4. Save the file. It must be in the **same folder** as `proxy-elevenlabs-sfx.php` and `build-sfx-library.php`.
5. In the browser, open again:  
   `http://localhost:8888/peopleandplaces-google-maps/build-sfx-library.php?run=1`  
   You should see more “generated/served” and fewer “failed”.

### "zsh: command not found: php" (Terminal on Mac)

Your system Terminal doesn’t have PHP in its path; MAMP uses its own PHP. You **don’t need Terminal** for the build: use the **browser** method (Option A) and open `build-sfx-library.php?run=1`. If you ever want to use the command line, you’d use MAMP’s PHP, e.g.  
`/Applications/MAMP/bin/php/php8.2.0/bin/php build-sfx-library.php http://localhost:8888/peopleandplaces-google-maps`  
(the exact path depends on your MAMP PHP version).

---

## Tuning (optional)

- **Ambient volume** – In `app.js`, `SCENES[id].ambientGain` (default 0.5). Lower = more subtle under voice.
- **Fade length** – `audioSceneManager._fadeMs` (crossfade, default 600); `_fadeInTimeConstant` (first fade-in, default 0.6 ≈ 1.8s).
- **SFX cooldown** – `_sfxCooldownMs` (default 120000 = 2 min).
