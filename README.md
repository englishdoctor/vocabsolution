# Vocabsolution — web app (PWA)

The web version of the Vocabsolution Android app (1.0.0): all 11 chapters, the 1-3-7-30 review,
exam sets, search, dark mode, offline use and installation on Android, iPhone/iPad, Windows and Mac.
Plain HTML, CSS and JavaScript modules — no build tool or framework.

## Build and run locally

    VOCAB_LOCK_KEY=<key> python3 -I tools/build_pwa.py path/to/android-app-repo
    python3 -m http.server 8765            # open http://localhost:8765

The build reads the book content from the Android app repository, writes `content/free.json` (the
free part) and `locked.enc.json` (the whole book, AES-256-GCM encrypted), copies fonts, draws icons
and gives `sw.js` a new version. Use the same key on every build; it is the last part of the admin's
setup link and is never committed. Published with GitHub Pages (main / root) at
https://englishdoctor.github.io/vocabsolution/

## Free version, login and unlocking

`js/access.js` → `FREE` lists what is open without buying (10 Memory Hooks, 10 ACT words, 10
paraphrases, 10 writing upgrades). Everything else needs a buyer's account, exactly like the
Password to English app and in the same Firebase project: Google login → `vocab_enrollments/{gmail}`
(set by the admin at `#/admin` after payment) → the key in `vocab_content/key` → the whole book
opens, also offline. "Unlock the full app" buttons open the website's payment section with the
product and the login Gmail filled in. Setup and daily steps: [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

## Files

- `index.html`, `manifest.webmanifest`, `sw.js` (generated from `sw.template.js`)
- `js/app.js` router and rendering · `js/store.js` progress, SRS and exam rules · `js/cloud.js` login, unlock, sync ·
  `js/screens/admin.js` admin panel and setup ·
  `js/content.js` content and search · `js/ui.js` shared components · `js/screens/*` screens
- `content/`, `fonts/` copied from the Android app; `icons/` drawn by the build script; `.nojekyll` so Pages serves every file

Progress is kept in the browser and, after login, in the account (`vocab_users`). Settings also has a backup file.
