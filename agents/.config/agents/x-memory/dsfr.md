# DSFR (Système de Design de l'État)

- `dsfr.min.css` leaves out most `fr-icon-*` classes (`fr-icon-add-line`, `fr-icon-delete-line`, `fr-icon-clipboard-line` among them), and they render as filled squares. Load the family stylesheet as well, `utility/icons/<family>/<family>.min.css` (`icons-system`, `icons-document`, …). Its relative URLs resolve to the `icons/` folder of the same `dist/`, so serve `dist/` as one tree (DSFR 1.15.3, 2026-12-09).
