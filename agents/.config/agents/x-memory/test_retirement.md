# Retiring a test because a higher-level test covers it

Deleting a mocked unit case on the ground that an integration test proves the
same thing. Coverage shows the lines ran; it never shows the value was checked.
Measured 2026-12-12 on one migration; numbers are that sample, not a law.

## Steps

1. **State the claim as refutable.** "Case U is redundant" is refuted by one
   mutant that (a) is a plausible slip, (b) makes U fail, (c) leaves every
   covering test green. Done when each retirement names the covering tests.
2. **Attack before deleting.** Give a reviewer or an agent the goal to refute,
   with a positive control: a case where such a mutant is known to exist. An
   attack that misses its control proves nothing elsewhere. Done when the
   control is refuted and each case has a verdict with its attempt count.
3. **Generate mutants mechanically on the lines U hits**, then add hand-written
   ones for what operators cannot express. Operators that found refutations:
   `x` → `x !== false` in a boolean position, and `f(x)` → `x` (a call
   unwrapped). Swaps of `&&`/`||`, `===`/`!==`, literals and dropped operands
   alone refuted nothing. Done when every mutant under which U fails has run
   against the covering tests.
4. **Keep U when in doubt**, and record the surviving mutant next to it.

## Why retirements fail

- **An input the covering test never sends.** U passes `undefined`, an
  unsupported value or a mocked collaborator's result; the feature only sends
  the happy shape. Both hit the same lines, so coverage cannot tell them apart.
  Every refutation in the sample had this cause. Check: bypass each
  collaborator U mocks, and guard the branch on each argument U omits.
- **One mutant shared by several cases** proves what they share, not what
  tells them apart. In the sample 71 of 161 mutants failed two or more cases.
- **Several assertions, one kill.** A call count, an exact object, a second
  input in the same case: each needs its own kill, or the case stays.
- **Confirmers confirm.** A handoff agent, an outside reviewer and a re-run all
  said ten retirements held. A reader told to argue the opposite, then a
  mechanical attack, refuted six of the ten. Re-running the same mutants under
  a stricter check can only confirm what they already showed.

## What counts as a kill

A covering test must fail on a compared value that only this wrong value
produces. Not a kill, each seen passing as one:

- a bare truthiness assertion (`assert.ok` on an error page marker);
- an error status where a success was expected, or another error status;
- an empty, null or missing actual, at the top level or nested in a compared
  object;
- an error code replaced by the mutant's own error code;
- the code's default value (a fallback any breakage produces);
- `undefined` interpolated into a compared string or code.

Measure the classifier instead of trusting it:

- **Negative control**: insert a bare `throw`, an early `return undefined` or
  a rejected promise into functions the tests execute. Each one classified as
  a kill is a false kill. Sample: 15 of 307, and 15 of the 55 that reached an
  assertion.
- **Flake control**: no-op mutants must all survive; a red or flaky test at
  baseline otherwise reads as a kill.
- Store the raw evidence of every failing assertion (operator, operands, the
  spec line) and classify with a pure function over it. A verdict can then be
  recomputed when a rule changes. Results written before a rule change are
  re-run, never re-decided.

An automatic "retire" is a lead for the attack of step 2, never a verdict:
in the sample, every automatic keep that was reviewed held, and at most one
automatic retirement in three did.

## Faster passes, same verdicts (2026-12-12)

Admit a speed-up only when it is verdict-preserving (every unit and
integration status equal, mutant by mutant, on a recorded set with survivors
and null controls) or keep-only by construction. Time both interleaved, the
load next to each timing; a ratio across runs at different loads is rough.

- Keep with no run the cases asserting a call count or an exact argument (no
  `objectContaining` / `expect.any`): 44 % of candidates, no retirement lost.
- Unit side: one copy of the file with every mutant behind `__M(id)`, one jest
  process per (file, spec) looping over its mutants, type checks in one
  long-lived TypeScript program through ts-jest's transformer: 0.6 s instead
  of 7 to 10 s per mutant. Pairs spread over worktrees of the same commit run
  at once.
- Integration side: transpiling unchanged files and starting the database
  dominate a run. A content-keyed ts-node output cache, a pool of fresh
  database instances, and one schemata file shared by concurrent processes
  each gave about 2×.
- Did not help: several spec files in one jest process (`js_tooling_gotchas.md`);
  one long-lived node:test process (its runner settles once per process);
  StrykerJS 10.1.1 as is (11 of the 69 mutants needed, no custom mutants, no
  released node:test runner).

An infrastructure failure is not a harmless no-proof. Under "retire on one
kill and no survivor", a survivor lost to a database start failure turns a
keep into a retire. Stop and rerun; never decide over it.
