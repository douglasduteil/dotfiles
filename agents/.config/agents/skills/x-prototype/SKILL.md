---
name: x-prototype
description: Build throwaway code that answers one design question - does this state model hold up, or what should this screen look like. Use when the user wants to try a logic or state idea by clicking through it, or to compare UI variants before building one.
argument-hint: <the question>
---

# x-prototype

A prototype is throwaway code that answers one question. The question picks its shape; the answer is the only part that survives.

## 1. Question

Write the question as one sentence and pick the branch:

- **Logic**: "does this state model, rule or data shape hold up?" → one self-contained HTML file.
- **UI**: "what should this look like?" → 3 variants (5 at most) on the page that will host it.

When the question is ambiguous and the user is away, take the branch that matches the code it is for (a module → logic, a page or component → UI) and state that choice at the top of the prototype.

Done when the question sentence and the branch are written at the top of the prototype.

## 2. Build

For both branches: name it with `prototype` in the path, next to the code it is for; it runs from one command or a double-click; state stays in memory unless persistence is the question; no tests, no error handling beyond what keeps it running; every action or variant switch shows the full state it changed.

**Logic**: one HTML file, everything inline, no framework or bundler.

1. The logic is one pure `<script>` module (a reducer, a state machine, or a few functions over plain data) that never touches the DOM, so it can be lifted into the real code later.
2. The page around it, in the domain's words rather than the code's: the question at the top; the current state as a labelled panel; one button per action; one tab per scenario (the happy path, the awkward case, the move that should be refused), each resetting to a known state and stepping through its actions.

**UI**: the variants render on the existing route that will host the feature, behind `?variant=`, with the page's real data, layout and styling system. A new route only when no existing page could host it, following the project's routing convention.

1. Each variant differs in structure (layout, hierarchy, the main action), not in colour.
2. A fixed bar at the bottom: previous, the current variant's key and name, next.

Done when it runs from one command and each scenario or variant can be reached from the page.

## 3. Show

Open it with the browser tool, screenshot each scenario or variant, and send the user the command or link plus the shots. Ask the question from step 1, with the variants or outcomes as lettered options.

Done when the user's verdict is in: a variant picked or combined, or the model kept, changed or dropped.

## 4. Capture

1. The validated part goes into the real code: the logic module lifted into its module, or the picked variant built properly. Everything else is deleted from the working branch.
2. The prototype itself is kept as evidence on a throwaway branch `<github-user>/prototype-<slug>`, committed from its own `wt` worktree and pushed.
3. The verdict and the branch name go where the question came from: the issue, the `x-arbor` node, or the proposal.

Done when the working branch holds only the decision, and the verdict names the prototype branch.
