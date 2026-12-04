# Integration and e2e assertions

Split from [testing.md](testing.md) (proof order lives there).

## A green e2e test may assert nothing

Prove each assertion discriminates before trusting a pass: read the
before-state, or break the expectation once and watch it fail. Found in
one TS-service session (2026-09-22/23), all green for months:

- a wait helper that returns `false` on timeout instead of throwing,
  awaited bare — asserted nothing;
- a modal checked for *existence* in the DOM, not visibility — it never
  opened (click landed before island hydration);
- a search step that was a no-op (tool bug: typing into an unfocused
  input) — passed because the unfiltered list still showed the row.

Pick assertions only the post-action state can satisfy.

## A red e2e test may be the harness

Before debugging a change, run the failing scenario on `main` in the same
setup. Red there too means the run, not the change: compare the setup with
the CI job that runs it (cwd, build step, one file per process). On
2026-12-02 every filter scenario failed on a branch and on `main` alike:
the tests ran from a subfolder, and every asset returned 404.

## Each fake answers what the test told it (2026-12-04)

An integration test sets what each fake answers through that actor's own
setup call in the test: the identity provider's account, the client's
query. It asserts only values set that way or produced by the app. An
assertion that reads a fake's default proves nothing: a routing bug passes
because the fake answers whoever asks.

## Assert whole values; match only what is random (2026-12-04)

Assert the whole response value (status, headers that matter, body or
page text). Take random fields (nonce, state, uuid) out first and match
each against a shared, named pattern. A value compared with itself (read
from the same response it is asserted on) is a tautology.
