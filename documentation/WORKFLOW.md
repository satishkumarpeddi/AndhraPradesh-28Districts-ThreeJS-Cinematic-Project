# Level-up workflow (states -> Andhra Pradesh -> districts)

The film now tells the story in three height levels. Everything is driven by time `t` in `src/scenes/main.js`.

1. **Level 0 - India with state borders (0 s to ~1 s)**
   Each state/UT from `src/indiadata.js` is its own extruded block with its own colour and a dark border line.
   State names are drawn as labels (`STL`) while the whole country is in view.
2. **Level 1 - Andhra Pradesh rises (`RISE0`..`RISE1`, about 0.9 s to 2.7 s)**
   AP starts level with India, then the group `apG` (plateau, gold rim, hills, rivers) lifts by `LIFT` (2.6).
   Its shadow fades in as it rises. After that the camera zooms into AP.
3. **Level 2 - the district being narrated rises (`distRise`)**
   When a district's sentence starts, that district rises `DL` (1.5) above the AP plateau; as the next district begins it sinks back.
   Outlines come from the district id raster (`distRings`), so Markapuram and Polavaram are included.
   Pins, photo-card markers and the camera look-point ride on top of the risen district.

Tunables: `LIFT`, `DL`, `RISE0`, `RISE1`, `STATE_COL`.
Commits are pushed step by step: state borders, AP rise, district rise.
