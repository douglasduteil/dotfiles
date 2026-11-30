---
name: x-grill
description: Grill the user on a plan, design or decision until no branch is left assumed. Use when the user says "grill", "grill me", asks to stress-test or question an idea, or another skill runs an interview.
argument-hint: <plan, decision or idea>
---

# x-grill

An interview that ends in shared understanding, not in code. Picture the subject as a **design tree**: each decision opens the decisions that hang off it. The **frontier** is every open decision whose prerequisites are settled. You ask the frontier, the user decides, the frontier moves out, until it is empty.

Facts are yours to find; decisions are the user's. A question the code, the wiki, the session history or a web page can answer never reaches the user.

In a project that keeps an `x-arbor` tree, an idea or design talk goes through `x-arbor`'s Ideate; grill only the questions a node leaves open.

## 1. Map

1. Read what already holds the subject: everything the user's message names (a PR, an issue, a file, a commit), the code it touches, the wiki pages and decision records that mention it, and the user's earlier words on it (`archive` or `x-memory sessions query`). An earlier grill on the same subject is resumed: its settled decisions stand, its open questions keep their numbers.
2. Draw the tree in your head: the root decision, its branches, which ones depend on which.
3. Mark every open fact. Look up each one yourself; send a subagent for a slow one and keep going. A pending lookup holds back only the questions below it. A lookup that fails (a PR not found, a file gone) is said in the round, next to the question it would have answered.

Done when you can name the root decision, the current frontier, and each pending lookup.

## 2. Round

Post the whole frontier in one message. Number questions across the subject, never restarting at 1, so the user can answer `7.a 8.b` days later. Every question has lettered options (a yes/no question too) and a recommendation naming one letter:

```
❓ **Q7 · <title>**: <the decision, what each option costs>
  a. <option>
  b. <option>

➡️ a, because <evidence: file, measure, prior decision>.
```

- `y` to a question takes its recommendation; a bare `y` to a round takes all of them.
- Back each recommendation with something the user can check: a file, a measure, a prior decision, their own words. With none, write `➡️ a (guess)`. Where the user's framing looks wrong, say so in the recommendation with the reason, and give the option that follows from it.
- A question waits for the next round when any option of another open question would make it moot or change its options (an "alert only" option makes a question about the fix branch moot).

Done when the round is posted, every question has lettered options and one recommended letter, and no question in it depends on another in it.

## 3. Fold

For each answer:

- A pick or `y`: the decision is settled. Note it with the user's words.
- A new idea, a doubt or pushback: it reshapes the tree. Add the questions it opens; when it reverses a settled decision, say which one.
- A deferral ("later", "delay this"): park that branch and keep asking the rest. A deferral of the whole grill goes to step 4 with the frontier still open.

Recompute the frontier from the settled decisions, then run step 2 again.

Done when every answer is placed as settled, reshaping, or parked, and the next round is posted or the frontier is empty.

## 4. Close

When the frontier is empty, post the decisions as one list (question, choice, reason) plus the parked branches, and wait. Act only after the user confirms it is the shared understanding.

Settled decisions go where the project keeps them: `proposal.md`'s Decisions when run from `x-proposal`, an `x-arbor` node's text, otherwise the reply itself. A domain term the grill pinned down, or a decision costly to reverse, also goes through `x-domain` step 3 when the user asks for docs or the project has `.agents/CONTEXT.md`. When the user stops with the frontier still open, write the open questions to that same place so the next session asks them instead of starting over.

Done when the user confirmed the list, or the open frontier is written where the next session will read it.
