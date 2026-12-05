# Audio analysis gotchas

Descriptive.

## Beat trackers lock to half tempo on hip-hop (beat-this 1.1, 2026-12-05)

A neural beat tracker reported 61.5 BPM for a song published at 123, and 65 BPM for another that sounded like 130 (inferred, not published). The grid fit fine, so nothing failed: the metronome just clicked on every other beat and every bar-based effect ran twice too slow. Before trusting a fitted BPM, compare it with a published tempo or nod along to a click. Folding the source tempo into 80–160 BPM corrected both and left a third song, already at 129, unchanged; a genuine sub-80 song then needs a manual override.
