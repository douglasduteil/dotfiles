# yt-dlp gotchas

Descriptive: re-verify on a yt-dlp upgrade.

## `--print-to-file` resolves a relative file against `--paths` (yt-dlp 2026.11.23, 2026-12-05)

With `--paths <dir>`, a relative `--print-to-file` target lands at `<dir>/<relative path>`, not in the working directory, so a caller reading it back gets "No such file". Pass an absolute path. Prefer `--print-to-file` over `--print` when a program needs the printed fields but the user should still see yt-dlp's progress: `--print` also turns on simulation unless `--no-simulate` is given, and it owns stdout.

## Music metadata is often missing (2026-12-05)

`%(artist)s` and `%(track)s` printed `NA` on both official music videos tested; parse `%(title)s` ("Artist [feat. X] - Track (Official Video)") with `%(uploader)s` as the tie-breaker for which side is the artist.
