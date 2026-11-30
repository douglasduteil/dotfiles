---
name: x-diagnose
description: Find the cause of a bug or a slowdown before fixing it. Use when the user says "debug", "diagnose", or reports something broken, throwing, failing, flaky or slow.
argument-hint: <symptom>
---

# x-diagnose

A bug is found by a **loop**: one command that goes **red** on the user's exact symptom and green once it is fixed. With a tight loop the cause falls out of bisection and probes; without one, reading code produces theories. The user's report is the ground truth the loop must reproduce.

Output you show (commands, logs, captured requests) has every secret replaced by `<REDACTED>`; loops read credentials from the environment.

## 1. Loop

Build a loop that reaches the bug's code path, taking the first kind in this list that runs in seconds:

1. a test at the use case's entry point (request handler, CLI `main`, page, message handler);
2. a `curl` or script against the running dev server;
3. the CLI on a fixture input, diffed against known-good output;
4. a browser driven by the browser tool, asserting on DOM, console or network;
5. a captured payload or trace, replayed through the code path;
6. two versions or configs on the same input, outputs diffed (`git bisect run` once it is red at one commit and green at another);
7. a human step: one observable question per run to the user (the ask tool), the answer captured as the verdict.

Then tighten it: faster setup, an assertion on the exact symptom rather than "did not crash", pinned time and seeds. A flaky bug needs a reproduction rate high enough to debug: repeat, parallelise, add load until it fails most runs.

No loop after these: stop, list what you tried, and ask for an environment that reproduces it, a redacted artifact (log, HAR, recording), or permission for temporary instrumentation.

Done when you have run one command, shown its redacted output, and it is red on the user's symptom, deterministic (or at a pinned high rate), takes seconds, and runs without you.

## 2. Shrink

Run the loop and check it fails the way the user described, not with a nearby failure. Then cut inputs, callers, config, data and steps one at a time, rerunning after each cut.

Done when removing any remaining element turns the loop green.

## 3. Hypothesise

Write 3–5 causes, ranked, each with its prediction: "if X is the cause, changing Y makes it go green". A cause with no prediction is dropped or sharpened. Post the list for the user to re-rank, and keep going. When two causes survive the cheap checks, run `x-discriminate` to pick the test that splits them.

Done when every listed cause has a prediction and the list is posted.

## 4. Probe

Test one prediction per probe, changing one variable at a time:

1. a debugger or REPL (the `debug` tool) where the runtime supports it;
2. otherwise logs at the boundary that splits two causes, each tagged with one prefix such as `[DEBUG-a4f2]`.

A slowdown is measured, not logged: a baseline timing (profiler, `performance.now()`, a query plan), then bisect.

Done when one cause's prediction came true and the others' failed.

## 5. Fix

1. Put the proof on the lowest rung of `testing.md`'s proof order (global wiki) that holds the fix. A type that makes the bug unwritable is the proof. Otherwise lift the shrunk repro into an integration test at the use case's entry point; a lower-level repro stays a throwaway loop.
2. A test proof goes red before the fix. When you forced red by editing code or a fixture, `diff` against a clean copy to confirm the edit landed.
3. Fix the cause, in the shared code every caller goes through. The proof goes green.
4. Rerun the step-1 loop on the original, unshrunk scenario.

Done when the proof is green, the original loop is green, and a bug with no entry-point seam to test it is named as a finding.

## 6. Clean

1. `rg '\[DEBUG-'` returns nothing; throwaway loops and harnesses are deleted.
2. The commit body's Problem names the confirmed cause (`x-commit`).

Done when both hold.
