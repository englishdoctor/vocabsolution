# Vocabsolution — web app (PWA)

The web version of the Vocabsolution Android app (1.0.0): all 11 chapters, the 1-3-7-30 review,
exam sets, search, dark mode, offline use and installation on Android, iPhone/iPad, Windows and Mac.
Plain HTML, CSS and JavaScript modules — no build tool or framework.

## Run locally

    python3 -I tools/build_pwa.py          # draw icons, write sw.js (add the Android repo path to refresh content)
    python3 -m http.server 8765            # open http://localhost:8765

Published with GitHub Pages (Settings → Pages → main / root) at https://englishdoctor.github.io/vocabsolution/

Run the build script after every change: it gives `sw.js` a new version so installed copies update.

## Free and full versions

`js/access.js` lists what is open without buying (10 Memory Hooks, 10 ACT words, 10 paraphrases,
10 writing upgrades). Everything else shows the purchase prompt (200 Taka, WhatsApp, bKash/Nagad).

Not done yet: the account and real lock. Today all content is still inside the public files, so the
lock is only in the interface. Before publishing, the locked content moves to Firestore behind
security rules, and `setUnlocked(true)` is called after a purchased account signs in (Firebase Auth,
same project as Password to English).

For testing on localhost only: `localStorage.setItem('vs.devUnlock', '1')` opens everything.

## Files

- `index.html`, `manifest.webmanifest`, `sw.js` (generated from `sw.template.js`)
- `js/app.js` router and rendering · `js/store.js` progress, SRS, exam and placement rules ·
  `js/content.js` content and search · `js/ui.js` shared components · `js/screens/*` screens
- `content/`, `fonts/` copied from the Android app; `icons/` drawn by the build script; `.nojekyll` so Pages serves every file

Progress is kept in the browser (localStorage). Settings has a backup file download and restore.
