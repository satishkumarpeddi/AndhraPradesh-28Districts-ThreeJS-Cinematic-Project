# Andhra Pradesh – 28 Districts (Three.js Cinematic Project)
One continuous 3D Telugu documentary (9:16, 1080×1920, 30 fps, 134.4 s) showing famous places of all 28 districts of Andhra Pradesh, synced to a Telugu narration.

## Quick start
```
npm install
npm run build        # builds data/timing from the narration + photos, then output/explainer.html
```
Open `output/explainer.html` in Chrome/Edge (works offline). Space = play/pause.

## Render the mp4 (free, on your own GPU)
Needs ffmpeg installed and `npx playwright install chromium`.
```
node scripts/render.js --quality 2160 --audio assets/audio/voice.mp3
```
Result: `output/andhra_pradesh.mp4`. Or use the in-page "Record video" button (real time, lower quality).

## Layout
- `src/scenes/main.js` – entry: map, sea, camera path, overlay, player (still one file; sections can be split into the folders below)
- `src/objects/models.js` – procedural place models (temple, fort, beach, cave, ...)
- `src/animations|cameras|lighting|materials` – reserved for splitting main.js (empty for now)
- `assets/textures/places/` – your 65 district photos; `assets/audio/narration_te.txt` – narration (verbatim); put `voice.mp3` here
- `scripts/` – `build_data.py` (timing + data), `export.js` (bundle to one HTML), `render.js` (mp4)
- `documentation/` – project context, scene specs, visual style, task progress
- `output/` – generated files (timing JSON/SRT, scripts, storyboard, explainer.html, mp4)
