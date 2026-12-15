# htmx

## The default trigger is chosen by tag (2.0.11, 2026-11-02; same in 4.0.2)

An element with `hx-get`/`hx-post` and no `hx-trigger` falls back to `click`
(`change` for `input`/`textarea`/`select`, `submit` for `form`). A container carrying a
request verb therefore fires that request on every click inside it: a page
button's click sent its own `page=2` request and the wrapper's stale `page=1`
one. Give wrapper and polling elements an explicit `hx-trigger`, or attach
the request attributes only while the feature is on.

## The config meta must come before the script (4.0.2, 2026-12-14)

htmx 4 reads `<meta name="htmx-config">` once, when its script executes; htmx 2
read it later. A layout that renders the meta after the `<script>` silently runs
on defaults: `noSwap` back to `[204, 304]` (error bodies swap into the page),
no `inlineScriptNonce`, no `logAll`. Check `htmx.config` in the browser, not the
meta tag's text: the tag looked right for a whole release.

## A morph swap keeps what stays equal (4.0.2, 2026-12-14)

`outerMorph`/`innerMorph` keep DOM nodes, so focus, scroll and loaded content
survive. Three traps: an attribute the server never renders (`open` on a
`<details>` the user opened) is removed unless listed in `morphIgnore`; a lazy
panel's loaded children morph back to the server's placeholder unless marked
`hx-morph-skip-children`, and its `load` never fires again; and an element
whose `hx-*` values differ between renders (a random id in a URL or
`hx-include`) is re-initialised, so its `load` fires anyway. Give such ids a
stable value. A skipped panel goes stale unless each action announces what it
touched through its own refresh event.

## Inheritance is explicit (4.0.2, 2026-12-14)

htmx 2 lent most `hx-*` attributes from the closest ancestor; htmx 4 lends only
those written `name:inherited`. A container that loads a table whose sort and
page buttons carry only a verb must say `hx-target:inherited="this"`, and `this`
then resolves to the container. An override for a subtree must be written
`:inherited` too, or descendants skip past it to the outer value. Without the
modifier the button targets itself: the loaded table lands inside the button.
Server-side tests read the HTML and miss it; only a browser run shows it.
htmx's own upgrade checker (`npx htmx.org@<4.x> upgrade-check`) lists renamed
events and attributes but not these cross-component parents: search for
containers with `hx-target`/`hx-include`/`hx-replace-url` whose swapped-in
content issues requests.

## A custom confirm must settle the request (4.0.2, 2026-12-14)

An `htmx:confirm` listener that calls `preventDefault()` gets `issueRequest()`
and `dropRequest()` in `detail`; the question is `detail.ctx.confirm`. Call one
of them on every path. Each element has its own request queue (default
`queue first`): a cancel that calls neither keeps the request pending, every
later request from that element queues behind it, and the button stays dead
until the page reloads.

## `htmx:after:swap` fires on the request's source (4.0.2, 2026-12-14)

The event is dispatched on the element that sent the request. When the swap
removed it (an `outerHTML` swap of an ancestor), the event fires on a detached
node and never bubbles to `document.body`. Listen on the source: the
`event.target` of `htmx:before:swap`. `HX-Trigger` events take the same path:
they fire on the source after the swap, so a response whose partial replaces
its own button loses every `from:body` listener. The JSON form names a target
resolved in the live page: `{"EVENT": {"target": "body"}}`.
