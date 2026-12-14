# Max for Live gotchas

Descriptive: each line was seen on Max 9.1 inside Live 12.4.5 (Windows), 2026-12-12. Re-verify after an upgrade.

## Undo and parameter writes

- Every parameter value Max writes into a parameter-enabled object adds a Live undo step: a `set` message, a value sent from the patch, even a parameter whose visibility is hidden from automation. Many device copies writing at once filled Live's undo folder with tens of GB in about an hour; Live then hung at startup on "Detected a prior crash". Recovery: close Live, rename `Preferences/Undo` in Live's per-version preferences folder, start Live.
- `live.remote~` holds a parameter without an undo step: Live greys the control like a macro-mapped one, blocks the mouse, and leaves the saved value untouched. Its right inlet takes the message `id N` (`id 0` releases); a bare number is ignored. Values sent to the left inlet follow the parameter's own range.
- To show a live value on a knob without adding undo steps, hold a real parameter with `live.remote~`. A non-parameter `live.dial` draws no name or value, and did not track the values sent to it.

## Load order

- A bang into a `live.text` or `live.toggle` in toggle mode flips it. Banging every control at load to read its value toggles the buttons on each load, so each save and reload flips them again. Let parameters send their value on load, and act only after `live.thisdevice` bangs.

## Messages between device copies

- All Max for Live devices in a set share one Max, so a named `send`/`receive` or a named `buffer~` reaches every copy on every track.
- `send` with no name fails to create ("missing required arguments"). `forward` and `receive` renamed per copy with `set` at load did not link across copies; a fixed channel name with the group in each message did, and so did one slot per group in a global `buffer~` read with `index~`.
- `[change]` without an argument works in integers and truncates floats; use `[change 0.]`.

## Editing a device in Max's editor

- Saving a device from Max's editor stores its current runtime state: boxes hidden by scripting, colours set by `thispatcher`, the attribute changes it carries. Merge back only the presentation positions you meant to change.

## UI objects

- A `text` message to `textbutton` keeps only its first atom: send the label as one symbol (one string), not split words (Max 9.1 in Live 12.4.5, 2026-12-13).

## Comparing levels between device copies

- Two copies that compare loudness (before and after an effect) must average over the same span, restarted together, and each must publish the energy it actually output. Publishing a long average multiplied by the current gain, or restarting one copy alone mid-song, skews the comparison by the size of the gain move or the change in material (2026-12-13).
