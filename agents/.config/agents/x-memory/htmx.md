# htmx

## The default trigger is chosen by tag (2.0.11, 2026-11-02)

An element with `hx-get`/`hx-post` and no `hx-trigger` falls back to `click`
(`change` for `input`/`textarea`/`select`, `submit` for `form`). A container carrying a
request verb therefore fires that request on every click inside it: a page
button's click sent its own `page=2` request and the wrapper's stale `page=1`
one. Give wrapper and polling elements an explicit `hx-trigger`, or attach
the request attributes only while the feature is on.

## Ancestors lend their attributes (2.0.11, 2026-12-03)

`hx-swap`, `hx-target`, `hx-confirm` and most other `hx-*` attributes inherit
from the closest ancestor that sets them. A menu button with its own `hx-get`
inside a `<form hx-swap="none">` got a 200 and swapped nothing: `htmx:afterSwap`
fired with the swap style `none`. Set the swap on the inner element, or keep it
outside the form. Server-side tests read the HTML and miss it; only a browser
run shows the empty target.
