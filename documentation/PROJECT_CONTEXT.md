# Project context
**Goal:** one cinematic 3D Telugu documentary covering at least one famous place from each of the 28 districts of Andhra Pradesh (Polavaram and Markapuram became districts on 1 Jan 2026).
**Format:** Three.js, vertical 9:16, 1080×1920, 30 fps, 134.4 s, no subtitles.
**Narration:** user-supplied Telugu text, used verbatim (`assets/audio/narration_te.txt`). 39 sentences; times = word count scaled to end 0.8 s before 134.4 s. User records the voice separately.
**Inputs:** narration, 65 user photos (`assets/textures/places`), district/place list (`scripts/build_data.py`).
**Known data caveats:** Kondaveedu Fort (Guntur vs Palnadu) and Thotapalli Barrage (Parvathipuram Manyam) district attribution not verified; district shapes are approximate cells, not official borders.
**Rule for future work:** name the project after the topic; keep this folder structure.
