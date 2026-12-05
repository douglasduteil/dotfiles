# ffmpeg expression gotchas

Descriptive: re-verify on an ffmpeg upgrade.

## `aeval` / `aevalsrc` cost grows with the expression (ffmpeg 9.0.2, 2026-12-05)

Both evaluate the whole expression once per sample, per channel. A fader built as a sum of one `clip()` window term per event (186 terms over a 5-minute song) made 30 s of stereo audio take 34 s to compute, so live playback underran. Sorting the windows and picking the right one with a balanced `if(lt(t,split),left,right)` tree took 10.8 s, against 8.6 s with no fader at all. Keep per-sample expressions logarithmic in the number of events; check a filtergraph's speed with `-f null -` before blaming the player.
