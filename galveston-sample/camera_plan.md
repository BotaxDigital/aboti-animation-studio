# Camera plan — Galveston sample v9 (one continuous camera, FOV 80° vertical, 9:16, 22.6 s)

Rule: a zoom hand-off is used ONLY when the next scene is in another location. Within one location the camera
moves calmly from one held framing to the next (no zoom).

Each location: dive OUT of a surface and stop exactly on the destination framing -> HOLD still -> (same
location: move to the next framing, stop exactly there -> hold) -> DIVE into the chosen object.
Every dive and every in-location move lasts the same 1.2 s, so all camera travel has the same cinematic pace and
never crawls or stops halfway; the rest of the time is held still at the destination.
Dives run in log-distance to the anchor, h(x) = (1-w) x^2 + w x^10: from rest they only accelerate, reaching
the same apparent zoom rate (12 /s) at every surface; the dive out of the next surface is the exact mirror.
In-location moves are rest-to-rest ease in/out over the same 1.2 s.
The narration pauses 1.2 s at each location change; 0.28 s inside a location.
Radial blur max 0.8 for ±0.15 s around a hand-off. Faces are masked from all blur.

| Location | Time | Opens on | Holds (still) | Ends into (dive 1.2 s) |
|---|---|---|---|---|
| Flood | 0.00–5.21 | crate "1900" (0–1.0) -> move 1.0–2.2 | flooded town + GALVESTON sign (2.2–4.0) | "GALVESTON" sign |
| Street | 5.21–12.36 | dive out of banner 5.21–6.41 | trio + banner (6.4–8.0) -> move 8.0–9.2, no zoom -> houses on jacks + "2.156" (9.2–11.2) | house jackscrew |
| Church | 12.36–17.85 | dive out of spare jack 12.36–13.56 | "ST. PATRICK", "3.000 TON", church rises (13.6–16.7) | sand sack |
| Sand fill | 17.85–22.62 | dive out of sand stream 17.85–19.05 | houses on new sand, to the end | — |

v11: holds are never dead - while holding, the camera breathes (slow sway, slight push in and back, small tilt)
with a sin^2 envelope, so it starts and ends at zero speed and joins the moves smoothly.
Look: world switched from toon bands to physically based materials with per-location sky environment light and
reflections, 4096 shadows, thinner world ink (characters unchanged); floodwater is a real wave surface
(travelling waves, glossy, reflects the sky) with planks riding the waves.
