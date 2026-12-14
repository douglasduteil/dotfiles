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

A fake of a host API must also refuse what the real one ignores. A stub
that accepted any message shape passed a bare id where the real object
needs `id N`; the device then shipped broken (2026-12-12).

## Assert whole values; match only what is random (2026-12-04)

Assert the whole response value (status, headers that matter, body or
page text). Take random fields (nonce, state, uuid) out first and match
each against a shared, named pattern. A value compared with itself (read
from the same response it is asserted on) is a tautology.

## Port a scenario suite with a one-shot codemod (2026-12-06)

Map each scenario step to a piece (request input, action, expected
value), generate the spec from the feature file, and merge each run of
consecutive assertion steps into one whole-value assert. The reviewer
checks the mapping once, then each spec by rerunning the codemod: the
only diff to read is what a human added. An assertion step that checks
less than the whole value becomes a projection, so the generated test
passes; widening it is the human's diff. Group by mapping entry, not by
keyword: suites assert in setup-keyword lines too.

## The test bench owns outbound HTTP (2026-12-06)

Like the database, the network belongs to the bench: route the global
`fetch` for the bench's lifetime, let each test declare the answers it
needs, and throw on any request with no route. A live call the app makes
(DNS-over-HTTPS, a partner API) otherwise surfaces only as a failure
offline or behind TLS interception.

## A drift guard is not a contract pin (2026-12-09)

A test comparing a served value with another production function's
output fails only when the two diverge: one change to both stays green
and shows up in no test diff. Pin a public contract (a discovery
document, an API schema) with a literal in the test, and keep the drift
guard for what it guards.

## Specs read app output through named readers (2026-12-11)

A spec does not parse app output inline (regex, `JSON.parse`, `split`,
`?? ""` fallbacks): a named reader in the test harness owns each format
and returns `undefined` when the thing is absent. Setup that every spec
repeats becomes a harness default or journey step; a value the specs
share is a named constant (`COMMUNE_DE_CLAMART_SIRET`), not a literal.

## A reader accepts only what the step allows (2026-12-12)

A page or URL reader that accepts more shapes than the protocol step
weakens every assertion built on it. A callback reader that read params
from the query or the fragment let a fragment-mode redirect pass seven
specs that had checked `?code=` before. Reject what the step does not
allow; keep the permissive reader for the steps that need it.

## A harness default changes which app branch runs (2026-12-12)

Moving a value from the tests into the harness default (an account field
every test set) moves every test off the app branch that handles its
absence: a mutation of that fallback stayed green. With such a default,
a spec that asserts the value sets it itself, and one explicit test
covers the branch the default skips.
