# Task progress
## Done
- [x] 28 districts verified (news: Polavaram, Markapuram added; effective 1 Jan 2026)
- [x] Narration split into 39 sentences with timing (JSON, SRT), EN translation, storyboard table
- [x] 25 procedural model types; map with 28 cells, rivers, sea, clouds
- [x] Overlay, player (play, scrub, speed, quality, script panel, record, PNG export, voice-over load)
- [x] Test stills at 14 times checked; contact sheet
## To do / not verified
- [ ] Full render on a real GPU (`npm run render:4k`) and speed check
- [ ] Verify Record/PNG export and audio sync with the real Telugu voice
- [ ] Check Kondaveedu Fort and Thotapalli Barrage district attribution
- [ ] Split `src/scenes/main.js` into animations/cameras/lighting/materials
- [ ] Optional: real district boundaries (GeoJSON), shadows, depth of field
## Change log
- v1.0 first complete version
- v1.0.1 code review fixes: arrow-key/scrub seeking now syncs the voice-over audio; Record no longer throws on a 2nd run (MediaElementSource reused) and falls back to vp8/webm if vp9 is unsupported; play() rejections handled; replay-from-end restarts at 0; keyboard shortcuts ignored while a dropdown/file input is focused; speed selector drives audio playbackRate; removed dead code in overlay(); render.js reports a clear error if ffmpeg is missing
- v1.1 realism pass: 1024px terrain texture, baked hillshade relief, rocky high ground, coastal sand strip, soft contact shadows under landmark models (not yet visually verified on a GPU)
- v1.2 real district boundaries (satdixit/india-shapefiles, 26 districts) via scripts/build_map.py -> src/mapdata.js; Markapuram & Polavaram carved from parents (approximate); district centres/pins now computed from real polygons; outline/coast from real data
- v1.3 removed all 3D place models/teasers; places are shown only as your photo cards + flat map markers
- v1.4 opening shot of full India (37 states/UTs) with a 2.4 s zoom into Andhra Pradesh; world-wide sea; fog scales with zoom (not yet visually verified on a GPU)
- v1.5 4 s India opening (INTRO) before narration: slow push-in, then 2.9 s zoom to AP; all timings +4 s (video 138.4 s); voice-over auto-delayed in page player and render.js (not yet visually verified)
- v1.6 India drawn opaque/vivid (unlit, no fog); AP rises with gold rim + shadow before the zoom and settles back; current district: others dimmed, thick pulsing gold outline (not yet visually verified)
- v1.7 India is one solid single-colour landmass; Andhra Pradesh is a permanent raised plateau (LIFT=2.6) with gold rim and shadow, all AP content sits on top (not yet visually verified)
- v1.8 FIX: India slab was below the sea plane (invisible) -> now above it; India inset map (AP highlighted + current district dot) shown during the whole AP section (not yet visually verified)
- v1.9 straight top-down north-up camera for all Andhra Pradesh shots (no orbit/tilt/drift)
- v2.0 states drawn as separate coloured blocks with borders and name labels; AP now animates up from India level (LIFT); current district rises DL above AP; see documentation/WORKFLOW.md (not yet visually verified on a GPU)
- v2.1 timeline now follows the real voice-over (assets/audio/voice.mp3, 193.13 s): scripts/align_voice.py measures every sentence start/end from the silent gaps; build_data.py uses them (video 199.6 s); voice embedded in explainer.html
