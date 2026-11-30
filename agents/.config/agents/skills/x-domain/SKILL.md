---
name: x-domain
description: Pin down a project's domain words and record its hard-to-reverse decisions. Use when a term is vague, overloaded or used two ways, when the user's words and the code disagree, or when a decision needs an ADR.
---

# x-domain

The project's language lives in `.agents/CONTEXT.md`; its decisions live in `.agents/docs/adr/`. Both sit under `.agents/` so agent-owned files stay in one tree. Create each file when its first entry is written.

`CONTEXT.md` holds words, not specs: what a term means in this project, never how the code implements it.

## 1. Read

Read `.agents/CONTEXT.md` `## Language` and the ADRs in the area being discussed, then the code the conversation touches.

Done when you know each project term in play and whether the code uses it the same way.

## 2. Challenge

While the conversation runs, raise each of these the moment it shows up, one question each:

- **Clash**: the user uses a term against its `CONTEXT.md` meaning. "`CONTEXT.md` says a member is X; you mean Y here. Which?"
- **Blur**: one word for two things, or two words for one. Propose the precise term.
- **Drift**: the user's description and the code disagree. Quote the code: "`cancel()` drops the whole order; you said a partial cancel exists."
- **Edge**: a relationship between terms is stated loosely. Invent the concrete case that tests its boundary (two members, one org; an invite after the org is gone).

Inside `x-grill`, these become questions in its rounds.

Done when every clash, blur, drift and edge raised has an answer from the user.

## 3. Write

1. A term the user settled goes into `CONTEXT.md` right away, under `## Language`:

```markdown
**Member**:
A user attached to an organization, with a role in it.
_Avoid_: participant, account
```

   One or two sentences on what it is; the rejected synonyms under `_Avoid_`. Only words this project gives a meaning to; general programming words stay out. Group terms under subheadings once clusters appear.

2. A decision the user has made gets an ADR only when all three hold: it is costly to reverse, a future reader would find it surprising, and real alternatives were weighed. Write `.agents/docs/adr/NNNN-<slug>.md`, numbered one above the highest existing, as one paragraph: the context, the decision, why. Add `Considered options` only when a rejected option is likely to be proposed again. An option still under discussion is a question for step 2, not an ADR.

Done when each settled term is in `CONTEXT.md` and each decision passing all three tests has its ADR, or the user declined it.
