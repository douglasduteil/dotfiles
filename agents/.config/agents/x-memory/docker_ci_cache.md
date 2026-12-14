# Docker build cache in GitHub Actions

Descriptive: docker compose 5.x, `docker/setup-buildx-action` v4, 2026-12-11.

- compose `cache_from`/`cache_to`: quote each entry.
  `[type=gha,scope=x]` is a YAML flow list of two items.
- The gha backend reads the Actions runtime token from the env of the
  step running compose; setup-buildx does not export it. Expose it with
  `crazy-max/ghaction-github-runtime`.
- One scope per Dockerfile/target: images sharing one scope overwrite
  each other's cache index.
- CI-only cache config: an override file named in that step's
  `COMPOSE_FILE=base.yaml:override.yaml`; local runs never read it.
  Check the merge with `docker compose config` (no daemon needed).
- Ceiling: fully cached, the docker-container driver still spends
  20–30 s per image `exporting to oci image format` into the daemon
  (11 images: 97 s cold → 36 s warm).
- A run reads only its own ref's cache and the default branch's: a new
  branch's first run is cold. Measure warm on a rerun.
